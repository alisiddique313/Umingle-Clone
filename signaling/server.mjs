import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || "./data";
const MODERATOR_API_TOKEN = process.env.MODERATOR_API_TOKEN || "";
const origins = new Set((process.env.ALLOWED_ORIGINS || "http://localhost:3000").split(",").map(v => v.trim()).filter(Boolean));
const reportsFile = join(DATA_DIR, "reports.jsonl");
const blocksFile = join(DATA_DIR, "blocks.jsonl");
const auditFile = join(DATA_DIR, "moderation-audit.jsonl");
const clients = new Map();
const waiting = [];
const rooms = new Map();
const blockedPairs = new Set();
const RATE_WINDOW_MS = 10_000;
const MAX_MESSAGES_PER_WINDOW = 35;

await mkdir(DATA_DIR, { recursive: true });
async function loadBlocks() {
  try {
    const lines = (await readFile(blocksFile, "utf8")).split("\n").filter(Boolean);
    for (const line of lines) {
      try { const row = JSON.parse(line); blockedPairs.add(`${row.blocker}:${row.blocked}`); } catch {}
    }
  } catch {}
}
await loadBlocks();

function send(ws, type, payload = {}) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...payload }));
}
function blocked(a, b) {
  return blockedPairs.has(`${a}:${b}`) || blockedPairs.has(`${b}:${a}`);
}
function removeFromQueue(ws) {
  const index = waiting.indexOf(ws);
  if (index >= 0) waiting.splice(index, 1);
}
function endRoom(ws, notify = true) {
  const room = rooms.get(ws);
  if (!room) return;
  rooms.delete(ws);
  const peer = room.a === ws ? room.b : room.a;
  rooms.delete(peer);
  if (notify) send(peer, "peer-left");
}
function compatible(a, b) {
  const regionOk = a.preferences.region === "Worldwide" || b.preferences.region === "Worldwide" || a.preferences.region === b.preferences.region;
  const languageOk = a.preferences.language === "Any language" || b.preferences.language === "Any language" || a.preferences.language === b.preferences.language;
  return regionOk && languageOk && !blocked(a.id, b.id) && !blocked(b.id, a.id);
}
function enqueue(ws, preferences) {
  removeFromQueue(ws);
  endRoom(ws);
  ws.preferences = {
    region: typeof preferences?.region === "string" ? preferences.region.slice(0, 40) : "Worldwide",
    language: typeof preferences?.language === "string" ? preferences.language.slice(0, 40) : "Any language",
  };
  ws.queued = true;
  for (let i = 0; i < waiting.length; i++) {
    const candidate = waiting[i];
    if (candidate.readyState === WebSocket.OPEN && candidate !== ws && compatible(ws, candidate)) {
      waiting.splice(i, 1);
      candidate.queued = false;
      ws.queued = false;
      rooms.set(ws, { a: ws, b: candidate });
      rooms.set(candidate, { a: ws, b: candidate });
      send(candidate, "matched", { peerId: ws.id, initiator: true });
      send(ws, "matched", { peerId: candidate.id, initiator: false });
      return;
    }
  }
  waiting.push(ws);
  send(ws, "queued", { position: waiting.length });
}
function rateAllowed(ws) {
  const now = Date.now();
  ws.messageTimes = ws.messageTimes.filter(t => now - t < RATE_WINDOW_MS);
  if (ws.messageTimes.length >= MAX_MESSAGES_PER_WINDOW) return false;
  ws.messageTimes.push(now);
  return true;
}
async function appendJson(file, value) {
  await appendFile(file, JSON.stringify(value) + "\n", { encoding: "utf8", mode: 0o600 });
}
function getPeer(ws) {
  const room = rooms.get(ws);
  if (!room) return null;
  return room.a === ws ? room.b : room.a;
}

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200).end(JSON.stringify({ ok: true, service: "umingle-signaling", online: clients.size, waiting: waiting.length }));
    return;
  }
  if (req.url?.startsWith("/admin/reports") || req.url?.startsWith("/admin/blocks")) {
    if (!MODERATOR_API_TOKEN || req.headers.authorization !== `Bearer ${MODERATOR_API_TOKEN}`) {
      res.writeHead(401).end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }
    if (req.method === "GET" && req.url === "/admin/reports") {
      try {
        const rows = (await readFile(reportsFile, "utf8")).split("\n").filter(Boolean).map(line => JSON.parse(line));
        res.writeHead(200).end(JSON.stringify({ reports: rows.slice(-500).reverse() }));
      } catch { res.writeHead(200).end(JSON.stringify({ reports: [] })); }
      return;
    }
    if (req.method === "GET" && req.url === "/admin/blocks") {
      res.writeHead(200).end(JSON.stringify({ blocks: [...blockedPairs] }));
      return;
    }
    res.writeHead(405).end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }
  res.writeHead(404).end(JSON.stringify({ error: "Not found" }));
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
server.on("upgrade", (request, socket, head) => {
  const origin = request.headers.origin;
  if (request.url !== "/ws" || !origin || !origins.has(origin)) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, ws => wss.emit("connection", ws, request));
});

wss.on("connection", ws => {
  ws.id = randomUUID();
  ws.preferences = { region: "Worldwide", language: "Any language" };
  ws.queued = false;
  ws.messageTimes = [];
  clients.set(ws.id, ws);
  send(ws, "welcome", { guestId: ws.id });

  ws.on("message", async raw => {
    if (!rateAllowed(ws)) { send(ws, "error", { message: "Too many requests. Please slow down." }); return; }
    let message;
    try { message = JSON.parse(raw.toString()); } catch { send(ws, "error", { message: "Invalid message." }); return; }
    try {
      if (message.type === "queue") {
        enqueue(ws, message.preferences);
      } else if (message.type === "next") {
        removeFromQueue(ws);
        endRoom(ws);
        enqueue(ws, message.preferences || ws.preferences);
      } else if (message.type === "leave") {
        removeFromQueue(ws);
        endRoom(ws);
        send(ws, "left");
      } else if (message.type === "signal") {
        const peer = getPeer(ws);
        if (peer && message.data && ["offer", "answer", "ice-candidate"].includes(message.data.type)) {
          send(peer, "signal", { data: message.data });
        }
      } else if (message.type === "chat") {
        const peer = getPeer(ws);
        const text = typeof message.text === "string" ? message.text.trim().slice(0, 1000) : "";
        if (peer && text) send(peer, "chat", { text, sentAt: Date.now() });
      } else if (message.type === "block") {
        const peer = getPeer(ws);
        if (peer) {
          const row = { blocker: ws.id, blocked: peer.id, createdAt: new Date().toISOString() };
          blockedPairs.add(`${row.blocker}:${row.blocked}`);
          await appendJson(blocksFile, row);
          endRoom(ws);
          send(ws, "blocked", { ok: true });
        } else send(ws, "blocked", { ok: false, message: "There is no active person to block." });
      } else if (message.type === "report") {
        const peer = getPeer(ws);
        const reason = ["harassment", "sexual_content", "underage", "scam", "spam", "other"].includes(message.reason) ? message.reason : "other";
        if (!peer) { send(ws, "report-result", { ok: false, message: "No active conversation to report." }); return; }
        const report = { id: randomUUID(), reporterSession: ws.id, reportedSession: peer.id, reason, details: typeof message.details === "string" ? message.details.slice(0, 2000) : "", status: "open", createdAt: new Date().toISOString() };
        await appendJson(reportsFile, report);
        send(ws, "report-result", { ok: true, reportId: report.id });
        endRoom(ws);
      } else {
        send(ws, "error", { message: "Unknown action." });
      }
    } catch (error) {
      console.error("message handler failed", error);
      send(ws, "error", { message: "The server could not process that action." });
    }
  });

  ws.on("close", () => {
    removeFromQueue(ws);
    endRoom(ws);
    clients.delete(ws.id);
  });
  ws.on("error", error => console.error("websocket error", error));
});

server.listen(PORT, HOST, () => console.log(`Umingle signaling listening on ${HOST}:${PORT}`));

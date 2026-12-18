import { createServer } from "node:http";
import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || "./data";
const MODERATOR_API_TOKEN = process.env.MODERATOR_API_TOKEN || "";
const SESSION_SECRET = process.env.SESSION_SECRET || "local-development-secret-change-before-deploy";
if (process.env.NODE_ENV === "production" && SESSION_SECRET === "local-development-secret-change-before-deploy") throw new Error("SESSION_SECRET must be set in production.");
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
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
const rateByGuest = new Map();

await mkdir(DATA_DIR, { recursive: true });
async function loadBlocks() {
  try {
    const lines = (await readFile(blocksFile, "utf8")).split("\n").filter(Boolean);
    for (const line of lines) {
      try { const row = JSON.parse(line); blockedPairs.add(row.blocker + ":" + row.blocked); } catch {}
    }
  } catch {}
}
await loadBlocks();

function sign(value) {
  return createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}
function issueGuestToken() {
  const payload = Buffer.from(JSON.stringify({ id: randomUUID(), exp: Date.now() + SESSION_TTL_MS })).toString("base64url");
  return payload + "." + sign(payload);
}
function verifyGuestToken(token) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const parts = token.split(".");
  const payload = parts[0];
  const signature = parts[1];
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.id !== "string" || data.exp < Date.now()) return null;
    return data;
  } catch { return null; }
}
function send(ws, type, payload = {}) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...payload }));
}
function blocked(a, b) {
  return blockedPairs.has(a + ":" + b) || blockedPairs.has(b + ":" + a);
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
  return regionOk && languageOk && !blocked(a.guestId, b.guestId);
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
      send(candidate, "matched", { peerId: ws.guestId, initiator: true });
      send(ws, "matched", { peerId: candidate.guestId, initiator: false });
      return;
    }
  }
  waiting.push(ws);
  send(ws, "queued", { position: waiting.length });
}
function rateAllowed(ws) {
  const now = Date.now();
  const times = (rateByGuest.get(ws.guestId) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (times.length >= MAX_MESSAGES_PER_WINDOW) { rateByGuest.set(ws.guestId, times); return false; }
  times.push(now);
  rateByGuest.set(ws.guestId, times);
  return true;
}
async function appendJson(file, value) {
  await appendFile(file, JSON.stringify(value) + "\n", { encoding: "utf8", mode: 0o600 });
}
async function readJsonLines(file) {
  try { return (await readFile(file, "utf8")).split("\n").filter(Boolean).map(line => JSON.parse(line)); }
  catch { return []; }
}
function getPeer(ws) {
  const room = rooms.get(ws);
  if (!room) return null;
  return room.a === ws ? room.b : room.a;
}
async function readBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) throw new Error("Request body too large");
  }
  return body ? JSON.parse(body) : {};
}

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  const origin = req.headers.origin;
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200).end(JSON.stringify({ ok: true, service: "umingle-signaling", online: clients.size, waiting: waiting.length }));
    return;
  }
  if (req.method === "GET" && req.url === "/session") {
    if (!origin || !origins.has(origin)) { res.writeHead(403).end(JSON.stringify({ error: "Origin not allowed" })); return; }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Cache-Control", "no-store");
    res.writeHead(200).end(JSON.stringify({ token: issueGuestToken() }));
    return;
  }
  if (req.url?.startsWith("/admin/reports") || req.url?.startsWith("/admin/blocks")) {
    if (!MODERATOR_API_TOKEN || req.headers.authorization !== "Bearer " + MODERATOR_API_TOKEN) {
      res.writeHead(401).end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }
    if (req.method === "GET" && req.url === "/admin/reports") {
      const reports = await readJsonLines(reportsFile);
      const audit = await readJsonLines(auditFile);
      const latest = new Map();
      for (const event of audit) if (event.reportId && event.status) latest.set(event.reportId, event.status);
      const result = reports.map(row => ({ ...row, status: latest.get(row.id) || row.status })).slice(-500).reverse();
      res.writeHead(200).end(JSON.stringify({ reports: result }));
      return;
    }
    if (req.method === "PATCH" && req.url?.startsWith("/admin/reports/")) {
      const id = decodeURIComponent(req.url.slice("/admin/reports/".length));
      try {
        const body = await readBody(req);
        if (!["reviewing", "actioned", "dismissed"].includes(body.status)) {
          res.writeHead(400).end(JSON.stringify({ error: "Invalid moderation status." }));
          return;
        }
        const reports = await readJsonLines(reportsFile);
        if (!reports.some(row => row.id === id)) { res.writeHead(404).end(JSON.stringify({ error: "Report not found." })); return; }
        await appendJson(auditFile, { id: randomUUID(), reportId: id, status: body.status, moderator: "token-authorized", notes: typeof body.notes === "string" ? body.notes.slice(0, 1000) : "", createdAt: new Date().toISOString() });
        res.writeHead(200).end(JSON.stringify({ ok: true, reportId: id, status: body.status }));
      } catch {
        res.writeHead(400).end(JSON.stringify({ error: "Invalid request body." }));
      }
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
  const url = new URL(request.url || "/", "http://localhost");
  const guest = verifyGuestToken(url.searchParams.get("token"));
  if (url.pathname !== "/ws" || !origin || !origins.has(origin) || !guest) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, ws => {
    ws.guestId = guest.id;
    wss.emit("connection", ws, request);
  });
});

wss.on("connection", ws => {
  ws.preferences = { region: "Worldwide", language: "Any language" };
  ws.queued = false;
  clients.set(ws.guestId, ws);
  send(ws, "welcome", { guestId: ws.guestId });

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
        if (peer && message.data && ["offer", "answer", "ice-candidate"].includes(message.data.type)) send(peer, "signal", { data: message.data });
      } else if (message.type === "chat") {
        const peer = getPeer(ws);
        const text = typeof message.text === "string" ? message.text.trim().slice(0, 1000) : "";
        if (peer && text) send(peer, "chat", { text, sentAt: Date.now() });
      } else if (message.type === "block") {
        const peer = getPeer(ws);
        if (peer) {
          const row = { blocker: ws.guestId, blocked: peer.guestId, createdAt: new Date().toISOString() };
          blockedPairs.add(row.blocker + ":" + row.blocked);
          await appendJson(blocksFile, row);
          endRoom(ws);
          send(ws, "blocked", { ok: true });
        } else send(ws, "blocked", { ok: false, message: "There is no active person to block." });
      } else if (message.type === "report") {
        const peer = getPeer(ws);
        const reason = ["harassment", "sexual_content", "underage", "scam", "spam", "other"].includes(message.reason) ? message.reason : "other";
        if (!peer) { send(ws, "report-result", { ok: false, message: "No active conversation to report." }); return; }
        const report = { id: randomUUID(), reporterSession: ws.guestId, reportedSession: peer.guestId, reason, details: typeof message.details === "string" ? message.details.slice(0, 2000) : "", status: "open", createdAt: new Date().toISOString() };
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
    clients.delete(ws.guestId);
  });
  ws.on("error", error => console.error("websocket error", error));
});

server.listen(PORT, HOST, () => console.log("Umingle signaling listening on " + HOST + ":" + PORT));

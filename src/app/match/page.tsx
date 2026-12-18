"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Video, VideoOff, Mic, MicOff, SkipForward, Flag, ShieldCheck, MessageCircle, Send, PhoneOff, Settings2, UserX } from "lucide-react";

type ChatMessage = { from: "you" | "stranger"; text: string; at: number };
type ServerMessage = { type: string; [key: string]: unknown };

const SIGNALING_URL = process.env.NEXT_PUBLIC_SIGNALING_URL || "";

export default function MatchPage() {
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const socket = useRef<WebSocket | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("Enable your camera and microphone, then find someone.");
  const [region, setRegion] = useState("Worldwide");
  const [language, setLanguage] = useState("Any language");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const send = useCallback((value: object) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(value));
  }, []);

  const closePeer = useCallback(() => {
    peer.current?.close();
    peer.current = null;
    setRemoteStream(null);
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    setConnected(false);
    pendingIce.current = [];
  }, []);

  const setupPeer = useCallback(async (initiator: boolean) => {
    closePeer();
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    peer.current = pc;
    const stream = localStream.current;
    stream?.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = event => {
      const incoming = event.streams[0];
      if (incoming) {
        setRemoteStream(incoming);
        if (remoteVideo.current) remoteVideo.current.srcObject = incoming;
      }
    };
    pc.onicecandidate = event => {
      if (event.candidate) send({ type: "signal", data: { type: "ice-candidate", candidate: event.candidate } });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") { setConnected(true); setStatus("You're connected. Say hello!"); }
      if (["failed", "disconnected"].includes(pc.connectionState)) { setConnected(false); setStatus("Connection interrupted. Try Next to find someone else."); }
    };
    if (initiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      send({ type: "signal", data: { type: "offer", description: pc.localDescription } });
    }
  }, [closePeer, send]);

  const handleServerMessage = useCallback(async (event: MessageEvent<string>) => {
    let data: ServerMessage;
    try { data = JSON.parse(event.data) as ServerMessage; } catch { return; }
    if (data.type === "welcome") setStatus("Connected to matchmaking. Ready to find someone.");
    if (data.type === "queued") setStatus("Looking for someone who matches your preferences…");
    if (data.type === "matched") {
      setMessages([]);
      setStatus("Someone joined. Connecting video…");
      await setupPeer(Boolean(data.initiator));
    }
    if (data.type === "signal") {
      const signal = data.data as { type: string; description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
      const pc = peer.current;
      if (!pc || !signal) return;
      if (signal.type === "offer" && signal.description) {
        await pc.setRemoteDescription(signal.description);
        for (const candidate of pendingIce.current.splice(0)) { try { await pc.addIceCandidate(candidate); } catch { /* ignore stale candidates */ } }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        send({ type: "signal", data: { type: "answer", description: pc.localDescription } });
      } else if (signal.type === "answer" && signal.description) {
        await pc.setRemoteDescription(signal.description);
        for (const candidate of pendingIce.current.splice(0)) { try { await pc.addIceCandidate(candidate); } catch { /* ignore stale candidates */ } }
      } else if (signal.type === "ice-candidate" && signal.candidate) {
        if (pc.remoteDescription) { try { await pc.addIceCandidate(signal.candidate); } catch { /* stale candidate after a room change */ } }
        else pendingIce.current.push(signal.candidate);
      }
    }
    if (data.type === "chat") setMessages(current => [...current, { from: "stranger", text: String(data.text || ""), at: Number(data.sentAt || Date.now()) }]);
    if (data.type === "peer-left") { closePeer(); setStatus("The other person left. Find someone new when you're ready."); }
    if (data.type === "left") { closePeer(); setStatus("You left the conversation."); }
    if (data.type === "blocked") { closePeer(); setStatus(data.ok ? "Person blocked. They won't be matched with you again." : String(data.message || "Unable to block this person.")); }
    if (data.type === "report-result") { closePeer(); setReportOpen(false); setStatus(data.ok ? "Report sent to the moderation queue. Thank you." : String(data.message || "Report could not be sent.")); }
    if (data.type === "error") setStatus(String(data.message || "A signaling error occurred."));
  }, [closePeer, send, setupPeer]);

  const connectSocket = useCallback(async () => {
    if (!SIGNALING_URL) throw new Error("Set NEXT_PUBLIC_SIGNALING_URL to your deployed signaling WebSocket URL.");
    if (socket.current?.readyState === WebSocket.OPEN) return;
    const tokenKey = "umingle.guest-session";
    let token = localStorage.getItem(tokenKey);
    if (token) {
      try { const payload = token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); if (JSON.parse(atob(payload)).exp < Date.now()) token = null; } catch { token = null; }
    }
    if (!token) {
      const httpBase = SIGNALING_URL.replace("wss://", "https://").replace("ws://", "http://").replace("/ws", "");
      const response = await fetch(httpBase + "/session", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not create a guest session. Check signaling server origin settings.");
      const session = await response.json() as { token: string };
      token = session.token;
      localStorage.setItem(tokenKey, token);
    }
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(SIGNALING_URL + "?token=" + encodeURIComponent(token || ""));
      socket.current = ws;
      ws.onmessage = event => { void handleServerMessage(event as MessageEvent<string>); };
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error("Could not connect to the matchmaking server."));
      ws.onclose = () => { closePeer(); setStatus("Disconnected from matchmaking server."); };
    });
  }, [closePeer, handleServerMessage]);

  const enableMedia = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStream.current = stream;
      setCameraOn(true); setMicOn(true);
      if (localVideo.current) localVideo.current.srcObject = stream;
      setStatus("Camera and microphone ready. Find someone to start.");
      return true;
    } catch {
      setStatus("Camera/microphone permission was denied or unavailable. Allow access in your browser and try again.");
      return false;
    }
  };

  const startMatching = async () => {
    setBusy(true);
    try {
      if (!localStream.current && !(await enableMedia())) return;
      await connectSocket();
      send({ type: "queue", preferences: { region, language } });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not start matchmaking.");
    } finally { setBusy(false); }
  };

  const next = () => {
    closePeer();
    setMessages([]);
    send({ type: "next", preferences: { region, language } });
    setStatus("Finding your next conversation…");
  };

  const leave = () => {
    send({ type: "leave" });
    closePeer();
    localStream.current?.getTracks().forEach(track => track.stop());
    localStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    setCameraOn(false); setMicOn(false);
    setStatus("You left. Camera and microphone are off.");
  };

  const toggleCamera = () => {
    const track = localStream.current?.getVideoTracks()[0];
    if (!track) { void enableMedia(); return; }
    track.enabled = !track.enabled;
    setCameraOn(track.enabled);
  };
  const toggleMic = () => {
    const track = localStream.current?.getAudioTracks()[0];
    if (!track) { void enableMedia(); return; }
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  const sendChat = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !connected) return;
    send({ type: "chat", text });
    setMessages(current => [...current, { from: "you", text, at: Date.now() }]);
    setDraft("");
  };

  const submitReport = () => send({ type: "report", reason: reportReason, details: reportDetails });
  const blockPerson = () => send({ type: "block" });

  useEffect(() => {
    if (remoteVideo.current && remoteStream) remoteVideo.current.srcObject = remoteStream;
  }, [remoteStream]);
  useEffect(() => () => {
    send({ type: "leave" });
    socket.current?.close();
    peer.current?.close();
    localStream.current?.getTracks().forEach(track => track.stop());
  }, [send]);

  return <AppShell>
    <section className="page-heading">
      <div className="eyebrow"><span className="live-dot" /> THE MEET ROOM</div>
      <h1>Make a new <em>connection.</em></h1>
      <p>Meet a stranger in a one-to-one video chat. No account required.</p>
    </section>
    <div className="match-layout">
      <section className="video-stage">
        <div className="video-panel">
          <video ref={localVideo} autoPlay muted playsInline />
          {!localStream.current && <div className="video-placeholder"><Video size={34} /><b>Your camera preview</b><small>Your camera stays off until you allow access.</small></div>}
          <span className="video-tag">YOU</span>
        </div>
        <div className="video-panel">
          <video ref={remoteVideo} autoPlay playsInline />
          {!remoteStream && <div className="video-placeholder"><div className="waiting-orb"><Video size={28} /></div><b>{status}</b><small>The other person's video appears here when connected.</small></div>}
          <span className="video-tag">STRANGER</span>
        </div>
        <div className="call-controls">
          <button className="control" onClick={toggleCamera} aria-label="Toggle camera" title="Camera">{cameraOn ? <Video /> : <VideoOff />}</button>
          <button className="control" onClick={toggleMic} aria-label="Toggle microphone" title="Microphone">{micOn ? <Mic /> : <MicOff />}</button>
          <button className="control danger" onClick={leave} aria-label="Leave chat" title="Leave"><PhoneOff /></button>
          <button className="control" onClick={next} aria-label="Next person" title="Next"><SkipForward /></button>
          <button className="control" onClick={() => setReportOpen(true)} aria-label="Report person" title="Report"><Flag /></button>
          <button className="control" onClick={blockPerson} aria-label="Block person" title="Block"><UserX /></button>
        </div>
        <div className="panel-card" style={{ marginTop: 14 }}>
          <button className="btn btn-primary full" onClick={startMatching} disabled={busy}>{busy ? "Connecting…" : "Find someone"}</button>
          <p className="fine-print" style={{ marginBottom: 0 }}>{status}</p>
        </div>
      </section>
      <aside className="match-sidebar">
        <div className="panel-card">
          <h3><Settings2 size={17} /> Match preferences</h3>
          <label>Region<select value={region} onChange={e => setRegion(e.target.value)}><option>Worldwide</option><option>Asia</option><option>Europe</option><option>Africa</option><option>North America</option></select></label>
          <label>Language<select value={language} onChange={e => setLanguage(e.target.value)}><option>Any language</option><option>English</option><option>Urdu</option><option>Spanish</option><option>Arabic</option><option>French</option></select></label>
        </div>
        <div className="panel-card chat-card">
          <h3><MessageCircle size={17} /> Live text chat</h3>
          <div className="chat-messages" aria-live="polite">
            {messages.length ? messages.map((message, index) => <p key={index}><b>{message.from === "you" ? "You" : "Stranger"}:</b> {message.text}</p>) : <small>Connect with someone to start chatting.</small>}
          </div>
          <form onSubmit={sendChat}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a message…" maxLength={1000} disabled={!connected} /><button aria-label="Send message" disabled={!connected || !draft.trim()}><Send size={16} /></button></form>
        </div>
        <div className="safety-reminder"><ShieldCheck size={18} /><span><b>Stay in control</b><small>Leave, report, or block at any time.</small></span></div>
      </aside>
    </div>
    {reportOpen && <div className="modal-backdrop"><div className="modal-card">
      <button className="modal-close" onClick={() => setReportOpen(false)}>×</button>
      <h2>Report a concern</h2><p>Your report is sent to the moderation queue with this guest session's ID.</p>
      <select value={reportReason} onChange={e => setReportReason(e.target.value)}><option value="harassment">Harassment</option><option value="sexual_content">Sexual or inappropriate content</option><option value="underage">Suspected underage user</option><option value="scam">Scam</option><option value="spam">Spam</option><option value="other">Other</option></select>
      <textarea value={reportDetails} onChange={e => setReportDetails(e.target.value)} maxLength={2000} placeholder="Additional details (optional)" />
      <button className="btn btn-primary full" onClick={submitReport}>Send report</button>
    </div></div>}
  </AppShell>;
}

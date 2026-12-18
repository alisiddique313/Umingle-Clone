"use client";

import { useState } from "react";
import { ArrowRight, AudioLines, Check, ChevronDown, Globe2, Heart, LockKeyhole, MessageCircle, Mic, Play, Radio, ShieldCheck, Sparkles, Video, Users, Zap } from "lucide-react";

export default function Home() {
  const [showToast, setShowToast] = useState(false);
  const [country, setCountry] = useState("Worldwide");
  const [language, setLanguage] = useState("Any language");
  const [filtersOpen, setFiltersOpen] = useState(false);

  function startMatching() {
    setShowToast(true);
    window.setTimeout(() => setShowToast(false), 3200);
  }

  return (
    <main>
      <div className="shell">
        <nav className="nav">
          <a className="brand" href="#" aria-label="Umingle home">
            <span className="brand-mark"><AudioLines size={21} strokeWidth={2.7}/></span>
            umingle<span style={{color:"var(--lime)"}}>.</span>
          </a>
          <div className="nav-links">
            <a href="#how-it-works">How it works</a>
            <a href="#safety">Your safety</a>
            <a href="#about">About us</a>
          </div>
          <div className="nav-actions">
            <button className="btn btn-ghost" onClick={() => alert("Sign in will be available when accounts are connected.")}>Log in</button>
            <a className="btn btn-primary" href="#start">Start chatting <ArrowRight size={15}/></a>
          </div>
        </nav>

        <section className="hero" id="about">
          <div>
            <div className="eyebrow"><span className="live-dot"/> A little closer to the world</div>
            <h1>One hello.<br/>A whole new <span>world.</span></h1>
            <p className="hero-copy">Meet someone you would never cross paths with. Real faces, spontaneous conversations, and little moments that make the world feel smaller.</p>
            <div className="hero-buttons">
              <button className="btn btn-primary" onClick={startMatching}><Video size={17}/> Meet someone new <ArrowRight size={15}/></button>
              <button className="btn btn-ghost" onClick={() => setFiltersOpen(!filtersOpen)}><Globe2 size={16}/> Explore filters <ChevronDown size={14}/></button>
            </div>
            {filtersOpen && <div style={{marginTop:16,padding:16,background:"var(--panel)",border:"1px solid var(--line)",borderRadius:16,maxWidth:410,display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              <label style={{fontSize:11,color:"var(--muted)"}}>Region<select value={country} onChange={e=>setCountry(e.target.value)} style={{display:"block",width:"100%",marginTop:7,padding:10,background:"#202820",color:"white",border:"1px solid var(--line)",borderRadius:9}}><option>Worldwide</option><option>Asia</option><option>Europe</option><option>North America</option><option>South America</option><option>Africa</option></select></label>
              <label style={{fontSize:11,color:"var(--muted)"}}>Language<select value={language} onChange={e=>setLanguage(e.target.value)} style={{display:"block",width:"100%",marginTop:7,padding:10,background:"#202820",color:"white",border:"1px solid var(--line)",borderRadius:9}}><option>Any language</option><option>English</option><option>Urdu</option><option>Spanish</option><option>French</option><option>Arabic</option></select></label>
              <div style={{gridColumn:"1 / -1",fontSize:10,color:"#849084"}}>Preview preferences · matching service will be connected in the next milestone.</div>
            </div>}
            <div className="micro-trust">
              <span><ShieldCheck size={14}/> Safety comes first</span>
              <span><LockKeyhole size={13}/> Privacy-minded</span>
              <span><Zap size={13}/> Just one click</span>
            </div>
          </div>

          <div className="visual-wrap">
            <div className="visual-glow"/>
            <div className="visual-grid">
              <div className="person-card">
                <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85" alt="Portrait of a smiling woman"/>
                <div className="person-info"><div><strong>Somewhere in the world</strong><small>A new story is waiting</small></div><span className="online-pill">● READY TO MEET</span></div>
              </div>
              <div className="person-card second">
                <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85" alt="Portrait of a smiling man"/>
                <div className="person-info"><div><strong>Your next hello</strong><small>Could be anyone</small></div><span className="online-pill">● LIVE ENERGY</span></div>
              </div>
            </div>
            <div className="floating-note"><span className="note-icon"><Heart size={15} fill="currentColor"/></span><span><b>Good conversations start here</b>Be curious. Be kind.</span></div>
          </div>
        </section>

        <div className="stats">
          <div className="stat"><Globe2 className="stat-icon" size={19}/><div><strong>Worldwide</strong><small>Different perspectives</small></div></div>
          <div className="stat"><MessageCircle className="stat-icon" size={19}/><div><strong>1 on 1</strong><small>Real conversations</small></div></div>
          <div className="stat"><ShieldCheck className="stat-icon" size={19}/><div><strong>Safety first</strong><small>Tools within reach</small></div></div>
        </div>

        <section className="section" id="how-it-works">
          <div className="section-head">
            <div className="eyebrow"><Sparkles size={13}/> Simple by design</div>
            <h2>Less scrolling.<br/>More <span style={{color:"var(--lime)"}}>connecting.</span></h2>
            <p>No endless profiles to swipe through. Just show up as yourself and let a good conversation find you.</p>
          </div>
          <div className="steps">
            <article className="step-card"><div className="step-number">01 / GET READY</div><div className="step-icon"><Video size={21}/></div><h3>Set your scene</h3><p>Choose your preferences and decide when your camera and microphone are ready to go.</p></article>
            <article className="step-card"><div className="step-number">02 / SAY HELLO</div><div className="step-icon"><Users size={21}/></div><h3>Meet someone new</h3><p>Get paired for a one-to-one conversation. Every introduction is a fresh beginning.</p></article>
            <article className="step-card"><div className="step-number">03 / KEEP IT REAL</div><div className="step-icon"><MessageCircle size={21}/></div><h3>Let it flow</h3><p>Talk, laugh, exchange ideas. If it is not your moment, leave and find a new connection.</p></article>
          </div>
        </section>

        <section className="safety" id="safety">
          <div><div className="eyebrow"><ShieldCheck size={14}/> Your comfort matters</div><h2>Good vibes.<br/><span style={{color:"var(--lime)"}}>Clear boundaries.</span></h2><p>A great experience starts with feeling in control. We are designing safety into every step, not hiding it in the fine print.</p><a href="#safety-tools" style={{display:"inline-flex",alignItems:"center",gap:8,color:"var(--lime)",fontSize:12,fontWeight:700,marginTop:12}}>Our safety approach <ArrowRight size={14}/></a></div>
          <div className="safety-list" id="safety-tools">
            <div className="safety-item"><span className="check"><Check size={15}/></span><span><b>You're always in control</b><br/><small style={{color:"var(--muted)"}}>Leave a conversation whenever you want.</small></span></div>
            <div className="safety-item"><span className="check"><ShieldCheck size={15}/></span><span><b>Report and block tools</b><br/><small style={{color:"var(--muted)"}}>Get help when someone crosses a line.</small></span></div>
            <div className="safety-item"><span className="check"><LockKeyhole size={15}/></span><span><b>Privacy by intention</b><br/><small style={{color:"var(--muted)"}}>Camera and microphone require your permission.</small></span></div>
            <div className="safety-item"><span className="check"><Heart size={15}/></span><span><b>Respect is the baseline</b><br/><small style={{color:"var(--muted)"}}>A community built around considerate conversations.</small></span></div>
          </div>
        </section>

        <section className="section" id="start">
          <div className="cta">
            <div className="eyebrow" style={{justifyContent:"center"}}><Radio size={14}/> Your next conversation awaits</div>
            <h2>The world is full of<br/><span style={{color:"var(--lime)"}}>interesting people.</span></h2>
            <p>Bring your curiosity. We'll take it from here.</p>
            <button className="btn btn-primary" onClick={startMatching}><Play size={15} fill="currentColor"/> Start your first chat <ArrowRight size={15}/></button>
            <div style={{marginTop:17,fontSize:10,color:"#788278"}}>Adults only · Be respectful · Stay safe</div>
          </div>
        </section>

        <footer className="footer">
          <div className="footer-inner">
            <a className="brand" href="#" style={{fontSize:19}}><span className="brand-mark" style={{width:29,height:29,borderRadius:10}}><AudioLines size={17}/></span>umingle<span style={{color:"var(--lime)"}}>.</span></a>
            <span>© {new Date().getFullYear()} Umingle. Made for meaningful moments.</span>
            <div className="footer-links"><a href="#safety">Safety</a><a href="#about">About</a><a href="mailto:hello@umingle.com">Contact</a></div>
          </div>
        </footer>
      </div>
      {showToast && <div className="toast">You're all set! Live matching is coming in the next build.</div>}
    </main>
  );
}

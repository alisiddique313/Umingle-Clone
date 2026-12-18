"use client";

import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { UserRound, Globe2, Languages, Save } from "lucide-react";

export default function Profile() {
  const [saved, setSaved] = useState(false);

  return (
    <AppShell>
      <section className="page-heading">
        <div className="eyebrow"><UserRound size={14} /> YOUR SPACE</div>
        <h1>A little about <em>you.</em></h1>
        <p>Set the details you want to share. Keep personal information private.</p>
      </section>
      <section className="profile-card">
        <div className="profile-avatar"><UserRound size={32} /></div>
        <label>Display name<input maxLength={30} placeholder="Your display name" /></label>
        <label>Short introduction<textarea maxLength={160} placeholder="A few things you enjoy…" /></label>
        <label><Globe2 size={15} /> Preferred region<select><option>Worldwide</option><option>Asia</option><option>Europe</option><option>Africa</option></select></label>
        <label><Languages size={15} /> Preferred language<select><option>English</option><option>Urdu</option><option>Spanish</option><option>Arabic</option></select></label>
        <button className="btn btn-primary full" onClick={() => setSaved(true)}><Save size={16} /> Save preview</button>
        {saved && <p className="notice">Preview saved for this page only. Profile storage and cross-device sync are not connected.</p>}
      </section>
    </AppShell>
  );
}

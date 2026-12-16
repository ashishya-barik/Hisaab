'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CURRENCIES, money } from '@/lib/format';
import { PageHead } from '@/components/ui';
import Avatar from '@/components/Avatar';
import ThemeSwitch from '@/components/ThemeSwitch';
import { toast } from '@/lib/alert';

export default function SettingsPage() {
  const { profile, saveProfile, currency, chooseCurrency, role } = useStore();
  const [f, setF] = useState(profile);
  const file = useRef(null);
  useEffect(() => setF(profile), [profile]);
  const bind = (name) => ({ id: name, value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });

  // Crop the chosen photo to a small square so it stays light in the browser
  const onPhoto = (e) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    if (!picked.type.startsWith('image/')) return toast('Please choose an image file', 'error');
    const url = URL.createObjectURL(picked);
    const img = new Image();
    img.onload = () => {
      const s = 256, scale = Math.max(s / img.width, s / img.height), w = img.width * scale, h = img.height * scale;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = s;
      canvas.getContext('2d').drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
      setF((p) => ({ ...p, photo: canvas.toDataURL('image/jpeg', 0.85) }));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <>
      <PageHead title="Settings" sub="Your profile and preferences" />
      <div className="grid">
        <section className="card wide">
          <h2>Profile</h2>
          <form onSubmit={(e) => { e.preventDefault(); saveProfile({ ...f, name: f.name.trim() || profile.name }); }}>
            <div className="profile-top">
              <Avatar profile={f} size={76} />
              <div className="profile-actions">
                <input ref={file} type="file" accept="image/*" hidden onChange={onPhoto} id="photo" />
                <button type="button" className="chip-btn" onClick={() => file.current.click()}><Camera size={15} aria-hidden="true" /> Change photo</button>
                {f.photo && <button type="button" className="chip-btn" onClick={() => setF({ ...f, photo: '' })}><Trash2 size={15} aria-hidden="true" /> Remove</button>}
              </div>
              <span className="badge on">{role === 'admin' ? 'Super admin' : 'Customer'}</span>
            </div>
            <div className="two">
              <label className="field"><span>Full name</span><input {...bind('name')} autoComplete="name" required /></label>
              <label className="field"><span>Mobile number</span><input {...bind('mobile')} type="tel" autoComplete="tel" /></label>
            </div>
            <label className="field"><span>Email</span><input {...bind('email')} type="email" autoComplete="email" /></label>
            <button className="btn small">Save profile</button>
          </form>
        </section>

        <section className="card wide">
          <h2>Currency</h2>
          <p className="meta">Shown across the app, for example {money(125000)}. Only the symbol and number style change; amounts are not converted.</p>
          <div className="cur-grid">
            {CURRENCIES.map((c) => (
              <button type="button" key={c.code} className="cur" aria-pressed={currency === c.code} onClick={() => currency !== c.code && chooseCurrency(c.code)}>
                <b>{c.symbol.trim()}</b><span><strong>{c.code}</strong><small>{c.name}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Appearance</h2>
          <ThemeSwitch />
        </section>
      </div>
    </>
  );
}

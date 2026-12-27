'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CURRENCIES, money } from '@/lib/format';
import { PageHead } from '@/components/ui';
import Avatar from '@/components/Avatar';
import ThemeSwitch from '@/components/ThemeSwitch';
import BrandingSettings from '@/components/BrandingSettings';
import { toast } from '@/lib/alert';
import { api } from '@/lib/client';

// section: nothing = the customer's Settings page; 'profile' and 'application' = the two super admin pages
export default function SettingsView({ section }) {
  const { state, profile, saveProfile, currency, chooseCurrency, role, impersonator } = useStore();
  const [f, setF] = useState(profile);
  const file = useRef(null);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [pwError, setPwError] = useState('');
  const pwBind = (name) => ({ id: `pw-${name}`, type: 'password', value: pw[name], onChange: (e) => setPw({ ...pw, [name]: e.target.value }) });
  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.next.length < 8) return setPwError('The new password must be at least 8 characters.');
    if (pw.next === pw.current) return setPwError('The new password must be different from the current one.');
    if (pw.next !== pw.again) return setPwError('The new password and the confirm password do not match.');
    try {
      await api('/api/profile/password', 'POST', { current: pw.current, next: pw.next });
      setPwError('');
      setPw({ current: '', next: '', again: '' });
      toast('Password changed');
    } catch (err) { setPwError(err.message); }
  };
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
      <PageHead title={section === 'application' ? 'Application Settings' : section === 'profile' ? 'Profile' : 'Settings'}
        sub={section === 'application' ? 'Website images for everyone who visits' : 'Your profile and preferences'} />
      {role === 'admin' && (
        <nav className="settings-tabs" aria-label="Settings">
          <Link href="/settings/profile" aria-current={section === 'profile' ? 'page' : undefined}>Profile</Link>
          <Link href="/settings/application" aria-current={section === 'application' ? 'page' : undefined}>Application Settings</Link>
        </nav>
      )}
      <div className="grid">
        {section !== 'application' && (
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
        )}

        {/* Currency only matters for customers */}
        {!section && role !== 'admin' && (<>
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
        </>)}

        {section !== 'application' && (
        <section className="card">
          <h2>Appearance</h2>
          <ThemeSwitch />
        </section>
        )}

        {section === 'application' && role === 'admin' && !impersonator && <BrandingSettings />}

        {section !== 'application' && (
        <section className="card wide">
          <h2>Change password</h2>
          {impersonator ? <p className="meta">You are viewing this account as super admin, so the password cannot be changed here.</p> : <form onSubmit={changePassword}>
            <label className="field"><span>Current password</span><input {...pwBind('current')} autoComplete="current-password" required /></label>
            <div className="two">
              <label className="field"><span>New password</span><input {...pwBind('next')} autoComplete="new-password" required /></label>
              <label className="field"><span>Confirm new password</span><input {...pwBind('again')} autoComplete="new-password" required /></label>
            </div>
            {pwError && <p className="error" role="alert">{pwError}</p>}
            <button className="btn small">Change password</button>
          </form>}
        </section>
        )}
      </div>
    </>
  );
}
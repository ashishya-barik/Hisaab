'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import Logo from './Logo';
import { api } from '@/lib/client';
import { showError } from '@/lib/alert';

function PasswordField({ id, name, label, autoComplete, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <span id={`${id}-label`}>{label}</span>
      <div className="pw">
        <input id={id} name={name} type={show ? 'text' : 'password'} aria-labelledby={`${id}-label`} autoComplete={autoComplete} minLength={minLength} required />
        <button type="button" className="eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

export default function AuthForm({ mode }) {
  const isLogin = mode === 'login';
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (!isLogin && f.password !== f.again) return showError('Passwords do not match', 'Enter the same password in both fields.');
    setBusy(true);
    try {
      const r = isLogin
        ? await api('/api/auth/login', 'POST', { identifier: f.user, password: f.password })
        : await api('/api/auth/register', 'POST', { name: f.name, email: f.email, mobile: f.mobile, password: f.password });
      // The success message is shown on the dashboard (see AppShell)
      try {
        sessionStorage.setItem('hisaab-flash', JSON.stringify(isLogin
          ? { title: 'Signed in successfully', text: `Welcome back, ${r.user.name}.` }
          : { title: 'Account created', text: `Welcome to Hisaab, ${r.user.name}.` }));
      } catch (e2) {}
      window.location.assign(r.next); // full load, so the signed-in pages start fresh
    } catch (err) {
      setBusy(false);
      showError(isLogin ? 'Sign in failed' : 'Registration failed', err.message);
    }
  };

  return (
    <div className="auth">
      <section className="auth-hero">
        <Logo light tagline />
        <h1>Know where your money goes.</h1>
        <p>Add expenses in seconds, keep track of EMIs and income, and see your balance till today.</p>
      </section>
      <section className="auth-card">
        <h2>{isLogin ? 'Sign in' : 'Create your account'}</h2>
        <form onSubmit={submit}>
          {isLogin ? (
            <label className="field"><span>Email or mobile number</span><input id="user" name="user" autoComplete="username" required /></label>
          ) : (<>
            <label className="field"><span>Full name</span><input id="name" name="name" autoComplete="name" required /></label>
            <label className="field"><span>Email</span><input id="email" name="email" type="email" autoComplete="email" required /></label>
            <label className="field"><span>Mobile number (optional)</span><input id="mobile" name="mobile" type="tel" autoComplete="tel" /></label>
          </>)}
          <PasswordField id="password" name="password" label="Password" autoComplete={isLogin ? 'current-password' : 'new-password'} minLength={isLogin ? undefined : 8} />
          {!isLogin && <PasswordField id="again" name="again" label="Confirm password" autoComplete="new-password" />}
          <button className="btn" aria-busy={busy} aria-label={busy ? 'Please wait' : undefined}>
            {busy ? <span className="spinner" aria-hidden="true" /> : isLogin ? 'Sign in' : 'Register'}
          </button>
        </form>
        <p className="swap">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <Link href={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Sign in'}</Link>
        </p>
      </section>
    </div>
  );
}
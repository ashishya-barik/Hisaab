'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from './Logo';
import Loader from './Loader';
import ThemeSwitch from './ThemeSwitch';
import { useStore } from '@/lib/store';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const { setRole } = useStore();
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  // Static for now: no validation. Typing "admin" as the username opens the super admin panel (sample only).
  const submit = (e) => {
    e.preventDefault();
    const user = String(new FormData(e.currentTarget).get('user') || '').trim().toLowerCase();
    const admin = isLogin && user === 'admin';
    setRole(admin ? 'admin' : 'customer');
    setBusy(true);
    setTimeout(() => router.push(admin ? '/admin' : '/dashboard'), 900);
  };
  return (
    <div className="auth">
      {busy && <Loader full label="Signing you in" />}
      <section className="auth-hero">
        <Logo light />
        <h1>Know where your money goes.</h1>
        <p>Add expenses in seconds, keep track of EMIs and income, and see your balance till today.</p>
      </section>
      <section className="auth-card">
        <h2>{isLogin ? 'Sign in' : 'Create your account'}</h2>
        <form onSubmit={submit} noValidate>
          {!isLogin && <label className="field"><span>Full name</span><input id="name" name="name" autoComplete="name" /></label>}
          <label className="field"><span>Email or mobile number</span><input id="user" name="user" autoComplete="username" /></label>
          {!isLogin && <label className="field"><span>Mobile number</span><input id="mobile" name="mobile" type="tel" autoComplete="tel" /></label>}
          <label className="field"><span>Password</span><input id="password" name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} /></label>
          <button className="btn" disabled={busy}>{isLogin ? 'Sign in' : 'Register'}</button>
        </form>
        <p className="swap">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <Link href={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Sign in'}</Link>
        </p>
        <p className="hint">Sample version: leave the fields empty and tap the button. Type “admin” as the username to see the super admin panel.</p>
        <ThemeSwitch />
      </section>
    </div>
  );
}

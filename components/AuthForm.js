'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from './Logo';
import ThemeSwitch from './ThemeSwitch';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const isLogin = mode === 'login';
  // Static for now: no validation, sign in goes straight to the dashboard.
  // Typing "admin" as the username opens the super admin panel (sample only).
  const submit = (e) => {
    e.preventDefault();
    const user = String(new FormData(e.currentTarget).get('user') || '').trim().toLowerCase();
    router.push(isLogin && user === 'admin' ? '/admin' : '/dashboard');
  };
  return (
    <div className="auth">
      <section className="auth-hero">
        <Logo light />
        <h1>Know where every rupee goes.</h1>
        <p>Add expenses in seconds, keep track of EMIs and income, and see your balance till today.</p>
      </section>
      <section className="auth-card">
        <h2>{isLogin ? 'Sign in' : 'Create your account'}</h2>
        <form onSubmit={submit} noValidate>
          {!isLogin && <label className="field"><span>Full name</span><input id="name" autoComplete="name" /></label>}
          <label className="field"><span>Email or mobile number</span><input id="user" name="user" autoComplete="username" /></label>
          {!isLogin && <label className="field"><span>Mobile number</span><input id="mobile" type="tel" autoComplete="tel" /></label>}
          <label className="field"><span>Password</span><input id="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} /></label>
          <button className="btn">{isLogin ? 'Sign in' : 'Register'}</button>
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

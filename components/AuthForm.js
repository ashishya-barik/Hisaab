'use client';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { LogoMark, APP_NAME, TAGLINE } from './Logo';
import { InstallButton } from './Install';
import { api } from '@/lib/client';
import { showError } from '@/lib/alert';

// Floating-label field. The placeholder is a single space so CSS can tell when the box has text.
function Field({ id, name, label, type = 'text', autoComplete, required = true, minLength, delay = 0, children }) {
  return (
    <label className="au-f au-rise" style={{ animationDelay: `${delay}s` }}>
      <input id={id} name={name} type={type} placeholder=" " autoComplete={autoComplete} required={required} minLength={minLength} />
      <span>{label}</span>
      {children}
    </label>
  );
}

function PasswordField({ id, name, label, autoComplete, minLength, delay }) {
  const [show, setShow] = useState(false);
  return (
    <Field id={id} name={name} label={label} type={show ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} delay={delay}>
      <button type="button" className="au-eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </Field>
  );
}

// /login and /register share this screen, so switching tabs slides the pill instead of reloading
export default function AuthForm({ mode: initial }) {
  const [mode, setMode] = useState(initial);
  const isLogin = mode === 'login';
  const [busy, setBusy] = useState(false);
  const go = (m) => {
    if (m === mode || busy) return;
    setMode(m);
    try { window.history.replaceState(null, '', m === 'login' ? '/login' : '/register'); } catch (e) {}
  };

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
    <div className="au">
      <i className="au-orb o1" aria-hidden="true" /><i className="au-orb o2" aria-hidden="true" /><i className="au-orb o3" aria-hidden="true" />
      <div className="au-card au-rise">
        <div className="au-brand">
          <span className="au-ring"><LogoMark size={60} /></span>
          <b>{APP_NAME}</b>
          <small>{TAGLINE}</small>
        </div>

        <div className="au-tabs" role="tablist" aria-label="Sign in or create account">
          <span className="au-pill" style={{ transform: isLogin ? 'none' : 'translateX(100%)' }} aria-hidden="true" />
          <button type="button" role="tab" aria-selected={isLogin} onClick={() => go('login')}>Sign in</button>
          <button type="button" role="tab" aria-selected={!isLogin} onClick={() => go('register')}>Create account</button>
        </div>

        <div className="au-head au-rise" key={`h-${mode}`}>
          <h1>{isLogin ? 'Welcome back' : 'Start with a clean slate'}</h1>
          <p>{isLogin ? 'Sign in to see where your money went today.' : 'Your account starts empty. Add data when you are ready.'}</p>
        </div>

        <form onSubmit={submit} key={mode}>
          {isLogin ? (
            <Field id="user" name="user" label="Email or mobile number" autoComplete="username" delay={0.04} />
          ) : (<>
            <Field id="name" name="name" label="Full name" autoComplete="name" delay={0.04} />
            <Field id="email" name="email" type="email" label="Email" autoComplete="email" delay={0.09} />
            <Field id="mobile" name="mobile" type="tel" label="Mobile number (optional)" autoComplete="tel" required={false} delay={0.14} />
          </>)}
          <PasswordField id="password" name="password" label="Password" autoComplete={isLogin ? 'current-password' : 'new-password'} minLength={isLogin ? undefined : 8} delay={0.1} />
          {!isLogin && <PasswordField id="again" name="again" label="Confirm password" autoComplete="new-password" delay={0.19} />}
          <div className="au-rise" style={{ animationDelay: '0.24s' }}>
            <button className="au-go" aria-busy={busy} aria-label={busy ? 'Please wait' : undefined}>
              <i aria-hidden="true" />
              {busy ? <span className="au-spin" aria-hidden="true" /> : <span>{isLogin ? 'Sign in' : 'Register'}</span>}
            </button>
          </div>
        </form>

        <p className="au-swap">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <button type="button" onClick={() => go(isLogin ? 'register' : 'login')}>{isLogin ? 'Create an account' : 'Sign in'}</button>
        </p>
        <InstallButton variant="link" />
      </div>
    </div>
  );
}
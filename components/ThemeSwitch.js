'use client';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

// Sun / moon switch. Light is the default; the choice is remembered in this browser.
export default function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.dataset.theme === 'dark'); }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch (e) {}
  };
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" className="tswitch"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
      <span className="thumb" />
      <Sun className="sun" size={16} strokeWidth={2} aria-hidden="true" />
      <Moon className="moon" size={16} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
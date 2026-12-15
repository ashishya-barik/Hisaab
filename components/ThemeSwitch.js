'use client';
import { useEffect, useState } from 'react';
import { Segmented } from './ui';

// Light is the default. The choice is remembered in this browser.
export default function ThemeSwitch() {
  const [theme, setTheme] = useState('light');
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  const choose = (t) => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
  };
  return (
    <div className="theme">
      <span>Theme</span>
      <Segmented label="Theme" value={theme} onChange={choose} options={[['light', 'Light'], ['dark', 'Dark']]} />
    </div>
  );
}

'use client';
// "Install app": registers the service worker, catches the browser's install offer and shows an Install button.
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Download } from 'lucide-react';

// Runs once in the root layout, early enough to catch the browser's offer
export default function PwaSetup() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
    const offer = (e) => { e.preventDefault(); window.__hisaabInstall = e; window.dispatchEvent(new Event('hisaab-install')); };
    const done = () => { window.__hisaabInstall = null; window.dispatchEvent(new Event('hisaab-install')); };
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', offer); window.removeEventListener('appinstalled', done); };
  }, []);
  return null;
}

function useInstall() {
  const [s, setS] = useState({ ready: false, can: false, ios: false, standalone: false });
  useEffect(() => {
    const read = () => {
      const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
      const ua = window.navigator.userAgent;
      const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1);
      setS({ ready: true, can: !!window.__hisaabInstall, ios, standalone });
    };
    read();
    window.addEventListener('hisaab-install', read);
    return () => window.removeEventListener('hisaab-install', read);
  }, []);

  const install = async () => {
    const p = window.__hisaabInstall;
    if (p) {
      p.prompt();
      try { await p.userChoice; } catch (e) {}
      window.__hisaabInstall = null;
      window.dispatchEvent(new Event('hisaab-install'));
      return;
    }
    // iPhone and iPad have no install prompt: show the steps instead
    Swal.fire({
      icon: 'info', title: 'Install Hisaab',
      html: 'In Safari, tap the <b>Share</b> button, then choose <b>Add to Home Screen</b>.',
      confirmButtonText: 'Got it', buttonsStyling: false,
      customClass: { popup: 'hs-popup', confirmButton: 'hs-btn hs-confirm' },
    });
  };
  return { show: s.ready && !s.standalone && (s.can || s.ios), install };
}

// variant 'bar' = desktop top bar, 'link' = text link under the sign-in card, 'sheet' = full-width button in the phone menu
export function InstallButton({ variant = 'bar' }) {
  const { show, install } = useInstall();
  if (!show) return null;
  const cls = variant === 'bar' ? 'logout-btn' : variant === 'sheet' ? 'btn ghost' : 'au-install';
  return (
    <button type="button" className={cls} onClick={install}>
      <Download size={variant === 'link' ? 16 : 17} strokeWidth={1.75} aria-hidden="true" />Install app
    </button>
  );
}
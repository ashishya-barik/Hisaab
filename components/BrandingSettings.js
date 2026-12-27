'use client';
import { useRef, useState } from 'react';
import { Upload, RotateCcw } from 'lucide-react';
import { useBrand } from './BrandProvider';
import { DefaultMark } from './Logo';
import { confirmAction, showError, showSuccess } from '@/lib/alert';
import { api } from '@/lib/client';

// What each image is for, and the size the browser converts the chosen file to before uploading
const ROWS = [
  { slot: 'logo', title: 'Logo', hint: 'Shown in the sidebar, on the login page and while loading. The name stays next to it. A square PNG, JPG or SVG works best.',
    spec: { w: 512, h: 512, mode: 'fit', type: 'image/png' }, fallback: null },
  { slot: 'favicon', title: 'Favicon', hint: 'The small icon in the browser tab. Use a square image, at least 256 × 256 pixels.',
    spec: { w: 256, h: 256, mode: 'contain', type: 'image/png' }, fallback: '/brand-default/icon.svg' },
  { slot: 'share', title: 'Share image', hint: 'Shown when the link is shared on WhatsApp, Facebook, LinkedIn and similar. Use 1200 × 630 pixels; other sizes are cropped to fit. Apps keep old previews for a while.',
    spec: { w: 1200, h: 630, mode: 'cover', type: 'image/jpeg' }, fallback: '/brand-default/share.png' },
];

const loadImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not an image the browser can read.')); };
  img.src = url;
});

// Draw the chosen image onto a canvas of the right size and turn it into a PNG or JPEG file
async function convert(file, { w, h, mode, type }) {
  const img = await loadImage(file);
  const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
  const scale = mode === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = Math.round(iw * scale), dh = Math.round(ih * scale);
  const canvas = document.createElement('canvas');
  canvas.width = mode === 'fit' ? dw : w;
  canvas.height = mode === 'fit' ? dh : h;
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.9));
  if (!blob) throw new Error('Could not prepare that image.');
  return blob;
}

function Row({ slot, title, hint, spec, fallback }) {
  const version = useBrand()[slot];
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const blob = await convert(file, spec);
      const form = new FormData();
      form.append('slot', slot);
      form.append('file', blob, `${slot}.${spec.type === 'image/png' ? 'png' : 'jpg'}`);
      const res = await fetch('/api/admin/branding', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      await showSuccess(`${title} updated`, 'The page will reload to show it.');
      window.location.reload();
    } catch (err) {
      setBusy(false);
      showError(`${title} not updated`, err.message);
    }
  };

  const reset = async () => {
    if (!(await confirmAction(`Reset the ${title.toLowerCase()}?`, 'The built-in Hisaab image will be used again.', 'Yes, reset'))) return;
    try {
      await api('/api/admin/branding', 'DELETE', { slot });
      await showSuccess(`${title} reset`, 'The page will reload to show it.');
      window.location.reload();
    } catch (err) { showError(`${title} not reset`, err.message); }
  };

  return (
    <div className="brand-row">
      <div className={slot === 'share' ? 'brand-prev wide' : 'brand-prev'}>
        {version ? <img src={`/brand/${slot}?v=${version}`} alt={`Current ${title.toLowerCase()}`} />
          : fallback ? <img src={fallback} alt={`Default ${title.toLowerCase()}`} /> : <DefaultMark size={44} />}
      </div>
      <div className="brand-text"><strong>{title}</strong><small>{hint}</small><small>{version ? 'Custom image in use' : 'Default image in use'}</small></div>
      <div className="brand-actions">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={upload} id={`brand-${slot}`} />
        <button type="button" className="chip-btn" aria-busy={busy} disabled={busy} onClick={() => input.current.click()}>
          <Upload size={15} aria-hidden="true" /> {busy ? 'Uploading…' : 'Upload'}
        </button>
        {version && <button type="button" className="chip-btn" disabled={busy} onClick={reset}><RotateCcw size={15} aria-hidden="true" /> Reset</button>}
      </div>
    </div>
  );
}

export default function BrandingSettings() {
  return (
    <section className="card wide">
      <h2>Website images</h2>
      <p className="meta">Only the super admin can change these. They apply to every visitor.</p>
      {ROWS.map((r) => <Row key={r.slot} {...r} />)}
    </section>
  );
}
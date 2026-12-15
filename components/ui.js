'use client';
import { useEffect } from 'react';
import { inr, niceDate, MONTHS } from '@/lib/format';
import { TODAY } from '@/lib/data';
import { FIRST_YEAR, shift } from '@/lib/calc';

export function PageHead({ title, sub, action }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {action}
    </div>
  );
}

export function Stat({ label, value, tone, note }) {
  return (
    <div className={`stat ${tone || ''}`}>
      <span>{label}</span>
      <strong>{inr(value)}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function PeriodFilter({ mode, setMode, anchor, setAnchor }) {
  const y = anchor.slice(0, 4);
  const label = mode === 'day' ? niceDate(anchor) : mode === 'month' ? `${MONTHS[+anchor.slice(5, 7) - 1]} ${y}` : y;
  const cut = mode === 'day' ? 10 : mode === 'month' ? 7 : 4;
  return (
    <div className="filter">
      <Segmented label="Period" value={mode} onChange={(m) => { setMode(m); setAnchor(TODAY); }}
        options={[['day', 'Daily'], ['month', 'Monthly'], ['year', 'Annual']]} />
      <div className="stepper">
        <button type="button" aria-label="Previous" disabled={+y <= FIRST_YEAR} onClick={() => setAnchor(shift(mode, anchor, -1))}>‹</button>
        <strong>{label}</strong>
        <button type="button" aria-label="Next" disabled={anchor.slice(0, cut) >= TODAY.slice(0, cut)} onClick={() => setAnchor(shift(mode, anchor, 1))}>›</button>
      </div>
    </div>
  );
}

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>✕</button></header>
        {children}
      </div>
    </div>
  );
}

export function Row({ title, sub, amount, tone, onDelete }) {
  return (
    <li className="row">
      <div className="row-main"><strong>{title}</strong><span>{sub}</span></div>
      <b className={`amt ${tone || ''}`}>{inr(amount)}</b>
      {onDelete && <button type="button" className="icon-btn" aria-label={`Delete ${title}`} onClick={onDelete}>✕</button>}
    </li>
  );
}

export const Empty = ({ children }) => <p className="empty">{children}</p>;

'use client';
// Import a PhonePe or Google Pay statement: choose the app, upload, check the draft, confirm.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileUp, ArrowLeft, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { api } from '@/lib/client';
import { toast, confirmAction, confirmDelete } from '@/lib/alert';
import { niceDate } from '@/lib/format';
import { IMPORT_CATEGORIES } from '@/lib/upiImport';
import { PageHead, Segmented } from '@/components/ui';

const APPS = ['PhonePe', 'Google Pay'];
const HOW = {
  PhonePe: 'Open PhonePe, go to History, then Download Statement, choose the period and download the PDF.',
  'Google Pay': 'Open Google Pay, tap your profile picture, open your transaction history or statement and download it as a PDF.',
};
const rupees = (n) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const STATUS = { new: ['New', 'on'], duplicate: ['Already added', ''], possible: ['May be added already', 'warn'] };

export default function ImportStatement() {
  const { user, impersonator, addImported } = useStore();
  const router = useRouter();
  const [app, setApp] = useState('PhonePe');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [draft, setDraft] = useState(null); // the draft being checked
  const [pick, setPick] = useState({}); // row id -> { include, category, remarks }
  const fileInput = useRef(null);
  const blocked = impersonator ? 'You are viewing this account as super admin, so changes are turned off.' : user.currency !== 'INR' ? 'UPI statements are in rupees. Change your currency to INR in Settings to import.' : '';

  useEffect(() => {
    if (blocked) return;
    api('/api/import').then((r) => setDrafts(r.drafts)).catch(() => {});
  }, [blocked]);

  const open = (d) => {
    setDraft(d);
    setPick(Object.fromEntries(d.rows.map((r) => [r.id, { include: r.status === 'new', category: r.category, remarks: r.payee }])));
    window.scrollTo({ top: 0 });
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append('app', app);
      body.append('file', file);
      const res = await fetch('/api/import', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { window.location.assign('/login'); return; }
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setDrafts((l) => [{ id: data.draft.id, app: data.draft.app, fileName: data.draft.fileName, createdAt: data.draft.createdAt, count: data.draft.rows.length }, ...l]);
      open(data.draft);
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const openDraft = async (id) => {
    try { open((await api(`/api/import/${id}`)).draft); } catch (err) { toast(err.message, 'error'); setDrafts((l) => l.filter((d) => d.id !== id)); }
  };

  const discard = async (id) => {
    if (!(await confirmDelete('This draft will be removed. Nothing has been added to your expenses.'))) return;
    try {
      await api(`/api/import/${id}`, 'DELETE');
      setDrafts((l) => l.filter((d) => d.id !== id));
      if (draft?.id === id) setDraft(null);
      toast('Draft discarded');
    } catch (err) { toast(err.message, 'error'); }
  };

  const set = (id, patch) => setPick((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
  const chosen = draft ? draft.rows.filter((r) => r.status !== 'duplicate' && pick[r.id]?.include) : [];
  const total = chosen.reduce((s, r) => s + r.amount, 0);

  const confirm = async () => {
    if (!chosen.length || busy) return;
    if (!(await confirmAction(`Add ${chosen.length} expense${chosen.length > 1 ? 's' : ''}?`, `${rupees(total)} will be added to your Expenses as UPI payments.`, 'Yes, add them'))) return;
    setBusy(true);
    try {
      const rows = draft.rows.map((r) => ({ id: r.id, include: !!pick[r.id]?.include, category: pick[r.id]?.category, remarks: pick[r.id]?.remarks }));
      const r = await api(`/api/import/${draft.id}`, 'POST', { rows });
      addImported(r.items);
      try { sessionStorage.setItem('hisaab-expenses-anchor', r.items.map((x) => x.date).sort().pop()); } catch (e) {}
      toast(`${r.added} expense${r.added > 1 ? 's' : ''} added${r.duplicates ? `, ${r.duplicates} already there` : ''}`);
      router.push('/expenses');
    } catch (err) { toast(err.message, 'error'); setBusy(false); }
  };

  // ---------- Checking a draft ----------
  if (draft) {
    const newOnes = draft.rows.filter((r) => r.status === 'new');
    const skipped = [draft.stats.received && `${draft.stats.received} received`, draft.stats.failed && `${draft.stats.failed} failed or pending`, draft.stats.unclear && `${draft.stats.unclear} unclear`].filter(Boolean).join(', ');
    return (
      <>
        <PageHead title="Check your import" sub={`${draft.app} · ${draft.fileName}`} action={<button type="button" className="btn small ghost" onClick={() => setDraft(null)}><ArrowLeft size={16} aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Back</button>} />
        <section className="card imp-sum">
          <p><strong>{draft.counts.new}</strong> new{draft.counts.duplicate > 0 && <> · <strong>{draft.counts.duplicate}</strong> already added (skipped)</>}{draft.counts.possible > 0 && <> · <strong>{draft.counts.possible}</strong> may be added already</>}</p>
          <p className="meta">Only payments you sent that went through are listed.{skipped && ` Left out: ${skipped}.`} This is a draft. Nothing is added to Expenses until you confirm.</p>
          <div className="imp-tools">
            <button type="button" className="chip-btn" onClick={() => setPick((p) => Object.fromEntries(Object.entries(p).map(([id, v]) => [id, { ...v, include: draft.rows.find((r) => r.id === id).status === 'new' }])))}>Select all new ({newOnes.length})</button>
            <button type="button" className="chip-btn" onClick={() => setPick((p) => Object.fromEntries(Object.entries(p).map(([id, v]) => [id, { ...v, include: false }])))}>Clear</button>
          </div>
        </section>

        <section className="card">
          <ul className="list imp-list">
            {draft.rows.map((r) => {
              const p = pick[r.id] || {};
              const dup = r.status === 'duplicate';
              const [label, tone] = STATUS[r.status];
              return (
                <li key={r.id} className={`imp-row${dup ? ' dim' : ''}`}>
                  <input type="checkbox" className="imp-check" checked={!!p.include && !dup} disabled={dup} onChange={(e) => set(r.id, { include: e.target.checked })} aria-label={`Add ${r.payee}`} />
                  <div className="imp-main">
                    <div className="imp-top"><span className="meta">{niceDate(r.date)}{r.time && ` · ${r.time}`}</span><span className={`badge ${tone}`}>{label}</span></div>
                    {dup ? <strong>{r.payee}</strong> : <input className="imp-remarks" value={p.remarks ?? ''} maxLength={100} onChange={(e) => set(r.id, { remarks: e.target.value })} aria-label="Remarks" />}
                    {!dup && (
                      <select className="imp-cat" value={p.category} onChange={(e) => set(r.id, { category: e.target.value })} aria-label="Payment type">
                        {IMPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                      </select>
                    )}
                    {r.txnId && <span className="meta">Txn {r.txnId}</span>}
                  </div>
                  <strong className="amt">{rupees(r.amount)}</strong>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="imp-bar">
          <div><strong>{chosen.length}</strong> selected · {rupees(total)}</div>
          <div className="imp-bar-actions">
            <button type="button" className="btn small ghost" onClick={() => discard(draft.id)}><Trash2 size={16} aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Discard</button>
            <button type="button" className="btn small" disabled={!chosen.length || busy} aria-busy={busy} onClick={confirm}>Add {chosen.length || ''} to expenses</button>
          </div>
        </div>
      </>
    );
  }

  // ---------- Upload ----------
  return (
    <>
      <PageHead title="Import UPI statement" sub="Add your sent payments from PhonePe or Google Pay" action={<Link className="btn small ghost" href="/expenses">Back to expenses</Link>} />
      {blocked ? <section className="card"><p className="meta">{blocked}</p></section> : (
        <>
          <form className="card imp-form" onSubmit={upload}>
            <div className="field"><span>1. Choose your UPI app</span>
              <Segmented label="UPI app" value={app} onChange={setApp} options={APPS.map((a) => [a, a])} />
              <p className="meta">{HOW[app]} Menu names can differ between app versions.</p>
            </div>
            <div className="field"><span>2. Upload the statement (PDF or CSV, up to 5 MB)</span>
              <input ref={fileInput} id="statement" type="file" accept=".pdf,.csv,application/pdf,text/csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <button className="btn" disabled={!file || busy} aria-busy={busy}><FileUp size={18} aria-hidden="true" style={{ verticalAlign: '-4px' }} /> {busy ? 'Reading statement…' : 'Read statement'}</button>
            <ul className="meta imp-rules">
              <li>Only payments you sent that succeeded are imported. Money you received, and failed or pending payments, are left out.</li>
              <li>You check everything in a draft first. Payments already in Hisaab are skipped, so importing the same month again is safe.</li>
              <li>The statement file is read and then discarded. It is not kept.</li>
            </ul>
          </form>

          {drafts.length > 0 && (
            <section className="card">
              <h2>Your drafts</h2>
              <ul className="list">
                {drafts.map((d) => (
                  <li key={d.id} className="row">
                    <div className="row-main"><strong>{d.app} · {d.fileName || 'Statement'}</strong><span>{d.count} payments · {new Date(d.createdAt).toLocaleDateString('en-IN')}</span></div>
                    <button type="button" className="chip-btn" onClick={() => openDraft(d.id)}>Review</button>
                    <button type="button" className="chip-btn" onClick={() => discard(d.id)} aria-label="Discard draft"><Trash2 size={14} aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
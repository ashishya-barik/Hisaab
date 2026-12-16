'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY, PAYMENT_TYPES, EMI_TYPES, EMI_NAME_LABEL, UPI_APPS, BANKS } from '@/lib/data';
import { lastDay } from '@/lib/calc';
import { pad, currencySymbol } from '@/lib/format';
import { Segmented } from './ui';

function useFields(initial) {
  const [f, setF] = useState(initial);
  const bind = (name) => ({ id: name, value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });
  return [f, setF, bind];
}

const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
const Amount = ({ label, bind }) => (
  <Field label={label}><input {...bind} type="number" inputMode="decimal" min="1" step="any" placeholder="0" required /></Field>
);

export function ExpenseForm({ onDone }) {
  const { add } = useStore();
  const [f, setF, bind] = useFields({ amount: '', type: 'UPI', remarks: '', date: TODAY, app: '', txnId: '', bank: '', ref: '', last4: '' });
  const save = (e) => {
    e.preventDefault();
    const t = (v) => v.trim();
    const extra = f.type === 'UPI' ? { app: f.app, txnId: t(f.txnId) }
      : f.type === 'NEFT' ? { bank: f.bank, ref: t(f.ref) }
      : f.type === 'Card' ? { bank: f.bank, last4: t(f.last4) } : {};
    Object.keys(extra).forEach((k) => !extra[k] && delete extra[k]);
    add('expenses', { amount: +f.amount, type: f.type, date: f.date, remarks: t(f.remarks), extra });
    onDone();
  };
  const pick = (name, label, list) => (
    <Field label={`${label} (optional)`}>
      <select {...bind(name)}><option value="">Select</option>{list.map((x) => <option key={x}>{x}</option>)}</select>
    </Field>
  );
  return (
    <form onSubmit={save}>
      <Amount label={`Payment amount (${currencySymbol()})`} bind={bind('amount')} />
      <div className="field"><span>Payment type</span>
        <Segmented label="Payment type" value={f.type} onChange={(type) => setF({ ...f, type })} options={PAYMENT_TYPES.map((p) => [p, p])} />
      </div>
      {f.type === 'UPI' && (<>
        {pick('app', 'UPI app', UPI_APPS)}
        <Field label="UPI transaction ID (optional)"><input {...bind('txnId')} placeholder="e.g. 4123 4567 8901" autoComplete="off" /></Field>
      </>)}
      {f.type === 'NEFT' && (<>
        {pick('bank', 'Bank', BANKS)}
        <Field label="Reference number (optional)"><input {...bind('ref')} placeholder="UTR / reference number" autoComplete="off" /></Field>
      </>)}
      {f.type === 'Card' && (<>
        {pick('bank', 'Card bank', BANKS)}
        <Field label="Card number, last 4 digits (optional)"><input {...bind('last4')} inputMode="numeric" maxLength={4} pattern="[0-9]{4}" placeholder="1234" autoComplete="off" /></Field>
      </>)}
      <Field label="Remarks"><input {...bind('remarks')} placeholder="What was it for?" /></Field>
      <Field label="Date"><input {...bind('date')} type="date" max={TODAY} required /></Field>
      <button className="btn">Save expense</button>
    </form>
  );
}

export function IncomeForm({ onDone }) {
  const { add } = useStore();
  const [kind, setKind] = useState('extra');
  const [f, , bind] = useFields({ amount: '', remarks: '', date: TODAY, start: `${TODAY.slice(0, 7)}-01`, payDay: 1, weeklyOff: 0 });
  const save = (e) => {
    e.preventDefault();
    const amount = +f.amount;
    if (kind === 'extra') add('extras', { amount, date: f.date, remarks: f.remarks.trim() });
    else {
      const name = f.remarks.trim() || (kind === 'salary' ? 'Fixed salary' : 'Daily wages');
      add('sources', { kind, name, amount, start: f.start, end: '', ...(kind === 'salary' ? { payDay: +f.payDay } : { weeklyOff: +f.weeklyOff }) });
    }
    onDone();
  };
  return (
    <form onSubmit={save}>
      <Segmented label="Income type" value={kind} onChange={setKind}
        options={[['salary', 'Fixed salary'], ['daily', 'Daily wage'], ['extra', 'Extra / OT']]} />
      <Amount label={kind === 'salary' ? `Amount per month (${currencySymbol()})` : kind === 'daily' ? `Amount per day (${currencySymbol()})` : `Amount (${currencySymbol()})`} bind={bind('amount')} />
      {kind === 'extra' && <Field label="Date"><input {...bind('date')} type="date" max={TODAY} required /></Field>}
      {kind === 'salary' && <Field label="Salary day of the month"><input {...bind('payDay')} type="number" min="1" max="31" required /></Field>}
      {kind === 'daily' && (
        <Field label="Weekly off">
          <select {...bind('weeklyOff')}><option value="0">Sunday</option><option value="6">Saturday</option><option value="5">Friday</option><option value="-1">No weekly off</option></select>
        </Field>
      )}
      {kind !== 'extra' && <Field label="Start date"><input {...bind('start')} type="date" required /></Field>}
      <Field label="Remarks"><input {...bind('remarks')} placeholder={kind === 'extra' ? 'Overtime, extra duty…' : 'Name of this income'} /></Field>
      <button className="btn">Save income</button>
    </form>
  );
}

// Last instalment date: first EMI date on or after the start date, plus (count - 1) months
function emiFinish(start, day, count) {
  if (!start || !day || !count) return '';
  let y = +start.slice(0, 4), m = +start.slice(5, 7);
  if (Math.min(day, lastDay(y, m)) < +start.slice(8)) m++;
  m += count - 1;
  y += Math.floor((m - 1) / 12);
  m = ((m - 1) % 12) + 1;
  return `${y}-${pad(m)}-${pad(Math.min(day, lastDay(y, m)))}`;
}

export function EmiForm({ onDone }) {
  const { add } = useStore();
  const [f, setF, bind] = useFields({ type: EMI_TYPES[0], name: '', total: '', amount: '', dueDay: 5, start: TODAY, end: '', remarks: '' });
  const [manual, setManual] = useState(false);
  const count = +f.amount > 0 && +f.total > 0 ? Math.ceil(+f.total / +f.amount) : 0;
  const auto = emiFinish(f.start, +f.dueDay, count);
  const end = manual ? f.end : auto;
  const save = (e) => {
    e.preventDefault();
    add('emis', { type: f.type, name: f.name.trim(), total: +f.total, amount: +f.amount, dueDay: +f.dueDay, start: f.start, end, remarks: f.remarks.trim() });
    onDone();
  };
  return (
    <form onSubmit={save}>
      <Field label="EMI type"><select {...bind('type')}>{EMI_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
      <Field label={EMI_NAME_LABEL[f.type]}><input {...bind('name')} placeholder={EMI_NAME_LABEL[f.type]} /></Field>
      <Amount label={`Total amount of EMI (${currencySymbol()})`} bind={bind('total')} />
      <Amount label={`EMI amount per month (${currencySymbol()})`} bind={bind('amount')} />
      <Field label="EMI date (day of the month)"><input {...bind('dueDay')} type="number" min="1" max="31" required /></Field>
      <div className="two">
        <Field label="Start date"><input {...bind('start')} type="date" required /></Field>
        <Field label="Finish date"><input id="end" type="date" min={f.start} required value={end}
          onChange={(e) => { setF({ ...f, end: e.target.value }); setManual(true); }} /></Field>
      </div>
      {count > 0 && !manual && <p className="hint">{count} instalments, so the finish date is set automatically.</p>}
      {manual && <button type="button" className="chip-btn" onClick={() => setManual(false)}>Calculate finish date again</button>}
      <Field label="Remarks"><input {...bind('remarks')} placeholder="Any note" /></Field>
      <button className="btn">Save EMI</button>
    </form>
  );
}

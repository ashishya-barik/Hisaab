'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY, PAYMENT_METHODS, EXPENSE_TYPES, LOAN_TYPES, LOAN_NAME_LABEL, UPI_APPS, BANKS } from '@/lib/data';
import { lastDay, loanInfo } from '@/lib/calc';
import { pad, money, currencySymbol, currencyDecimals, currencyLocale } from '@/lib/format';
import { Segmented } from './ui';

function useFields(initial) {
  const [f, setF] = useState(initial);
  const bind = (name) => ({ id: name, value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });
  return [f, setF, bind];
}

const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
const LIMIT = 100; // longest text allowed in remarks, transaction ID, reference number and loan name

// Amount box: only digits and the decimal places of the chosen currency can be typed. Digits are grouped with commas
// in the currency's style (1,50,000.00 for rupees, 150,000.00 for dollars). The value kept by the form has no commas.
function Amount({ label, bind, value, readOnly, ...extra }) {
  const d = currencyDecimals();
  const locale = currencyLocale();
  const raw = String(value ?? bind.value ?? '');
  const input = useRef(null);
  const caret = useRef(null); // how many digits are before the cursor, so typing in the middle keeps its place
  const [, redraw] = useState(0);

  const clean = (text) => {
    let t = String(text).replace(d ? /[^\d.]/g : /\D/g, '');
    const dot = t.indexOf('.');
    if (dot >= 0) t = t.slice(0, dot + 1) + t.slice(dot + 1).replace(/\./g, '').slice(0, d);
    return t.replace(/^0+(?=\d)/, '').slice(0, 13);
  };
  const group = (r) => {
    const [whole, decimals] = r.split('.');
    const g = whole === '' ? '' : Number(whole).toLocaleString(locale);
    return decimals === undefined ? g : `${g}.${decimals}`;
  };
  const fixed = (r) => (r !== '' && Number(r) > 0 ? Number(r).toFixed(d) : r);
  const shown = group(readOnly ? fixed(raw) : raw);

  const change = (e) => {
    const { value: typed, selectionStart } = e.target;
    const next = clean(typed.replace(/,/g, ''));
    caret.current = Math.min(clean(typed.slice(0, selectionStart).replace(/,/g, '')).length, next.length);
    bind.onChange({ target: { value: next } });
    redraw((n) => n + 1);
  };
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    let seen = 0, pos = 0;
    while (pos < shown.length && seen < caret.current) { if (shown[pos] !== ',') seen++; pos++; }
    input.current.setSelectionRange(pos, pos);
    caret.current = null;
  });

  return (
    <Field label={label}>
      <input ref={input} id={bind.id} value={shown} readOnly={readOnly} required autoComplete="off"
        inputMode={d ? 'decimal' : 'numeric'} placeholder={(0).toFixed(d)}
        pattern={d ? `(?=.*[1-9])[\\d,]*\\.?\\d{0,${d}}` : '(?=.*[1-9])[\\d,]+'}
        title={d ? `Enter an amount above zero with up to ${d} decimal places` : 'Enter a whole amount above zero'}
        onChange={change} onBlur={() => !readOnly && bind.onChange({ target: { value: fixed(raw) } })} {...extra} />
    </Field>
  );
}

export function ExpenseForm({ onDone }) {
  const { add, state } = useStore();
  const [f, setF, bind] = useFields({ amount: '', category: 'Other', method: 'UPI', remarks: '', date: TODAY, loanId: '', app: '', txnId: '', bank: '', ref: '', last4: '' });
  const isLoan = f.category === 'Loan';
  const loans = state.loans.map((l) => ({ ...l, info: loanInfo(l, state.expenses) })).filter((l) => l.info.active);
  const loan = isLoan ? loans.find((l) => l.id === f.loanId) : null;
  // A loan payment always uses the amount set in the Loan module
  const amount = isLoan ? (loan ? String(loan.info.nextAmount) : '') : f.amount;

  const save = async (e) => {
    e.preventDefault();
    if (isLoan && !loan) return;
    const t = (v) => v.trim();
    const extra = f.method === 'UPI' ? { app: f.app, txnId: t(f.txnId) }
      : f.method === 'NEFT' ? { bank: f.bank, ref: t(f.ref) }
      : f.method === 'Card' ? { bank: f.bank, last4: t(f.last4) } : {};
    Object.keys(extra).forEach((k) => !extra[k] && delete extra[k]);
    const saved = await add('expenses', {
      amount: +amount, category: f.category, method: f.method, date: f.date, extra,
      remarks: t(f.remarks) || (loan ? loan.name : ''),
      ...(loan ? { loanId: loan.id } : {}),
    });
    if (saved) onDone();
  };
  const pick = (name, label, list) => (
    <Field label={`${label} (optional)`}>
      <select {...bind(name)}><option value="">Select</option>{list.map((x) => <option key={x}>{x}</option>)}</select>
    </Field>
  );
  return (
    <form onSubmit={save}>
      <Field label="Payment type">
        <select {...bind('category')}>{EXPENSE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
      </Field>
      {isLoan && (loans.length ? (
        <Field label="Loan">
          <select {...bind('loanId')} required>
            <option value="">Select an active loan</option>
            {loans.map((l) => <option key={l.id} value={l.id}>{l.type} · {l.name} (balance {money(l.info.remaining)})</option>)}
          </select>
        </Field>
      ) : <p className="error">No active loan. Add one in the Loan module first.</p>)}
      <Amount label={`Payment amount (${currencySymbol()})`} bind={bind('amount')} value={amount} readOnly={isLoan} />
      {isLoan && <p className="meta">The amount comes from the Loan module and cannot be changed here. The loan balance goes down when you save.</p>}
      <div className="field"><span>Payment method</span>
        <Segmented label="Payment method" value={f.method} onChange={(method) => setF({ ...f, method })} options={PAYMENT_METHODS.map((p) => [p, p])} />
      </div>
      {f.method === 'UPI' && (<>
        {pick('app', 'UPI app', UPI_APPS)}
        <Field label="UPI transaction ID (optional)"><input {...bind('txnId')} maxLength={LIMIT} placeholder="e.g. 4123 4567 8901" autoComplete="off" /></Field>
      </>)}
      {f.method === 'NEFT' && (<>
        {pick('bank', 'Bank', BANKS)}
        <Field label="Reference number (optional)"><input {...bind('ref')} maxLength={LIMIT} placeholder="UTR / reference number" autoComplete="off" /></Field>
      </>)}
      {f.method === 'Card' && (<>
        {pick('bank', 'Card bank', BANKS)}
        <Field label="Card number, last 4 digits (optional)"><input {...bind('last4')} inputMode="numeric" maxLength={4} pattern="[0-9]{4}" placeholder="1234" autoComplete="off" /></Field>
      </>)}
      <Field label="Remarks"><input {...bind('remarks')} maxLength={LIMIT} placeholder="What was it for?" /></Field>
      <Field label="Date"><input {...bind('date')} type="date" max={TODAY} required /></Field>
      <button className="btn" disabled={isLoan && !loan}>Save expense</button>
    </form>
  );
}

// Fixed salary or daily wage (whichever is chosen in Settings), and Extra / OT
export function IncomeForm({ onDone }) {
  const { add, state } = useStore();
  const mode = state.incomeMode;
  const [kind, setKind] = useState('extra');
  const [f, , bind] = useFields({ amount: '', remarks: '', date: TODAY, start: `${TODAY.slice(0, 7)}-01`, payDay: 1 });
  const save = async (e) => {
    e.preventDefault();
    const amount = +f.amount;
    let saved;
    if (kind === 'extra') saved = await add('extras', { amount, date: f.date, remarks: f.remarks.trim() });
    else {
      const name = f.remarks.trim() || (kind === 'salary' ? 'Fixed salary' : 'Daily wages');
      saved = await add('sources', { kind, name, amount, start: f.start, end: '', ...(kind === 'salary' ? { payDay: +f.payDay } : {}) });
    }
    if (saved) onDone();
  };
  return (
    <form onSubmit={save}>
      <Segmented label="Income type" value={kind} onChange={setKind}
        options={[mode === 'salary' ? ['salary', 'Fixed salary'] : ['daily', 'Daily wage'], ['extra', 'Extra / OT']]} />
      <Amount label={kind === 'salary' ? `Amount per month (${currencySymbol()})` : kind === 'daily' ? `Amount per day (${currencySymbol()})` : `Amount (${currencySymbol()})`} bind={bind('amount')} />
      {kind === 'extra' && <Field label="Date"><input {...bind('date')} type="date" max={TODAY} required /></Field>}
      {kind === 'salary' && <Field label="Salary day of the month"><input {...bind('payDay')} type="number" min="1" max="31" required /></Field>}
      {kind !== 'extra' && <Field label="Start date"><input {...bind('start')} type="date" required /></Field>}
      <Field label="Remarks"><input {...bind('remarks')} maxLength={LIMIT} placeholder={kind === 'extra' ? 'Overtime, extra duty…' : 'Name of this income'} /></Field>
      <p className="meta">Active income type: {mode === 'salary' ? 'Fixed salary' : 'Daily wage'}. You can change it at the top of the Income page.</p>
      <button className="btn">Save income</button>
    </form>
  );
}

// Last instalment date: first loan date on or after the start date, plus (count - 1) months
function finishDate(start, day, count) {
  if (!start || !day || !count) return '';
  let y = +start.slice(0, 4), m = +start.slice(5, 7);
  if (Math.min(day, lastDay(y, m)) < +start.slice(8)) m++;
  m += count - 1;
  y += Math.floor((m - 1) / 12);
  m = ((m - 1) % 12) + 1;
  return `${y}-${pad(m)}-${pad(Math.min(day, lastDay(y, m)))}`;
}

export function LoanForm({ onDone }) {
  const { add } = useStore();
  const [f, setF, bind] = useFields({ type: LOAN_TYPES[0], name: '', total: '', amount: '', dueDay: 5, start: TODAY, end: '', remarks: '' });
  const [manual, setManual] = useState(false);
  const tooHigh = +f.total > 0 && +f.amount > +f.total;
  const count = +f.amount > 0 && +f.total > 0 && !tooHigh ? Math.ceil(+f.total / +f.amount) : 0;
  const auto = finishDate(f.start, +f.dueDay, count);
  const end = manual ? f.end : auto;
  const save = async (e) => {
    e.preventDefault();
    if (tooHigh) return;
    const saved = await add('loans', { type: f.type, name: f.name.trim(), total: +f.total, amount: +f.amount, dueDay: +f.dueDay, start: f.start, end, remarks: f.remarks.trim() });
    if (saved) onDone();
  };
  return (
    <form onSubmit={save}>
      <Field label="Loan type"><select {...bind('type')}>{LOAN_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
      <Field label={LOAN_NAME_LABEL[f.type]}><input {...bind('name')} maxLength={LIMIT} placeholder={LOAN_NAME_LABEL[f.type]} /></Field>
      <Amount label={`Total amount of loan (${currencySymbol()})`} bind={bind('total')} />
      <Amount label={`EMI amount per month (${currencySymbol()})`} bind={bind('amount')} aria-invalid={tooHigh} />
      {tooHigh && <p className="error">EMI amount cannot be more than the total amount of the loan ({money(+f.total)}).</p>}
      <Field label="EMI date (day of the month)"><input {...bind('dueDay')} type="number" min="1" max="31" required /></Field>
      <div className="two">
        <Field label="Start date"><input {...bind('start')} type="date" required /></Field>
        <Field label="Finish date"><input id="end" type="date" min={f.start} required value={end}
          onChange={(e) => { setF({ ...f, end: e.target.value }); setManual(true); }} /></Field>
      </div>
      {count > 0 && !manual && <p className="hint">{count} instalments, so the finish date is set automatically.</p>}
      {manual && <button type="button" className="chip-btn" onClick={() => setManual(false)}>Calculate finish date again</button>}
      <Field label="Remarks"><input {...bind('remarks')} placeholder="Any note" /></Field>
      <button className="btn" disabled={tooHigh}>Save loan</button>
    </form>
  );
}
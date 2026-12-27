// Expenses, income and loans. One MongoDB collection per module, and every document carries the owner's `userId`.
// The owner always comes from the signed-in session, never from the request, so users can only touch their own data.
import { ObjectId } from 'mongodb';
import { getDb } from './db';
import { fail } from './api';
import { currencyDecimals } from './format';
import { PAYMENT_METHODS, EXPENSE_TYPES, LOAN_TYPES, UPI_APPS, BANKS } from './data';

const MAX_PER_USER = 20000;

// ---- Checking what the browser sends -------------------------------------------------------------------------
const text = (v, max) => String(v ?? '').trim().slice(0, max);
// Amounts keep the decimal places of the customer's currency (2 for rupees, 0 for yen)
const amountOf = (v, dec = 2) => { const n = Number(v); const k = 10 ** dec; return Number.isFinite(n) && n > 0 && n <= 1e9 && Math.round(n * k) > 0 ? Math.round(n * k) / k : null; };
const isDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '2000-01-01' && s <= '2100-12-31';
};
const notFuture = (s) => s <= new Date(Date.now() + 864e5).toISOString().slice(0, 10); // a day of slack for time zones
const day = (v) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null; };

async function cleanExpense(b, { db, uid, dec }) {
  const amount = amountOf(b.amount, dec);
  if (!amount) return { error: 'Enter a valid amount.' };
  if (!isDate(b.date) || !notFuture(b.date)) return { error: 'Choose a valid date that is not in the future.' };
  if (!EXPENSE_TYPES.includes(b.category)) return { error: 'Choose a payment type.' };
  if (!PAYMENT_METHODS.includes(b.method)) return { error: 'Choose a payment method.' };
  const x = b.extra && typeof b.extra === 'object' ? b.extra : {};
  const extra = {};
  if (UPI_APPS.includes(x.app)) extra.app = x.app;
  if (BANKS.includes(x.bank)) extra.bank = x.bank;
  if (text(x.txnId, 100)) extra.txnId = text(x.txnId, 100);
  if (text(x.ref, 100)) extra.ref = text(x.ref, 100);
  if (x.last4) { if (!/^\d{4}$/.test(String(x.last4))) return { error: 'Card number must be the last 4 digits.' }; extra.last4 = String(x.last4); }
  const doc = { amount, date: b.date, category: b.category, method: b.method, remarks: text(b.remarks, 100), extra };
  if (b.category === 'Loan') {
    const loan = ObjectId.isValid(b.loanId) ? await db.collection('loans').findOne({ _id: new ObjectId(b.loanId), userId: uid }) : null;
    if (!loan) return { error: 'Choose one of your loans.' };
    doc.loanId = String(loan._id);
  }
  return { doc };
}

async function cleanExtra(b, { dec }) {
  const amount = amountOf(b.amount, dec);
  if (!amount) return { error: 'Enter a valid amount.' };
  if (!isDate(b.date) || !notFuture(b.date)) return { error: 'Choose a valid date that is not in the future.' };
  return { doc: { kind: 'extra', amount, date: b.date, remarks: text(b.remarks, 100) } };
}

async function cleanSource(b, { dec }) {
  if (b.kind !== 'salary' && b.kind !== 'daily') return { error: 'Choose fixed salary or daily wage.' };
  const amount = amountOf(b.amount, dec);
  if (!amount) return { error: 'Enter a valid amount.' };
  if (!isDate(b.start)) return { error: 'Choose a valid start date.' };
  const doc = { kind: b.kind, name: text(b.name, 100) || (b.kind === 'salary' ? 'Fixed salary' : 'Daily wages'), amount, start: b.start, end: '' };
  if (b.kind === 'salary') {
    doc.payDay = day(b.payDay);
    if (!doc.payDay) return { error: 'Salary day must be between 1 and 31.' };
  }
  return { doc };
}

async function cleanLoan(b, { dec }) {
  if (!LOAN_TYPES.includes(b.type)) return { error: 'Choose a loan type.' };
  const total = amountOf(b.total, dec), amount = amountOf(b.amount, dec);
  if (!total || !amount) return { error: 'Enter the total amount and the EMI amount.' };
  if (amount > total) return { error: 'EMI amount cannot be more than the total amount of the loan.' };
  const dueDay = day(b.dueDay);
  if (!dueDay) return { error: 'EMI date must be between 1 and 31.' };
  if (!isDate(b.start) || !isDate(b.end) || b.end < b.start) return { error: 'Choose a valid start and finish date.' };
  return { doc: { type: b.type, name: text(b.name, 100), total, amount, dueDay, start: b.start, end: b.end, remarks: text(b.remarks, 200) } };
}

// ---- The shape sent back to the browser ----------------------------------------------------------------------
const out = {
  expenses: (d) => ({ id: String(d._id), date: d.date, amount: d.amount, category: d.category, method: d.method, remarks: d.remarks || '', extra: d.extra || {}, ...(d.loanId ? { loanId: String(d.loanId) } : {}) }),
  extras: (d) => ({ id: String(d._id), date: d.date, amount: d.amount, remarks: d.remarks || '' }),
  sources: (d) => ({ id: String(d._id), kind: d.kind, name: d.name, amount: d.amount, start: d.start, end: d.end || '', ...(d.kind === 'salary' ? { payDay: d.payDay } : {}) }),
  loans: (d) => ({ id: String(d._id), type: d.type, name: d.name || '', total: d.total, amount: d.amount, dueDay: d.dueDay, start: d.start, end: d.end, remarks: d.remarks || '' }),
};

// Income documents hold both recurring income (kind salary or daily) and extra / OT income (kind extra)
export const KINDS = {
  expenses: { coll: 'expenses', clean: cleanExpense, out: out.expenses, mine: () => true },
  extras: { coll: 'incomes', clean: cleanExtra, out: out.extras, mine: (d) => d.kind === 'extra' },
  sources: { coll: 'incomes', clean: cleanSource, out: out.sources, mine: (d) => d.kind !== 'extra' },
  loans: { coll: 'loans', clean: cleanLoan, out: out.loans, mine: () => true },
};
export const isValidDate = isDate;

// Only a customer account may use these APIs, and a super admin viewing a customer's account can look but not change.
export function guard(session) {
  if (session.user.role !== 'customer') return fail('Only customer accounts have this data.', 403);
  if (session.impersonator) return fail('You are viewing this account as super admin, so changes are turned off.', 403);
  return null;
}
export const ownerId = (session) => new ObjectId(session.user.id);
export const tooMany = async (db, coll, uid) => (await db.collection(coll).countDocuments({ userId: uid })) >= MAX_PER_USER;

// ---- Loading everything for the signed-in customer -----------------------------------------------------------
export async function loadData(userId) {
  const db = await getDb();
  const uid = new ObjectId(userId);
  const mine = (coll, sort) => db.collection(coll).find({ userId: uid }).sort(sort).limit(MAX_PER_USER).toArray();
  const [expenses, incomes, loans] = await Promise.all([mine('expenses', { date: -1 }), mine('incomes', { createdAt: 1 }), mine('loans', { createdAt: 1 })]);
  return {
    expenses: expenses.map(out.expenses),
    sources: incomes.filter(KINDS.sources.mine).map(out.sources),
    extras: incomes.filter(KINDS.extras.mine).map(out.extras),
    loans: loans.map(out.loans),
  };
}
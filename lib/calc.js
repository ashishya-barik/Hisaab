// All money maths lives here so the API can reuse it later.
import { TODAY } from './data';
import { pad, MONTHS } from './format';
import { lastDay, monthlyDates } from './dates';

export { lastDay };
export const FIRST_YEAR = 2025;
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (s) => new Date(s + 'T00:00:00Z');
const min = (a, b) => (a < b ? a : b);
const within = (d, from, to) => d >= from && d <= to;
const sum = (list) => list.reduce((t, x) => t + x.amount, 0);

// Only the income type chosen in Settings (state.incomeMode: 'salary' or 'daily') counts.
// Extra / OT income always counts.
export function incomeEvents(state, from, to) {
  const until = min(to, TODAY); // only money already received
  const out = [];
  for (const s of state.sources) {
    if (s.kind !== state.incomeMode) continue;
    const end = s.end ? min(s.end, until) : until;
    if (s.kind === 'salary') {
      monthlyDates(s.start, end, s.payDay).forEach((date) => out.push({ date, amount: s.amount, kind: 'salary', label: s.name }));
    } else {
      for (let d = utc(s.start > from ? s.start : from); ymd(d) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        out.push({ date: ymd(d), amount: s.amount, kind: 'daily', label: s.name });
      }
    }
  }
  state.extras.forEach((e) => out.push({ ...e, kind: 'extra', label: e.remarks || 'Extra income' }));
  return out.filter((e) => within(e.date, from, until));
}

export const loanDates = (l) => monthlyDates(l.start, l.end, l.dueDay);

// A loan's balance is its total minus the expenses paid against it (Payment type "Loan").
export function loanInfo(l, expenses) {
  const paidList = expenses.filter((x) => x.loanId === l.id);
  const paidAmount = sum(paidList);
  const remaining = Math.max(0, l.total - paidAmount);
  const count = Math.ceil(l.total / l.amount);
  const status = remaining <= 0 ? 'Completed' : l.start > TODAY ? 'Not started' : l.end < TODAY ? 'Overdue' : 'Active';
  return {
    status, active: status === 'Active' || status === 'Overdue',
    paid: paidList.length, count, paidAmount, remaining,
    nextAmount: Math.min(l.amount, remaining), // what the next payment should be
    next: loanDates(l).find((d) => d > TODAY),
  };
}

export const expensesIn = (state, from, to) => state.expenses.filter((x) => within(x.date, from, to));

// Loan payments are expenses with category "Loan"; they are counted once, as "loan".
export function totals(state, from, to) {
  const list = expensesIn(state, from, to);
  const income = sum(incomeEvents(state, from, to));
  const loan = sum(list.filter((x) => x.category === 'Loan'));
  const expenses = sum(list) - loan;
  return { income, expenses, loan, spent: expenses + loan, balance: income - expenses - loan };
}

// Instalments still to come this month on active loans
export function upcomingLoan(state) {
  const y = +TODAY.slice(0, 4), m = +TODAY.slice(5, 7);
  const end = `${TODAY.slice(0, 7)}-${pad(lastDay(y, m))}`;
  return state.loans.reduce((t, l) => {
    const info = loanInfo(l, state.expenses);
    if (!info.active) return t;
    return t + Math.min(info.remaining, loanDates(l).filter((d) => d > TODAY && d <= end).length * l.amount);
  }, 0);
}

export function range(mode, anchor) {
  const y = anchor.slice(0, 4), m = anchor.slice(5, 7);
  if (mode === 'day') return [anchor, anchor];
  if (mode === 'month') return [`${y}-${m}-01`, `${y}-${m}-${pad(lastDay(+y, +m))}`];
  return [`${y}-01-01`, `${y}-12-31`];
}

export function shift(mode, anchor, step) {
  if (mode === 'day') { const d = utc(anchor); d.setUTCDate(d.getUTCDate() + step); return ymd(d); }
  let y = +anchor.slice(0, 4), m = +anchor.slice(5, 7);
  if (mode === 'year') y += step; else m += step;
  if (m < 1) { m = 12; y--; }
  if (m > 12) { m = 1; y++; }
  return `${y}-${pad(m)}-${pad(Math.min(+anchor.slice(8), lastDay(y, m)))}`;
}

export const monthRows = (state, year) =>
  MONTHS.map((label, i) => {
    const from = `${year}-${pad(i + 1)}-01`;
    return { label, from, ...totals(state, from, `${year}-${pad(i + 1)}-${pad(lastDay(year, i + 1))}`) };
  }).filter((r) => r.from <= TODAY);
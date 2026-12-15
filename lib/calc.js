// All money maths lives here so the API can reuse it later.
import { TODAY } from './data';
import { pad, MONTHS } from './format';

export const FIRST_YEAR = 2025;
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (s) => new Date(s + 'T00:00:00Z');
export const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const min = (a, b) => (a < b ? a : b);
const within = (d, from, to) => d >= from && d <= to;

// One date per month on `day` (clamped to short months), between start and end
function monthlyDates(start, end, day) {
  const out = [];
  let y = +start.slice(0, 4), m = +start.slice(5, 7);
  for (;;) {
    const d = `${y}-${pad(m)}-${pad(Math.min(day, lastDay(y, m)))}`;
    if (d > end) return out;
    if (d >= start) out.push(d);
    if (++m > 12) { m = 1; y++; }
  }
}

export function incomeEvents(state, from, to) {
  const until = min(to, TODAY); // only money already received
  const out = [];
  for (const s of state.sources) {
    const end = s.end ? min(s.end, until) : until;
    if (s.kind === 'salary') {
      monthlyDates(s.start, end, s.payDay).forEach((date) => out.push({ date, amount: s.amount, kind: 'salary', label: s.name }));
    } else {
      for (let d = utc(s.start > from ? s.start : from); ymd(d) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        if (d.getUTCDay() !== s.weeklyOff) out.push({ date: ymd(d), amount: s.amount, kind: 'daily', label: s.name });
      }
    }
  }
  state.extras.forEach((e) => out.push({ ...e, kind: 'extra', label: e.remarks || 'Extra income' }));
  return out.filter((e) => within(e.date, from, until));
}

export const emiDates = (e) => monthlyDates(e.start, e.end, e.dueDay);
export const emiPayments = (state, from, to) =>
  state.emis.flatMap((e) => emiDates(e).filter((d) => within(d, from, min(to, TODAY)))
    .map((date) => ({ date, amount: e.amount, label: `${e.type} EMI`, remarks: e.remarks })));

export function emiInfo(e) {
  const dates = emiDates(e);
  const paid = dates.filter((d) => d <= TODAY).length;
  const status = e.end < TODAY ? 'Completed' : e.start > TODAY ? 'Not started' : 'Active';
  return { status, active: status === 'Active', paid, total: dates.length, next: dates.find((d) => d > TODAY), remaining: (dates.length - paid) * e.amount };
}

const sum = (list) => list.reduce((t, x) => t + x.amount, 0);
export const expensesIn = (state, from, to) => state.expenses.filter((x) => within(x.date, from, to));

export function totals(state, from, to) {
  const income = sum(incomeEvents(state, from, to));
  const expenses = sum(expensesIn(state, from, to));
  const emi = sum(emiPayments(state, from, to));
  return { income, expenses, emi, spent: expenses + emi, balance: income - expenses - emi };
}

export const upcomingEmi = (state) => {
  const y = +TODAY.slice(0, 4), m = +TODAY.slice(5, 7);
  const end = `${TODAY.slice(0, 7)}-${pad(lastDay(y, m))}`;
  return state.emis.reduce((t, e) => t + emiDates(e).filter((d) => d > TODAY && d <= end).length * e.amount, 0);
};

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

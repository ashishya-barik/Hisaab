'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { TODAY, PAYMENT_METHODS } from '@/lib/data';
import { range, totals, expensesIn, loanInfo, monthRows, lastDay } from '@/lib/calc';
import { inr, niceDate, pad, MONTHS } from '@/lib/format';
import { PageHead, Stat, PeriodFilter, Row, Empty } from '@/components/ui';
import BarChart from '@/components/BarChart';

export default function Dashboard() {
  const { state } = useStore();
  const [mode, setMode] = useState('month');
  const [anchor, setAnchor] = useState(TODAY);
  const [from, to] = range(mode, anchor);
  const t = totals(state, from, to);
  const list = expensesIn(state, from, to).sort((a, b) => b.date.localeCompare(a.date));
  const byType = PAYMENT_METHODS.map((type) => ({ type, amount: list.filter((x) => x.method === type).reduce((s, x) => s + x.amount, 0) }));
  const biggest = Math.max(1, ...byType.map((x) => x.amount));
  const active = state.loans.filter((l) => loanInfo(l, state.expenses).active).length;

  let chart = null;
  if (mode === 'year') chart = monthRows(state, +anchor.slice(0, 4)).map((r) => ({ label: r.label[0], name: r.label, income: r.income, spent: r.spent }));
  if (mode === 'month') {
    const y = +anchor.slice(0, 4), m = +anchor.slice(5, 7);
    chart = Array.from({ length: lastDay(y, m) }, (_, i) => {
      const d = `${y}-${pad(m)}-${pad(i + 1)}`;
      const x = totals(state, d, d);
      return { label: i + 1, name: `${i + 1} ${MONTHS[m - 1]}`, income: x.income, spent: x.spent };
    });
  }

  return (
    <>
      <PageHead title="Dashboard" sub={`Today is ${niceDate(TODAY)}`} />
      <PeriodFilter mode={mode} setMode={setMode} anchor={anchor} setAnchor={setAnchor} />
      <div className="stats">
        <Stat label="Balance" value={t.balance} tone="hero" note="Income − expenses − loan paid" />
        <Stat label="Income" value={t.income} tone="good" />
        <Stat label="Expenses" value={t.expenses} tone="bad" />
        <Stat label="Loan paid" value={t.loan} />
      </div>
      <div className="grid">
        {chart && (
          <section className="card wide"><h2>Income and spending</h2><BarChart key={mode + from} data={chart} /></section>
        )}
        <section className="card">
          <h2>Expenses by payment method</h2>
          {byType.map((x) => (
            <div className="meter" key={x.type}>
              <span>{x.type}</span><div><i style={{ width: `${(x.amount / biggest) * 100}%` }} /></div><b>{inr(x.amount)}</b>
            </div>
          ))}
        </section>
        <section className="card">
          <h2>Loan status</h2>
          <div className="counts">
            <div><strong>{active}</strong><span>Active</span></div>
            <div><strong>{state.loans.length - active}</strong><span>Inactive</span></div>
          </div>
          <Link href="/loan" className="more">View all loans</Link>
        </section>
        <section className="card wide">
          <h2>{mode === 'day' ? 'Expenses on this day' : 'Latest expenses'}</h2>
          {list.length ? (
            <ul className="list">{list.slice(0, mode === 'day' ? 50 : 6).map((x) => (
              <Row key={x.id} title={x.remarks || x.category} sub={`${niceDate(x.date)} · ${x.category} · ${x.method}`} amount={x.amount} />
            ))}</ul>
          ) : <Empty>No expenses in this period.</Empty>}
          <Link href="/expenses" className="more">View all expenses</Link>
        </section>
      </div>
    </>
  );
}
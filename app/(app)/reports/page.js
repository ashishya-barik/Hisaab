'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY } from '@/lib/data';
import { FIRST_YEAR, monthRows } from '@/lib/calc';
import { inr } from '@/lib/format';
import { PageHead, Stat, Segmented } from '@/components/ui';
import BarChart from '@/components/BarChart';

export default function Reports() {
  const { state } = useStore();
  const thisYear = +TODAY.slice(0, 4);
  const [year, setYear] = useState(thisYear);
  const rows = monthRows(state, year);
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const income = sum('income'), savings = sum('balance');
  const rate = (s, i) => (i > 0 ? `${Math.round((s / i) * 100)}%` : '–');

  return (
    <>
      <PageHead title="Reports" sub="Income, spending and savings" />
      <Segmented label="Year" value={year} onChange={setYear} options={Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => [FIRST_YEAR + i, String(FIRST_YEAR + i)])} />
      <div className="stats">
        <Stat label="Savings" value={savings} tone="hero" note={`${rate(savings, income)} of income saved`} />
        <Stat label="Income" value={income} tone="good" />
        <Stat label="Expenses" value={sum('expenses')} tone="bad" />
        <Stat label="Loan paid" value={sum('loan')} />
      </div>
      <section className="card"><h2>Income and spending, {year}</h2>
        <BarChart key={year} data={rows.map((r) => ({ label: r.label[0], name: r.label, income: r.income, spent: r.spent }))} />
      </section>
      <section className="card">
        <h2>Monthly savings</h2>
        <div className="scroll"><table>
          <thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Loan</th><th>Savings</th><th>Saved</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.label}><td>{r.label}</td><td>{inr(r.income)}</td><td>{inr(r.expenses)}</td><td>{inr(r.loan)}</td><td>{inr(r.balance)}</td><td>{rate(r.balance, r.income)}</td></tr>
          ))}</tbody>
          <tfoot><tr><td>Total</td><td>{inr(income)}</td><td>{inr(sum('expenses'))}</td><td>{inr(sum('loan'))}</td><td>{inr(savings)}</td><td>{rate(savings, income)}</td></tr></tfoot>
        </table></div>
      </section>
    </>
  );
}
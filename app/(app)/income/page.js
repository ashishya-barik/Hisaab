'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY } from '@/lib/data';
import { range, incomeEvents } from '@/lib/calc';
import { inr, niceDate } from '@/lib/format';
import { PageHead, Stat, Sheet, Row, Empty } from '@/components/ui';
import { IncomeForm } from '@/components/forms';

const OFF = { 0: 'Sunday off', 5: 'Friday off', 6: 'Saturday off', '-1': 'all days' };

export default function Income() {
  const { state, remove, update } = useStore();
  const [open, setOpen] = useState(false);
  const month = incomeEvents(state, ...range('month', TODAY));
  const year = incomeEvents(state, ...range('year', TODAY));
  const sum = (list, kind) => list.filter((x) => !kind || x.kind === kind).reduce((s, x) => s + x.amount, 0);
  const extras = state.extras.filter((x) => x.date.startsWith(TODAY.slice(0, 7))).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHead title="Income" sub="Salary, daily wages and extra work" action={<button className="btn small" onClick={() => setOpen(true)}>+ Add income</button>} />
      <div className="stats">
        <Stat label="This month" value={sum(month)} tone="hero" note="Received till today" />
        <Stat label="This year" value={sum(year)} tone="good" note="1 Jan till today" />
      </div>
      <div className="grid">
        <section className="card">
          <h2>This month and year by type</h2>
          <table><thead><tr><th>Type</th><th>Month</th><th>Year</th></tr></thead>
            <tbody>{[['salary', 'Fixed salary'], ['daily', 'Daily wages'], ['extra', 'Extra / OT']].map(([k, name]) => (
              <tr key={k}><td>{name}</td><td>{inr(sum(month, k))}</td><td>{inr(sum(year, k))}</td></tr>
            ))}</tbody></table>
        </section>
        <section className="card">
          <h2>Recurring income</h2>
          <ul className="list">{state.sources.map((s) => (
            <li className="row" key={s.id}>
              <div className="row-main"><strong>{s.name}</strong>
                <span>{s.kind === 'salary' ? `Monthly, day ${s.payDay}` : `Per day, ${OFF[s.weeklyOff]}`} · from {niceDate(s.start)}{s.end && `, stopped ${niceDate(s.end)}`}</span></div>
              <b className="amt">{inr(s.amount)}</b>
              <button type="button" className="chip-btn" onClick={() => update('sources', s.id, { end: s.end ? '' : TODAY })}>{s.end ? 'Resume' : 'Stop'}</button>
            </li>
          ))}</ul>
        </section>
        <section className="card wide">
          <h2>Extra / overtime this month</h2>
          {extras.length ? <ul className="list">{extras.map((x) => (
            <Row key={x.id} title={x.remarks || 'Extra income'} sub={niceDate(x.date)} amount={x.amount} tone="good" onDelete={() => remove('extras', x.id)} />
          ))}</ul> : <Empty>No extra income this month.</Empty>}
        </section>
      </div>
      {open && <Sheet title="Add income" onClose={() => setOpen(false)}><IncomeForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}

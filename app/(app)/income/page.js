'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { TODAY } from '@/lib/data';
import { range, incomeEvents } from '@/lib/calc';
import { inr, niceDate } from '@/lib/format';
import { confirmAction } from '@/lib/alert';
import { PageHead, Stat, Sheet, Row, Empty } from '@/components/ui';
import { IncomeForm } from '@/components/forms';

export default function Income() {
  const { state, update } = useStore();
  const [open, setOpen] = useState(false);
  const mode = state.incomeMode;
  const modeName = mode === 'salary' ? 'Fixed salary' : 'Daily wages';
  const month = incomeEvents(state, ...range('month', TODAY));
  const year = incomeEvents(state, ...range('year', TODAY));
  const sum = (list, kind) => list.filter((x) => !kind || x.kind === kind).reduce((s, x) => s + x.amount, 0);
  // Stop or resume always asks first, in a SweetAlert2 box, and a message follows once it is saved
  const toggle = async (s) => {
    const name = s.kind === 'salary' ? 'fixed salary' : 'daily wage';
    const go = s.end
      ? await confirmAction(`Resume this ${name}?`, `“${s.name}” will be counted again, without a gap, from ${niceDate(s.start)} until today, including the period it was stopped.`, 'Yes, resume')
      : await confirmAction(`Stop this ${name}?`, `“${s.name}” will be counted only up to today (${niceDate(TODAY)}). Money already counted stays in your records. You can resume it later.`, 'Yes, stop');
    if (go) update('sources', s.id, { end: s.end ? '' : TODAY });
  };
  const sources = state.sources.filter((s) => s.kind === mode); // the other type is switched off
  const extras = state.extras.filter((x) => x.date.startsWith(TODAY.slice(0, 7))).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHead title="Income" sub={`${modeName} and extra work`} action={<button className="btn small" onClick={() => setOpen(true)}>+ Add income</button>} />
      <div className="stats">
        <Stat label="This month" value={sum(month)} tone="hero" note="Received till today" />
        <Stat label="This year" value={sum(year)} tone="good" note="1 Jan till today" />
      </div>
      <p className="meta">Active income type: <strong>{modeName}</strong>. Change it in <Link href="/settings">Settings</Link>.</p>
      <div className="grid">
        <section className="card">
          <h2>This month and year by type</h2>
          <table><thead><tr><th>Type</th><th>Month</th><th>Year</th></tr></thead>
            <tbody>{[[mode, modeName], ['extra', 'Extra / OT']].map(([k, name]) => (
              <tr key={k}><td>{name}</td><td>{inr(sum(month, k))}</td><td>{inr(sum(year, k))}</td></tr>
            ))}</tbody></table>
        </section>
        <section className="card">
          <h2>{modeName}</h2>
          {sources.length ? (
            <ul className="list">{sources.map((s) => (
              <li className="row" key={s.id}>
                <div className="row-main"><strong>{s.name}</strong>
                  <span>{s.kind === 'salary' ? `Monthly, day ${s.payDay}` : 'Every day'} · from {niceDate(s.start)}{s.end && `, stopped ${niceDate(s.end)}`}</span></div>
                <b className="amt">{inr(s.amount)}</b>
                <button type="button" className="chip-btn" onClick={() => toggle(s)}>{s.end ? 'Resume' : 'Stop'}</button>
              </li>
            ))}</ul>
          ) : <Empty>No {modeName.toLowerCase()} added yet. Tap “Add income”.</Empty>}
        </section>
        <section className="card wide">
          <h2>Extra / overtime this month</h2>
          {extras.length ? <ul className="list">{extras.map((x) => (
            <Row key={x.id} title={x.remarks || 'Extra income'} sub={niceDate(x.date)} amount={x.amount} tone="good" />
          ))}</ul> : <Empty>No extra income this month.</Empty>}
        </section>
      </div>
      {open && <Sheet title="Add income" onClose={() => setOpen(false)}><IncomeForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}
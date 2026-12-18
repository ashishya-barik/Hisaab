'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { loanInfo, upcomingLoan } from '@/lib/calc';
import { inr, niceDate } from '@/lib/format';
import { PageHead, Stat, Segmented, Sheet, Empty } from '@/components/ui';
import { LoanForm } from '@/components/forms';

export default function Loan() {
  const { state, remove } = useStore();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const all = state.loans.map((l) => ({ ...l, info: loanInfo(l, state.expenses) }));
  const active = all.filter((l) => l.info.active);
  const list = all.filter((l) => filter === 'all' || l.info.active === (filter === 'active'));

  return (
    <>
      <PageHead title="Loan" sub="Loans and instalments" action={<button className="btn small" onClick={() => setOpen(true)}>+ Add loan</button>} />
      <div className="stats">
        <Stat label="Monthly EMI (active loans)" value={active.reduce((s, l) => s + l.amount, 0)} tone="hero" note={`${active.length} active, ${all.length - active.length} inactive`} />
        <Stat label="Balance still to pay" value={active.reduce((s, l) => s + l.info.remaining, 0)} tone="bad" />
        <Stat label="Still due this month" value={upcomingLoan(state)} />
      </div>
      <p className="meta">To pay an instalment, add an expense with Payment type “Loan”. The loan balance goes down automatically.</p>
      <Segmented label="Loan status" value={filter} onChange={setFilter}
        options={[['all', `All (${all.length})`], ['active', `Active (${active.length})`], ['inactive', `Inactive (${all.length - active.length})`]]} />
      {!list.length && <Empty>No loans in this list.</Empty>}
      <div className="grid">
        {list.map((l) => (
          <section className="card" key={l.id}>
            <div className="emi-head">
              <div><h2>{l.type}</h2><p>{[l.name, l.remarks].filter(Boolean).join(' · ')}</p></div>
              <span className={l.info.active ? 'badge on' : 'badge'}>{l.info.status}</span>
            </div>
            <div className="total"><span>EMI on day {l.dueDay} of every month</span><strong>{inr(l.amount)}</strong></div>
            <div className="progress"><i style={{ width: `${Math.min(100, (l.info.paidAmount / l.total) * 100)}%` }} /></div>
            <p className="meta">{l.info.paid} of {l.info.count} instalments paid</p>
            <p className="meta">Total {inr(l.total)} · Paid {inr(l.info.paidAmount)} · Balance {inr(l.info.remaining)}</p>
            <p className="meta">{niceDate(l.start)} to {niceDate(l.end)}{l.info.next && l.info.remaining > 0 && ` · next due ${niceDate(l.info.next)}`}</p>
            <button type="button" className="chip-btn" onClick={() => remove('loans', l.id)}>Delete</button>
          </section>
        ))}
      </div>
      {open && <Sheet title="Add loan" onClose={() => setOpen(false)}><LoanForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}
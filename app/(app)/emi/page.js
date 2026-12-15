'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { emiInfo, upcomingEmi } from '@/lib/calc';
import { inr, niceDate } from '@/lib/format';
import { PageHead, Stat, Segmented, Sheet, Empty } from '@/components/ui';
import { EmiForm } from '@/components/forms';

export default function Emi() {
  const { state, remove } = useStore();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const all = state.emis.map((e) => ({ ...e, info: emiInfo(e) }));
  const active = all.filter((e) => e.info.active);
  const list = all.filter((e) => filter === 'all' || e.info.active === (filter === 'active'));

  return (
    <>
      <PageHead title="EMI" sub="Loans and instalments" action={<button className="btn small" onClick={() => setOpen(true)}>+ Add EMI</button>} />
      <div className="stats">
        <Stat label="Monthly EMI (active)" value={active.reduce((s, e) => s + e.amount, 0)} tone="hero" note={`${active.length} active, ${all.length - active.length} inactive`} />
        <Stat label="Still due this month" value={upcomingEmi(state)} tone="bad" />
      </div>
      <Segmented label="EMI status" value={filter} onChange={setFilter}
        options={[['all', `All (${all.length})`], ['active', `Active (${active.length})`], ['inactive', `Inactive (${all.length - active.length})`]]} />
      {!list.length && <Empty>No EMIs in this list.</Empty>}
      <div className="grid">
        {list.map((e) => (
          <section className="card" key={e.id}>
            <div className="emi-head">
              <div><h2>{e.type}</h2><p>{[e.name, e.remarks].filter(Boolean).join(' · ')}</p></div>
              <span className={e.info.active ? 'badge on' : 'badge'}>{e.info.status}</span>
            </div>
            <div className="total"><span>Every month on day {e.dueDay}</span><strong>{inr(e.amount)}</strong></div>
            <div className="progress"><i style={{ width: `${e.info.total ? (e.info.paid / e.info.total) * 100 : 0}%` }} /></div>
            {e.total > 0 && <p className="meta">Total amount {inr(e.total)}</p>}
            <p className="meta">{e.info.paid} of {e.info.total} paid · {inr(e.info.remaining)} left</p>
            <p className="meta">{niceDate(e.start)} to {niceDate(e.end)}{e.info.next && ` · next ${niceDate(e.info.next)}`}</p>
            <button type="button" className="chip-btn" onClick={() => remove('emis', e.id)}>Delete</button>
          </section>
        ))}
      </div>
      {open && <Sheet title="Add EMI" onClose={() => setOpen(false)}><EmiForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}

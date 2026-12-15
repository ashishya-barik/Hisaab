'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY, PAYMENT_TYPES } from '@/lib/data';
import { range, expensesIn } from '@/lib/calc';
import { inr, niceDate, expenseDetail } from '@/lib/format';
import { PageHead, PeriodFilter, Segmented, Sheet, Row, Empty } from '@/components/ui';
import { ExpenseForm } from '@/components/forms';

export default function Expenses() {
  const { state, remove } = useStore();
  const [mode, setMode] = useState('month');
  const [anchor, setAnchor] = useState(TODAY);
  const [type, setType] = useState('All');
  const [open, setOpen] = useState(false);
  const list = expensesIn(state, ...range(mode, anchor))
    .filter((x) => type === 'All' || x.type === type)
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = list.reduce((s, x) => s + x.amount, 0);
  const days = [...new Set(list.map((x) => x.date))];

  return (
    <>
      <PageHead title="Expenses" sub="Every payment you make" action={<button className="btn small" onClick={() => setOpen(true)}>+ Add expense</button>} />
      <PeriodFilter mode={mode} setMode={setMode} anchor={anchor} setAnchor={setAnchor} />
      <Segmented label="Payment type filter" value={type} onChange={setType} options={['All', ...PAYMENT_TYPES].map((p) => [p, p])} />
      <section className="card">
        <div className="total"><span>{list.length} entries</span><strong>{inr(total)}</strong></div>
        {!list.length && <Empty>No expenses here yet. Tap “Add expense” to record one.</Empty>}
        {days.map((d) => (
          <div key={d}>
            <h3>{d === TODAY ? 'Today' : niceDate(d)}</h3>
            <ul className="list">{list.filter((x) => x.date === d).map((x) => (
              <Row key={x.id} title={x.remarks || 'Expense'} sub={[x.type, expenseDetail(x)].filter(Boolean).join(' · ')} amount={x.amount} onDelete={() => remove('expenses', x.id)} />
            ))}</ul>
          </div>
        ))}
      </section>
      {open && <Sheet title="Add expense" onClose={() => setOpen(false)}><ExpenseForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}

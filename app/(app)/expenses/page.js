'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileUp } from 'lucide-react';
import { useStore } from '@/lib/store';
import { TODAY, PAYMENT_METHODS, EXPENSE_TYPES } from '@/lib/data';
import { range, expensesIn } from '@/lib/calc';
import { inr, niceDate, expenseDetail } from '@/lib/format';
import { PageHead, PeriodFilter, Segmented, Sheet, Row, Empty } from '@/components/ui';
import { ExpenseForm } from '@/components/forms';

export default function Expenses() {
  const { state } = useStore();
  const [mode, setMode] = useState('month');
  const [anchor, setAnchor] = useState(TODAY);
  const [category, setCategory] = useState('All');
  const [method, setMethod] = useState('All');
  const [open, setOpen] = useState(false);
  // After an import, show the month the imported payments belong to
  useEffect(() => {
    try {
      const a = sessionStorage.getItem('hisaab-expenses-anchor');
      if (a) { sessionStorage.removeItem('hisaab-expenses-anchor'); setMode('month'); setAnchor(a); }
    } catch (e) {}
  }, []);
  const list = expensesIn(state, ...range(mode, anchor))
    .filter((x) => (category === 'All' || x.category === category) && (method === 'All' || x.method === method))
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = list.reduce((s, x) => s + x.amount, 0);
  const days = [...new Set(list.map((x) => x.date))];

  return (
    <>
      <PageHead title="Expenses" sub="Every payment you make" action={<div className="head-actions"><Link className="icon-btn" href="/expenses/import" aria-label="Import UPI statement" data-tip="Import UPI statement"><FileUp size={20} strokeWidth={1.9} aria-hidden="true" /></Link><button className="btn small" onClick={() => setOpen(true)}>+ Add expense</button></div>} />
      <PeriodFilter mode={mode} setMode={setMode} anchor={anchor} setAnchor={setAnchor} />
      <label className="field"><span>Payment type</span>
        <select id="filter-type" value={category} onChange={(e) => setCategory(e.target.value)}>
          {['All', ...EXPENSE_TYPES].map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <Segmented label="Payment method filter" value={method} onChange={setMethod} options={['All', ...PAYMENT_METHODS].map((p) => [p, p])} />
      <section className="card">
        <div className="total"><span>{list.length} entries</span><strong>{inr(total)}</strong></div>
        {!list.length && <Empty>No expenses here yet. Tap “Add expense” to record one.</Empty>}
        {days.map((d) => (
          <div key={d}>
            <h3>{d === TODAY ? 'Today' : niceDate(d)}</h3>
            <ul className="list">{list.filter((x) => x.date === d).map((x) => (
              <Row key={x.id} title={x.remarks || x.category} sub={[x.category, x.method, expenseDetail(x)].filter(Boolean).join(' · ')} amount={x.amount} />
            ))}</ul>
          </div>
        ))}
      </section>
      {open && <Sheet title="Add expense" onClose={() => setOpen(false)}><ExpenseForm onDone={() => setOpen(false)} /></Sheet>}
    </>
  );
}
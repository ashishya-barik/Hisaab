'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { TODAY } from '@/lib/data';
import { niceDate } from '@/lib/format';
import { PageHead, Empty } from '@/components/ui';

export default function Admin() {
  const { customers, toggleCustomer } = useStore();
  const [q, setQ] = useState('');
  const active = customers.filter((c) => c.active).length;
  const list = customers.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase()));
  const counts = [['Customers', customers.length], ['Active', active], ['Inactive', customers.length - active],
    ['New this month', customers.filter((c) => c.joined.startsWith(TODAY.slice(0, 7))).length]];

  return (
    <>
      <PageHead title="Customers" sub="Super admin panel" />
      <div className="stats">{counts.map(([label, n], i) => (
        <div key={label} className={i ? 'stat' : 'stat hero'}><span>{label}</span><strong>{n}</strong></div>
      ))}</div>
      <section className="card">
        <label className="field"><span>Search customers</span><input id="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" /></label>
        {!list.length && <Empty>No customer matches that search.</Empty>}
        <ul className="list">{list.map((c) => (
          <li className="row" key={c.id}>
            <div className="row-main"><strong>{c.name}</strong><span>{c.email} · joined {niceDate(c.joined)}</span></div>
            <span className={c.active ? 'badge on' : 'badge'}>{c.active ? 'Active' : 'Inactive'}</span>
            <button type="button" className="chip-btn" onClick={() => toggleCustomer(c.id)}>{c.active ? 'Disable' : 'Enable'}</button>
          </li>
        ))}</ul>
      </section>
    </>
  );
}

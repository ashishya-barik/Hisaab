'use client';
import { useStore } from '@/lib/store';
import { TODAY } from '@/lib/data';
import { range, totals, upcomingLoan, monthRows } from '@/lib/calc';
import { inr, niceDate, MONTHS } from '@/lib/format';
import { PageHead } from '@/components/ui';

function BalanceCard({ title, sub, t }) {
  return (
    <section className="card balance">
      <div className="balance-top"><span>{title}</span><strong>{inr(t.balance)}</strong><small>{sub}</small></div>
      <dl>
        <div><dt>Income</dt><dd>{inr(t.income)}</dd></div>
        <div><dt>− Expenses</dt><dd>{inr(t.expenses)}</dd></div>
        <div><dt>− Loan paid</dt><dd>{inr(t.loan)}</dd></div>
        <div className="sum"><dt>Balance</dt><dd>{inr(t.balance)}</dd></div>
      </dl>
    </section>
  );
}

export default function Balance() {
  const { state } = useStore();
  const month = totals(state, range('month', TODAY)[0], TODAY);
  const year = totals(state, range('year', TODAY)[0], TODAY);
  const due = upcomingLoan(state);
  let running = 0;
  const rows = monthRows(state, +TODAY.slice(0, 4)).map((r) => ({ ...r, running: (running += r.balance) }));

  return (
    <>
      <PageHead title="Balance" sub={`Calculated till ${niceDate(TODAY)}`} />
      <div className="grid">
        <BalanceCard title={`${MONTHS[+TODAY.slice(5, 7) - 1]} balance`} sub="1st of this month till today" t={month} />
        <BalanceCard title={`${TODAY.slice(0, 4)} balance`} sub="1 January till today" t={year} />
        <section className="card wide">
          <h2>After upcoming loan payments</h2>
          <div className="total"><span>{inr(due)} loan payments still due this month</span><strong>{inr(month.balance - due)}</strong></div>
        </section>
        <section className="card wide">
          <h2>Month by month</h2>
          <div className="scroll"><table><thead><tr><th>Month</th><th>Balance</th><th>Total so far</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{inr(r.balance)}</td><td>{inr(r.running)}</td></tr>)}</tbody></table></div>
        </section>
      </div>
    </>
  );
}
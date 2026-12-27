import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { getAdminStats } from '@/lib/adminStats';
import { PageHead, Empty } from '@/components/ui';
import SignupChart from '@/components/SignupChart';

const ago = (iso) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const units = [[86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [n, name] of units) if (s >= n) { const v = Math.floor(s / n); return `${v} ${name}${v > 1 ? 's' : ''} ago`; }
  return '';
};

function Meter({ rows, total }) {
  if (!rows.length) return <Empty>No customers yet.</Empty>;
  return (
    <div className="shares">{rows.map((r) => (
      <div className="share-row" key={r.label}>
        <span>{r.label}</span>
        <div className="share" aria-hidden="true"><span style={{ width: `${Math.max(3, (r.count / Math.max(1, total)) * 100)}%` }} /></div>
        <strong>{r.count}</strong>
      </div>
    ))}</div>
  );
}

function People({ list, empty }) {
  if (!list.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="list">{list.map((u) => (
      <li className="row" key={u.id}>
        <div className="row-main"><strong>{u.name}</strong><span>{u.email}</span></div>
        <span className="meta">{u.at ? ago(u.at) : ''}</span>
      </li>
    ))}</ul>
  );
}

// Super admin dashboard (super admin only)
export default async function Page() {
  const session = await getSession();
  if (!session || session.user.role !== 'admin' || session.impersonator) redirect('/dashboard');
  const s = await getAdminStats();
  const change = s.prev30 ? Math.round(((s.new30 - s.prev30) / s.prev30) * 100) : null;
  const trend = change === null ? `${s.prev30} in the 30 days before` : `${change >= 0 ? '+' : ''}${change}% vs the 30 days before`;
  const sys = s.system;

  return (
    <>
      <PageHead title="Dashboard" sub="Super admin overview" action={<Link className="chip-btn" href="/users">Manage users</Link>} />

      <div className="stats admin-stats">
        <div className="stat hero"><span>Active users</span><strong>{s.active}</strong><small>Accounts that can sign in</small></div>
        <div className="stat"><span>New signups, 30 days</span><strong>{s.new30}</strong><small>{trend}</small></div>
        <div className="stat"><span>New signups, 7 days</span><strong>{s.new7}</strong></div>
        <div className="stat"><span>Signed in, 30 days</span><strong>{s.in30}</strong><small>{s.in7} in the last 7 days</small></div>
        <div className="stat"><span>Disabled accounts</span><strong>{s.disabled}</strong></div>
        <div className="stat"><span>Super admins</span><strong>{s.admins}</strong></div>
        <div className="stat"><span>Total customers</span><strong>{s.total}</strong></div>
      </div>

      <div className="grid">
        <section className="card wide">
          <h2>New signups, last 30 days</h2>
          <SignupChart days={s.days} />
        </section>

        <section className="card">
          <h2>Recent signups</h2>
          <People list={s.newest} empty="No customer has signed up yet." />
        </section>
        <section className="card">
          <h2>Recent sign-ins</h2>
          <People list={s.lastIn} empty="No sign-ins recorded yet. They are tracked from this version on." />
        </section>

        <section className="card">
          <h2>Needs attention</h2>
          <ul className="list">
            <li className="row"><div className="row-main"><strong>Disabled accounts</strong><span>Cannot sign in until enabled</span></div><span className={s.disabled ? 'badge bad' : 'badge'}>{s.disabled}</span></li>
            <li className="row"><div className="row-main"><strong>Never signed in</strong><span>No sign-in recorded yet</span></div><span className="badge">{s.never}</span></li>
            <li className="row"><div className="row-main"><strong>Not seen in 30 days</strong><span>Active accounts with no sign-in this month</span></div><span className="badge">{Math.max(0, s.active - s.in30)}</span></li>
          </ul>
          <Link className="chip-btn" href="/users">Open users</Link>
        </section>
        <section className="card">
          <h2>Customer preferences</h2>
          <h3>Currency</h3>
          <Meter rows={s.currencies} total={s.total} />
          <h3>Income type</h3>
          <Meter rows={s.incomeTypes} total={s.total} />
        </section>

        <section className="card wide">
          <h2>System</h2>
          <dl className="kv">
            <dt>App version</dt><dd>{sys.version}</dd>
            <dt>Environment</dt><dd>{sys.env}</dd>
            <dt>Next.js</dt><dd>{sys.next}</dd>
            <dt>Node.js</dt><dd>{sys.node}</dd>
            <dt>Database</dt><dd>{sys.dbName} <span className={sys.dbOk ? 'badge on' : 'badge bad'}>{sys.dbOk ? `Connected · ${sys.dbMs} ms` : 'Not responding'}</span></dd>
            <dt>Server time</dt><dd>{sys.time} ({sys.tz})</dd>
          </dl>
        </section>
      </div>
    </>
  );
}
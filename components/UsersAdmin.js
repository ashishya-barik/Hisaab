'use client';
import { useCallback, useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { api } from '@/lib/client';
import { niceDate } from '@/lib/format';
import { toast, confirmAction } from '@/lib/alert';
import { PageHead, Segmented, Sheet, Empty } from '@/components/ui';
import Loader from '@/components/Loader';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const makePassword = () => {
  const a = new Uint32Array(12);
  crypto.getRandomValues(a);
  return [...a].map((n) => CHARS[n % CHARS.length]).join('');
};

function UserForm({ user, onClose, onSaved }) {
  const editing = !!user;
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', mobile: user?.mobile || '', role: user?.role || 'customer', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (name) => ({ id: `u-${name}`, value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const body = { ...f };
      if (editing && !body.password) delete body.password;
      if (editing) await api(`/api/admin/users/${user.id}`, 'PATCH', body);
      else await api('/api/admin/users', 'POST', body);
      toast(editing ? 'User updated' : 'User created');
      onSaved();
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <Sheet title={editing ? 'Edit user' : 'Add user'} onClose={onClose}>
      <form onSubmit={save}>
        <label className="field"><span>Full name</span><input {...bind('name')} autoComplete="off" required /></label>
        <label className="field"><span>Email</span><input {...bind('email')} type="email" autoComplete="off" required /></label>
        <label className="field"><span>Mobile number (optional)</span><input {...bind('mobile')} type="tel" autoComplete="off" /></label>
        <label className="field"><span>Role</span>
          <select {...bind('role')}><option value="customer">Customer</option><option value="admin">Super admin</option></select>
        </label>
        <label className="field"><span>{editing ? 'New password (leave empty to keep the current one)' : 'Password'}</span>
          <div className="with-btn">
            <input {...bind('password')} type="text" autoComplete="off" minLength={8} required={!editing} placeholder="At least 8 characters" />
            <button type="button" className="chip-btn" onClick={() => setF({ ...f, password: makePassword() })}>Generate</button>
          </div>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{editing ? 'Save changes' : 'Create user'}</button>
      </form>
    </Sheet>
  );
}

export default function UsersAdmin() {
  const { user: me } = useStore();
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [form, setForm] = useState(null); // null, 'new' or a user

  const load = useCallback(() => api('/api/admin/users').then((r) => setUsers(r.users)).catch((e) => toast(e.message, 'error')), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (u) => {
    if (u.active && !(await confirmAction(`Disable ${u.name}?`, 'They will not be able to sign in until you enable them again.', 'Yes, disable'))) return;
    try { await api(`/api/admin/users/${u.id}`, 'PATCH', { active: !u.active }); toast(u.active ? 'User disabled' : 'User enabled'); load(); }
    catch (e) { toast(e.message, 'error'); }
  };
  const enter = async (u) => {
    if (!(await confirmAction(`Login to ${u.name}?`, 'You will see the app exactly as this customer does. Use “Back to super admin” at the top to return.', 'Yes, login'))) return;
    try { await api('/api/admin/impersonate', 'POST', { userId: u.id }); window.location.assign('/dashboard'); }
    catch (e) { toast(e.message, 'error'); }
  };

  if (!users) return <Loader label="Loading users" />;
  const count = (fn) => users.filter(fn).length;
  const list = users.filter((u) => (role === 'all' || u.role === role) && `${u.name} ${u.email} ${u.mobile}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHead title="Users" sub="Super admin panel" action={<button className="btn small" onClick={() => setForm('new')}>+ Add user</button>} />
      <div className="stats">
        <div className="stat hero"><span>Total users</span><strong>{users.length}</strong></div>
        <div className="stat"><span>Customers</span><strong>{count((u) => u.role === 'customer')}</strong></div>
        <div className="stat"><span>Super admins</span><strong>{count((u) => u.role === 'admin')}</strong></div>
        <div className="stat"><span>Disabled</span><strong>{count((u) => !u.active)}</strong></div>
      </div>
      <section className="card">
        <label className="field"><span>Search users</span><input id="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or mobile" /></label>
        <Segmented label="Role filter" value={role} onChange={setRole} options={[['all', 'All'], ['customer', 'Customers'], ['admin', 'Super admins']]} />
        {!list.length && <Empty>No user matches this search.</Empty>}
        <ul className="list">{list.map((u) => (
          <li className="row user-row" key={u.id}>
            <div className="row-main">
              <strong>{u.name}{u.id === me.id && ' (you)'}</strong>
              <span>{[u.email, u.mobile, u.createdAt && `joined ${niceDate(u.createdAt.slice(0, 10))}`].filter(Boolean).join(' · ')}</span>
            </div>
            <span className={u.role === 'admin' ? 'badge admin' : 'badge'}>{u.role === 'admin' ? 'Super admin' : 'Customer'}</span>
            <span className={u.active ? 'badge on' : 'badge'}>{u.active ? 'Active' : 'Disabled'}</span>
            <div className="row-actions">
              {u.role === 'customer' && u.active && <button type="button" className="chip-btn" onClick={() => enter(u)}>Login to the customer</button>}
              <button type="button" className="chip-btn" onClick={() => setForm(u)}>Edit</button>
              {u.id !== me.id && <button type="button" className="chip-btn" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>}
            </div>
          </li>
        ))}</ul>
      </section>
      {form && <UserForm user={form === 'new' ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
    </>
  );
}
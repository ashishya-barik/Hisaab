'use client';
// Client store. User, profile, currency and income type now come from MongoDB through the API.
// Expenses, income and loans are still sample data in memory (next step).
import { createContext, useContext, useState } from 'react';
import { initialState } from './data';
import { setActiveCurrency, money } from './format';
import { toast, confirmDelete } from './alert';
import { api } from './client';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const WHAT = { expenses: 'Expense', extras: 'Income', sources: 'Income', loans: 'Loan' };
const toProfile = (u) => ({ name: u.name, email: u.email, mobile: u.mobile, photo: u.photo });

export function StoreProvider({ user, impersonator, children }) {
  const [data, setData] = useState(initialState);
  const [profile, setProfile] = useState(toProfile(user));
  const [currency, setCurrency] = useState(user.currency);
  const [incomeMode, setIncomeMode] = useState(user.incomeMode); // 'salary' or 'daily'
  const role = user.role; // 'customer' or 'admin' (super admin)

  setActiveCurrency(currency); // every amount on screen reads this

  const add = (key, item) => {
    setData((s) => ({ ...s, [key]: [...s[key], { ...item, id: `${key}-${Date.now()}` }] }));
    toast(`${WHAT[key]} added`);
  };

  const remove = async (key, id) => {
    const item = data[key].find((x) => x.id === id);
    const name = item && (item.remarks || item.name || item.type);
    let text = item ? `${money(item.amount)}${name ? ` · ${name}` : ''} will be removed.` : '';
    if (item && key === 'expenses' && item.loanId) text += ' The loan balance will go back up.';
    if (item && key === 'loans') {
      const n = data.expenses.filter((x) => x.loanId === id).length;
      if (n) text += ` Its ${n} payment${n > 1 ? 's' : ''} will stay in your expenses.`;
    }
    if (!(await confirmDelete(text))) return;
    setData((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== id) }));
    toast(`${WHAT[key]} deleted`);
  };

  const update = (key, id, patch) => {
    setData((s) => ({ ...s, [key]: s[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
    toast(key === 'sources' ? (patch.end ? 'Recurring income stopped' : 'Recurring income resumed') : 'Saved');
  };

  // Saved to the database. Each returns true when it worked.
  const saveProfile = async (p) => {
    try {
      const r = await api('/api/profile', 'PATCH', { name: p.name, email: p.email, mobile: p.mobile, photo: p.photo });
      setProfile(toProfile(r.user));
      toast('Profile saved');
      return true;
    } catch (e) { toast(e.message, 'error'); return false; }
  };
  const chooseCurrency = async (code) => {
    try { await api('/api/preferences', 'PATCH', { currency: code }); setCurrency(code); toast(`Currency changed to ${code}`); }
    catch (e) { toast(e.message, 'error'); }
  };
  const chooseIncomeMode = async (mode) => {
    try {
      await api('/api/preferences', 'PATCH', { incomeMode: mode });
      setIncomeMode(mode);
      toast(mode === 'salary' ? 'Fixed salary is now active' : 'Daily wage is now active');
    } catch (e) { toast(e.message, 'error'); }
  };
  const signOut = async () => {
    try { await api('/api/auth/logout', 'POST'); } catch (e) {}
    window.location.assign('/login');
  };
  const exitImpersonation = async () => {
    try { const r = await api('/api/auth/exit-impersonation', 'POST'); window.location.assign(r.next); }
    catch (e) { toast(e.message, 'error'); }
  };

  // incomeMode travels inside `state` so the money maths in calc.js can read it
  const state = { ...data, incomeMode };

  return (
    <Ctx.Provider value={{ user, impersonator, role, state, add, remove, update, profile, saveProfile, currency, chooseCurrency, incomeMode, chooseIncomeMode, signOut, exitImpersonation }}>
      {children}
    </Ctx.Provider>
  );
}
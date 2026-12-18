'use client';
// In-memory store. Currency, profile, role and income type are also remembered in this browser.
// Later: swap these actions for calls to Next.js API routes backed by MongoDB.
import { createContext, useContext, useEffect, useState } from 'react';
import { initialState, sampleCustomers } from './data';
import { setActiveCurrency, money } from './format';
import { toast, confirmDelete, confirmAction } from './alert';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const WHAT = { expenses: 'Expense', extras: 'Income', sources: 'Income', loans: 'Loan' };
const DEFAULT_PROFILE = { name: 'Aarav Mehta', email: 'aarav@example.com', mobile: '98765 43210', photo: '' };
const load = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } };
const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };

export function StoreProvider({ children }) {
  const [data, setData] = useState(initialState);
  const [customers, setCustomers] = useState(sampleCustomers);
  const [currency, setCurrency] = useState('INR');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [role, setRoleState] = useState('customer');
  const [incomeMode, setIncomeMode] = useState('salary'); // 'salary' or 'daily'

  setActiveCurrency(currency); // every amount on screen reads this

  useEffect(() => {
    setCurrency(load('hisaab-currency', 'INR'));
    setProfile(load('hisaab-profile', DEFAULT_PROFILE));
    setRoleState(load('hisaab-role', 'customer'));
    setIncomeMode(load('hisaab-income-mode', 'salary'));
  }, []);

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

  const toggleCustomer = async (id) => {
    const c = customers.find((x) => x.id === id);
    if (c.active && !(await confirmAction(`Disable ${c.name}?`, 'They will not be able to sign in until you enable them again.', 'Yes, disable'))) return;
    setCustomers((list) => list.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
    toast(c.active ? 'Customer disabled' : 'Customer enabled');
  };

  const saveProfile = (p) => { setProfile(p); keep('hisaab-profile', p); toast('Profile saved'); };
  const chooseCurrency = (code) => { setCurrency(code); keep('hisaab-currency', code); toast(`Currency changed to ${code}`); };
  const chooseIncomeMode = (mode) => {
    setIncomeMode(mode); keep('hisaab-income-mode', mode);
    toast(mode === 'salary' ? 'Fixed salary is now active' : 'Daily wage is now active');
  };
  const setRole = (r) => { setRoleState(r); keep('hisaab-role', r); };

  // incomeMode travels inside `state` so the money maths in calc.js can read it
  const state = { ...data, incomeMode };

  return (
    <Ctx.Provider value={{ state, add, remove, update, customers, toggleCustomer, currency, chooseCurrency, incomeMode, chooseIncomeMode, profile, saveProfile, role, setRole }}>
      {children}
    </Ctx.Provider>
  );
}
'use client';
// In-memory store. Currency, profile and role are also remembered in this browser.
// Later: swap these actions for calls to Next.js API routes backed by MongoDB.
import { createContext, useContext, useEffect, useState } from 'react';
import { initialState, sampleCustomers } from './data';
import { setActiveCurrency, money } from './format';
import { toast, confirmDelete, confirmAction } from './alert';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const WHAT = { expenses: 'Expense', extras: 'Income', sources: 'Income', emis: 'EMI' };
const DEFAULT_PROFILE = { name: 'Aarav Mehta', email: 'aarav@example.com', mobile: '98765 43210', photo: '' };
const load = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } };
const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };

export function StoreProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [customers, setCustomers] = useState(sampleCustomers);
  const [currency, setCurrency] = useState('INR');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [role, setRoleState] = useState('customer');

  setActiveCurrency(currency); // every amount on screen reads this

  useEffect(() => {
    setCurrency(load('hisaab-currency', 'INR'));
    setProfile(load('hisaab-profile', DEFAULT_PROFILE));
    setRoleState(load('hisaab-role', 'customer'));
  }, []);

  const add = (key, item) => {
    setState((s) => ({ ...s, [key]: [...s[key], { ...item, id: `${key}-${Date.now()}` }] }));
    toast(`${WHAT[key]} added`);
  };

  const remove = async (key, id) => {
    const item = state[key].find((x) => x.id === id);
    const name = item && (item.remarks || item.name || item.type);
    const text = item ? `${money(item.amount)}${name ? ` · ${name}` : ''} will be removed.` : '';
    if (!(await confirmDelete(text))) return;
    setState((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== id) }));
    toast(`${WHAT[key]} deleted`);
  };

  const update = (key, id, patch) => {
    setState((s) => ({ ...s, [key]: s[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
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
  const setRole = (r) => { setRoleState(r); keep('hisaab-role', r); };

  return (
    <Ctx.Provider value={{ state, add, remove, update, customers, toggleCustomer, currency, chooseCurrency, profile, saveProfile, role, setRole }}>
      {children}
    </Ctx.Provider>
  );
}

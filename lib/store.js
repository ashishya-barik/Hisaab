'use client';
// In-memory store: entries survive page changes and reset on refresh.
// Later: swap these actions for calls to Next.js API routes backed by MongoDB.
import { createContext, useContext, useState } from 'react';
import { initialState, sampleCustomers } from './data';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [customers, setCustomers] = useState(sampleCustomers);

  const add = (key, item) => setState((s) => ({ ...s, [key]: [...s[key], { ...item, id: `${key}-${Date.now()}` }] }));
  const remove = (key, id) => setState((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== id) }));
  const update = (key, id, patch) => setState((s) => ({ ...s, [key]: s[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const toggleCustomer = (id) => setCustomers((list) => list.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));

  return <Ctx.Provider value={{ state, add, remove, update, customers, toggleCustomer }}>{children}</Ctx.Provider>;
}

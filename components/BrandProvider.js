'use client';
// Tells every page which website images the super admin has changed (null = default)
import { createContext, useContext } from 'react';

const Ctx = createContext({ logo: null, favicon: null, share: null });
export const useBrand = () => useContext(Ctx);
export default function BrandProvider({ brand, children }) {
  return <Ctx.Provider value={brand}>{children}</Ctx.Provider>;
}
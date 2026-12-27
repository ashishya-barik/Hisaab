'use client';
// Hisaab logo: a receipt with a gold line. The super admin can replace the mark in Settings.
import { useBrand } from './BrandProvider';

export const APP_NAME = 'Hisaab';
export const TAGLINE = 'Expenses Management System';

// The built-in mark (plain SVG, solid fills)
export function DefaultMark({ size = 38 }) {
  return (
    <svg className="logo-svg" width={size} height={size} viewBox="0 0 52 52" aria-hidden="true" focusable="false">
      <rect width="52" height="52" rx="15" fill="#2b2b2b" />
      <rect x=".5" y=".5" width="51" height="51" rx="14.5" fill="none" stroke="#ffffff" strokeOpacity=".16" />
      <path d="M14 9h24v34l-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#ffffff" />
      <path d="M19 18h14M19 24h14" stroke="#2b2b2b" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 31h8" stroke="#d4ae4a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function LogoMark({ size = 38 }) {
  const { logo } = useBrand();
  if (logo) return <img className="logo-svg logo-img" src={`/brand/logo?v=${logo}`} width={size} height={size} alt="" />;
  return <DefaultMark size={size} />;
}

// light: shown on a dark surface (sidebar, phone header, login). tagline: show "Expenses Management System".
export default function Logo({ light, tagline = false }) {
  return (
    <span className={light ? 'logo logo-light' : 'logo'}>
      <LogoMark />
      <span className="logo-text">
        <span className="logo-name">{APP_NAME}</span>
        {tagline && <span className="logo-tag">{TAGLINE}</span>}
      </span>
    </span>
  );
}
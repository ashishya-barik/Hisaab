import { LogoMark } from './Logo';

export default function Loader({ label = 'Loading', full = false }) {
  return (
    <div className={full ? 'loader full' : 'loader'} role="status" aria-live="polite">
      <span className="ring" aria-hidden="true"><LogoMark size={26} /></span>
      <span>{label}</span>
    </div>
  );
}
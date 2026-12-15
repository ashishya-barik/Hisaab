// Dummy logo and name. Replace this one file when the real logo is ready.
export const APP_NAME = 'PaisaTrack';
export default function Logo({ light }) {
  return (
    <span className={light ? 'logo logo-light' : 'logo'}>
      <span className="logo-mark" aria-hidden="true">₹</span>
      {APP_NAME}
    </span>
  );
}

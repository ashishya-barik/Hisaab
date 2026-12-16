// Dummy logo mark and the app name. Replace this one file when the real logo is ready.
export const APP_NAME = 'Hisaab';
export default function Logo({ light }) {
  return (
    <span className={light ? 'logo logo-light' : 'logo'}>
      <span className="logo-mark" aria-hidden="true">H</span>
      {APP_NAME}
    </span>
  );
}

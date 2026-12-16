export default function Loader({ label = 'Loading', full = false }) {
  return (
    <div className={full ? 'loader full' : 'loader'} role="status" aria-live="polite">
      <span className="ring" aria-hidden="true"><b>H</b></span>
      <span>{label}</span>
    </div>
  );
}

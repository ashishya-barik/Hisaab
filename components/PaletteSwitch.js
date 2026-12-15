'use client';
// Temporary colour picker to help finalise the theme. Remove once decided.
import { useStore } from '@/lib/store';

export default function PaletteSwitch() {
  const { palette, choosePalette } = useStore();
  return (
    <div className="swatches" role="group" aria-label="Colour theme">
      <span>Theme</span>
      {[['ocean', 'Ocean'], ['plum', 'Plum'], ['forest', 'Forest']].map(([key, name]) => (
        <button key={key} type="button" className={`sw sw-${key}`} aria-pressed={palette === key} onClick={() => choosePalette(key)}>{name}</button>
      ))}
    </div>
  );
}

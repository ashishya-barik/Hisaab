import { pad } from './format';

export const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// One date per month on `day` (clamped to short months), between start and end
export function monthlyDates(start, end, day) {
  const out = [];
  let y = +start.slice(0, 4), m = +start.slice(5, 7);
  for (;;) {
    const d = `${y}-${pad(m)}-${pad(Math.min(day, lastDay(y, m)))}`;
    if (d > end) return out;
    if (d >= start) out.push(d);
    if (++m > 12) { m = 1; y++; }
  }
}
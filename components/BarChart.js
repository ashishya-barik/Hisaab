'use client';
import { useState } from 'react';
import { inr } from '@/lib/format';

// data: [{ label, name, income, spent }]
export default function BarChart({ data }) {
  const [pick, setPick] = useState(null);
  const top = Math.max(1, ...data.flatMap((d) => [d.income, d.spent]));
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / (step / 2)) * (step / 2);
  const short = (n) => (n >= 100000 ? `${+(n / 100000).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : n);
  const dense = data.length > 12;
  const active = pick != null ? data[pick] : null;
  return (
    <div className="chart">
      <div className="legend">
        <span><i className="in" />Income</span><span><i className="out" />Spent (incl. EMI)</span>
      </div>
      <p className="readout" aria-live="polite">
        {active ? `${active.name}: income ${inr(active.income)}, spent ${inr(active.spent)}` : 'Tap a bar to see the figures'}
      </p>
      <div className="plot">
        <div className="yaxis"><span>{short(max)}</span><span>{short(max / 2)}</span><span>0</span></div>
        <div className="bars">
          {data.map((d, i) => (
            <button type="button" key={i} className={pick === i ? 'col on' : 'col'} aria-label={`${d.name}: income ${inr(d.income)}, spent ${inr(d.spent)}`}
              onClick={() => setPick(i)} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)}>
              <span className="pair">
                <i className="in" style={{ height: `${(d.income / max) * 100}%` }} />
                <i className="out" style={{ height: `${(d.spent / max) * 100}%` }} />
              </span>
              <em>{!dense || i % 5 === 0 ? d.label : ''}</em>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

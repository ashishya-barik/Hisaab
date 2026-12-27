// Small bar chart: one bar per day. Hover (or long-press) a bar to see the date and the count.
export default function SignupChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((s, d) => s + d.count, 0);
  return (
    <div className="spark">
      <div className="spark-bars" role="img" aria-label={`${total} new signups in the last 30 days. Busiest day had ${Math.max(...days.map((d) => d.count))}.`}>
        {days.map((d) => (
          <span key={d.key} className={d.count ? 'spark-bar' : 'spark-bar zero'} style={{ height: `${d.count ? Math.max(8, (d.count / max) * 100) : 3}%` }}
            title={`${d.label}: ${d.count} ${d.count === 1 ? 'signup' : 'signups'}`} />
        ))}
      </div>
      <div className="spark-axis"><span>{days[0].label}</span><span>Peak {Math.max(...days.map((d) => d.count))} a day</span><span>{days[days.length - 1].label}</span></div>
    </div>
  );
}
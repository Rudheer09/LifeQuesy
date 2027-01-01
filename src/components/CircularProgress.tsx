export function CircularProgress({
  value,
  size = 112,
  strokeWidth = 9,
  color = '#22d3ee',
  trackColor = 'rgba(30, 41, 59, 0.85)',
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        <span className="font-display font-black text-white leading-none" style={{ fontSize: Math.max(13, Math.round(size * 0.21)) }}>
          {clamped}%
        </span>
        {label && (
          <span className="font-gaming uppercase tracking-wider text-slate-400 mt-0.5 leading-tight" style={{ fontSize: Math.max(9, Math.round(size * 0.088)) }}>
            {label}
          </span>
        )}
        {sublabel && (
          <span className="font-gaming text-cyan-300 leading-tight" style={{ fontSize: Math.max(9, Math.round(size * 0.08)) }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

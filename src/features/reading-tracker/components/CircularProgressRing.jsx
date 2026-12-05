import React from 'react';

export default function CircularProgressRing({
  pct = 0,
  size = 136,
  stroke = 9,
  color = '#ec4899',
  trackColor = 'rgba(148, 163, 184, 0.16)',
  glow = true,
  children,
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const validPct = Math.min(100, Math.max(0, Number.isNaN(Number(pct)) ? 0 : Number(pct)));
  const offset = circ - (validPct / 100) * circ;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="absolute top-0 left-0 -rotate-90"
        style={{
          filter: glow && validPct > 0 ? `drop-shadow(0 0 8px ${color}55)` : 'none',
        }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.75s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <div
        className="rounded-full flex flex-col items-center justify-center relative z-10"
        style={{
          width: size - stroke * 2 - 8,
          height: size - stroke * 2 - 8,
        }}
      >
        {children}
      </div>
    </div>
  );
}

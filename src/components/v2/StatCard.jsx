import React from 'react';
import { renderV2Icon } from './iconUtils';

const TONE_CLASSES = {
  indigo: {
    card: 'border-indigo-500/25 from-indigo-500/12 via-blue-500/5',
    icon: 'from-indigo-500 to-blue-600',
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
  },
  sky: {
    card: 'border-sky-500/25 from-sky-500/12 via-blue-500/5',
    icon: 'from-sky-400 to-blue-600',
    badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
  },
  emerald: {
    card: 'border-emerald-500/25 from-emerald-500/12 via-teal-500/5',
    icon: 'from-emerald-400 to-teal-600',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
  },
  rose: {
    card: 'border-rose-500/25 from-rose-500/12 via-pink-500/5',
    icon: 'from-rose-500 to-pink-600',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
  },
  amber: {
    card: 'border-amber-500/25 from-amber-500/12 via-orange-500/5',
    icon: 'from-amber-400 to-orange-500',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
  },
  violet: {
    card: 'border-violet-500/25 from-violet-500/12 via-purple-500/5',
    icon: 'from-violet-500 to-purple-600',
    badge: 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
  },
  fuchsia: {
    card: 'border-fuchsia-500/25 from-fuchsia-500/12 via-pink-500/5',
    icon: 'from-fuchsia-500 to-pink-600',
    badge: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300'
  }
};

/**
 * Shared v2 tonal KPI card.
 */
export default function StatCard({
  label,
  value,
  subtext,
  badge,
  icon,
  tone = 'indigo',
  progressPct = null,
  onClick = null,
}) {
  const styles = TONE_CLASSES[tone] || TONE_CLASSES.indigo;

  return (
    <div
      onClick={onClick || undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`rounded-3xl border bg-gradient-to-br to-[var(--color-surface)] p-4 shadow-xs backdrop-blur-md ${styles.card} ${
        onClick ? 'cursor-pointer transition-transform hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        {icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${styles.icon}`}
          >
            {renderV2Icon(icon, 18)}
          </span>
        )}
        {badge && (
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${styles.badge}`}>
            {badge}
          </span>
        )}
      </div>

      <p className="mt-3 text-xs font-bold text-[var(--color-text-muted)]">{label}</p>
      <p className="mt-0.5 text-2xl font-black text-[var(--color-text)]">{value}</p>
      {subtext && (
        <p className="mt-0.5 truncate text-[11px] font-semibold text-[var(--color-text-muted)]">{subtext}</p>
      )}
      {progressPct !== null && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${styles.icon} transition-all duration-500`}
            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
          />
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { Check, Trash2 } from 'lucide-react';

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors';

export const labelCls =
  'block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';

export function CoachingCard({ emoji, title, subtitle, actions = null, children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-sm mb-4 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          {emoji && (
            <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-base shrink-0">
              {emoji}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function CoachingTip({ children }) {
  return (
    <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 mb-4 flex items-start gap-2">
      <span className="shrink-0">💡</span>
      <span>{children}</span>
    </div>
  );
}

export function CoachingCheckItem({ label, checked, onChange, onDelete }) {
  return (
    <div
      onClick={onChange}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange?.();
        }
      }}
      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all mb-1.5 ${
        checked
          ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60'
          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
            checked
              ? 'bg-emerald-500 text-white'
              : 'bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600'
          }`}
        >
          {checked && <Check size={12} strokeWidth={3} />}
        </span>
        <span
          className={`text-xs sm:text-sm font-bold truncate ${
            checked
              ? 'text-emerald-700 dark:text-emerald-300 line-through'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          {label}
        </span>
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Hedefi sil"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

export function CoachingProgress({ value, max, barColor = 'bg-indigo-500', label }) {
  const pct = Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0);
  return (
    <div className="mt-2">
      {label && (
        <div className="flex justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400 mb-1">
          <span>{label}</span>
          <span className="text-slate-800 dark:text-slate-200">{pct}%</span>
        </div>
      )}
      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

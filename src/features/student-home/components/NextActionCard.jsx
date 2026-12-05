import React from 'react';
import { Play, Sparkles, Clock, AlertCircle, Rocket } from 'lucide-react';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Premium, colorful focal card highlighting the #1 next action for the student.
 */
export default function NextActionCard({ nextAction, onStart }) {
  if (!nextAction) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 p-5 text-white shadow-lg shadow-emerald-500/20 sm:p-6">
        <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl backdrop-blur-sm">
            🎉
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-100">
              Harika İş Çıkardın!
            </p>
            <h2 className="mt-0.5 text-lg font-black sm:text-xl">
              Bugün için bekleyen zorunlu görevin kalmadı.
            </h2>
            <p className="mt-0.5 text-xs text-emerald-50/90">
              İstersen kitaplarından ekstra test çözebilir veya yanlış defterini gözden geçirebilirsin.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const theme = getSubjectTheme(nextAction.subtitle);
  const isUrgent = nextAction.badge.toLowerCase().includes('geciken') || nextAction.source === 'catchup';

  const heroGradient = isUrgent
    ? 'linear-gradient(135deg, #e11d48 0%, #f97316 55%, #f59e0b 100%)'
    : theme.gradient || 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #ec4899 100%)';

  return (
    <section
      className="relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sm:p-6"
      style={{
        background: heroGradient,
        boxShadow: '0 14px 36px -10px rgba(99, 102, 241, 0.42)'
      }}
    >
      {/* Decorative soft light orbs */}
      <div className="pointer-events-none absolute -top-14 -right-10 h-48 w-48 rounded-full bg-white/18 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-black/15 blur-2xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-sm">
              {isUrgent ? <AlertCircle size={13} /> : <Rocket size={13} />}
              <span>{nextAction.badge}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-black/18 px-2.5 py-1 text-[11px] font-bold text-white/95 backdrop-blur-sm">
              <Sparkles size={11} />
              <span>{nextAction.subtitle}</span>
            </span>

            {nextAction.meta && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white/90">
                <Clock size={12} />
                {nextAction.meta}
              </span>
            )}
          </div>

          <h2 className="mt-2 truncate text-xl font-black tracking-tight text-white drop-shadow-xs sm:text-2xl">
            {nextAction.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-slate-50 active:scale-[0.98]"
        >
          <Play size={16} fill="currentColor" className="text-indigo-600" />
          <span>{nextAction.ctaLabel}</span>
        </button>
      </div>
    </section>
  );
}

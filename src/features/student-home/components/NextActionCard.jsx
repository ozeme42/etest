import React from 'react';
import { Play, Sparkles, Clock, AlertCircle, Rocket, Headphones, BookOpen, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Dynamic Spotlight Card highlighting the #1 next action for the student,
 * with a direct Study Room launcher and celebratory empty-state actions.
 */
export default function NextActionCard({ nextAction, onStart, onOpenBooksTab }) {
  const navigate = useNavigate();

  if (!nextAction) {
    return (
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 p-5 text-white shadow-lg shadow-emerald-500/20 sm:p-6">
        <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/4 h-36 w-36 rounded-full bg-black/10 blur-2xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl shadow-inner backdrop-blur-sm">
              🎉
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100">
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

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBooksTab || (() => navigate('/student/books'))}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-black text-slate-900 shadow-md transition hover:-translate-y-0.5"
            >
              <BookOpen size={14} className="text-emerald-600" />
              <span>Ekstra Test Çöz</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/wrong-answers')}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white/18 px-3.5 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/28"
            >
              <AlertTriangle size={14} />
              <span>Yanlış Defteri</span>
            </button>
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
      className="relative overflow-hidden rounded-[26px] p-5 text-white shadow-xl sm:p-6"
      style={{
        background: heroGradient,
        boxShadow: isUrgent
          ? '0 16px 38px -12px rgba(225, 29, 72, 0.45)'
          : '0 16px 38px -12px rgba(79, 70, 229, 0.42)'
      }}
    >
      {/* Decorative soft light orbs */}
      <div className="pointer-events-none absolute -top-16 -right-10 h-52 w-52 rounded-full bg-white/18 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-black/15 blur-2xl" />

      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/22 px-3 py-1 text-[11px] font-extrabold text-white shadow-xs backdrop-blur-sm">
              {isUrgent ? <AlertCircle size={13} /> : <Rocket size={13} />}
              <span>{nextAction.badge}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-black/18 px-2.5 py-1 text-[11px] font-bold text-white/95 backdrop-blur-sm">
              <Sparkles size={11} />
              <span>{nextAction.subtitle}</span>
            </span>

            {nextAction.meta && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <Clock size={11} />
                {nextAction.meta}
              </span>
            )}
          </div>

          <h2 className="mt-2.5 truncate text-xl font-black tracking-tight text-white drop-shadow-xs sm:text-2xl">
            {nextAction.title}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-white/85">
            Sıradaki en öncelikli adımın — tek dokunuşla başlayıp günlük serini güçlendir.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/study-room')}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/18 px-4 py-3 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/28 active:scale-[0.98]"
            title="Çalışma Odası sayacıyla odaklan"
          >
            <Headphones size={15} />
            <span>Odak Odası</span>
          </button>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-slate-50 active:scale-[0.98]"
          >
            <Play size={16} fill="currentColor" className={isUrgent ? 'text-rose-600' : 'text-indigo-600'} />
            <span>{nextAction.ctaLabel}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
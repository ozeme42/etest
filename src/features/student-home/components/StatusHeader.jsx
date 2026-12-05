import React from 'react';
import { Flame, CheckCircle2, ArrowLeftRight } from 'lucide-react';

/**
 * Compact, colorful status header with greeting, grade pill, and lively telemetry badges.
 */
export default function StatusHeader({
  studentName,
  greeting,
  todayLabel,
  gradeLabel,
  status,
  onOpenGamification,
  onSwitchToClassic
}) {
  const firstName = String(studentName || 'Öğrenci').trim().split(' ')[0];
  const progressText =
    status.totalToday > 0
      ? `Bugün ${status.completedToday}/${status.totalToday} görev`
      : `Bugün ${status.todaySolvedQuestions} soru`;

  return (
    <header className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)]">
          <span className="capitalize">{todayLabel}</span>
          {gradeLabel && (
            <span className="rounded-full bg-gradient-to-r from-indigo-500/15 to-violet-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
              🎓 {gradeLabel}
            </span>
          )}
          <button
            type="button"
            onClick={onSwitchToClassic}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)] backdrop-blur-sm transition hover:border-indigo-400 hover:text-indigo-500"
            title="Eski klasik öğrenci sayfasına geç"
          >
            <ArrowLeftRight size={11} />
            <span>Klasik Görünüm</span>
          </button>
        </div>

        <h1 className="mt-1.5 flex items-center gap-2 truncate text-2xl font-black tracking-tight text-[var(--color-text)] sm:text-[1.7rem]">
          <span>{greeting},</span>
          <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
            {firstName}
          </span>
          <span aria-hidden="true" className="text-xl sm:text-2xl">👋</span>
        </h1>
      </div>

      {/* Vibrant, playful telemetry pills */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenGamification}
          className="inline-flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/12 to-orange-500/10 px-3.5 py-2 text-xs font-extrabold text-amber-700 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-amber-400/50 dark:text-amber-300"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xs">
            <Flame size={14} />
          </span>
          <span>{status.streakDays} gün seri</span>
        </button>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 to-teal-500/10 px-3.5 py-2 text-xs font-extrabold text-emerald-700 shadow-xs backdrop-blur-sm dark:text-emerald-300">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-xs">
            <CheckCircle2 size={14} />
          </span>
          <span>{progressText}</span>
        </div>

        <button
          type="button"
          onClick={onOpenGamification}
          className="group relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/15 via-violet-500/12 to-fuchsia-500/12 px-3.5 py-2 text-left shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-indigo-400/60"
        >
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text)]">
            <span className="text-base leading-none">{status.levelIcon || '🎖️'}</span>
            <span>Sv. {status.level}</span>
            <span className="text-indigo-600 dark:text-indigo-300">
              · {status.totalXp.toLocaleString('tr-TR')} XP
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-indigo-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-500"
              style={{ width: `${Math.max(8, status.levelProgress || 0)}%` }}
            />
          </div>
        </button>
      </div>
    </header>
  );
}

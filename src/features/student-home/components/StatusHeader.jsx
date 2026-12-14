import React from 'react';
import { Flame, CheckCircle2, ArrowLeftRight, Headphones, Zap, GraduationCap, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Command-center hero header for StudentHomePage.
 * Combines student identity, contextual daily summary, quick focus launcher,
 * and a 4-card telemetry strip (Seri, Bugün, Haftalık Tempo, Seviye & XP).
 */
export default function StatusHeader({
  studentName,
  greeting,
  todayLabel,
  gradeLabel,
  status = {},
  onOpenGamification,
  onOpenAnalytics,
  onSwitchToClassic
}) {
  const navigate = useNavigate();
  const cleanName = String(studentName || 'Öğrenci').trim();
  const firstName = cleanName.split(' ')[0] || 'Öğrenci';
  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'Ö';

  const totalToday = Number(status.totalToday || 0);
  const completedToday = Number(status.completedToday || 0);
  const remainingToday = Math.max(0, totalToday - completedToday);
  const todayQuestions = Number(status.todaySolvedQuestions || 0);
  const weeklyQuestions = Number(status.weeklySolvedQuestions || 0);
  const totalQuestions = Number(status.totalQuestionsSolved || 0);
  const pendingHwCount = Number(status.pendingHomeworksCount || 0);

  const hasTasksToday = totalToday > 0;
  const todayMainValue = hasTasksToday ? `${completedToday}/${totalToday} Görev` : `${todayQuestions} Soru`;
  const todaySubLabel = hasTasksToday
    ? `+${todayQuestions} soru bugün`
    : 'BUGÜN ÇÖZÜLEN';

  let statusSubtitle = 'Hedeflerine adım adım yaklaşmaya hazırsın.';
  if (hasTasksToday && remainingToday === 0 && pendingHwCount === 0) {
    statusSubtitle = 'Bugünkü planını eksiksiz tamamladın, harikasın!';
  } else if (remainingToday > 0 && pendingHwCount > 0) {
    statusSubtitle = `Bugün ${remainingToday} görevin ve ${pendingHwCount} açık ödevin var.`;
  } else if (remainingToday > 0) {
    statusSubtitle = `Bugün tamamlanacak ${remainingToday} görevin seni bekliyor.`;
  } else if (pendingHwCount > 0) {
    statusSubtitle = `Tamamlanmayı bekleyen ${pendingHwCount} ödevin var.`;
  }

  return (
    <header className="relative overflow-hidden rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      {/* Subtle decorative top mesh highlight */}
      <div
        className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/14 via-violet-500/10 to-fuchsia-500/12 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-gradient-to-tr from-sky-500/10 via-cyan-500/8 to-transparent blur-3xl"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Identity & Daily Context */}
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <button
            type="button"
            onClick={onOpenGamification}
            title="Başarı ve Seviye Detayları"
            className="group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-base font-black text-white shadow-lg shadow-indigo-500/25 transition duration-200 hover:scale-105 sm:h-14 sm:w-14 sm:text-lg"
          >
            <span>{initials}</span>
            <span className="absolute -right-1.5 -bottom-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-amber-400 px-1 text-[10px] font-black text-slate-950 shadow-xs">
              {status.level || 1}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
              <span className="capitalize">{todayLabel}</span>

              {gradeLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-300">
                  <GraduationCap size={11} />
                  {gradeLabel}
                </span>
              )}

              <button
                type="button"
                onClick={() => navigate('/study-room')}
                className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/12 px-2.5 py-0.5 text-[11px] font-extrabold text-fuchsia-600 ring-1 ring-fuchsia-500/20 transition hover:bg-fuchsia-500 hover:text-white dark:text-fuchsia-300"
              >
                <Headphones size={11} />
                <span>Çalışma Odası</span>
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)]/80 px-2 py-0.5 text-[11px] font-bold text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-500"
                title="Hızlı Arama ve Kısayollar (Ctrl+K)"
              >
                <Search size={10} />
                <span>Ara</span>
                <kbd className="hidden rounded bg-[var(--color-surface)] px-1 text-[9px] font-black sm:inline">⌘K</kbd>
              </button>

              <button
                type="button"
                onClick={onSwitchToClassic}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)]/80 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-500"
                title="Eski klasik öğrenci sayfasına geç"
              >
                <ArrowLeftRight size={10} />
                <span>Klasik</span>
              </button>
            </div>

            <h1 className="mt-1 flex items-center gap-1.5 truncate text-xl font-black tracking-tight text-[var(--color-text)] sm:text-[1.65rem]">
              <span>{greeting},</span>
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
                {firstName}
              </span>
              <span aria-hidden="true" className="text-lg sm:text-2xl">👋</span>
            </h1>

            <p className="mt-0.5 text-xs font-semibold text-[var(--color-text-muted)] sm:text-[13px]">
              {statusSubtitle}
            </p>
          </div>
        </div>

        {/* Right: 4-Metric Bento Telemetry Dock */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-[570px] xl:shrink-0">
          {/* 1. Seri */}
          <button
            type="button"
            onClick={onOpenGamification}
            className="group flex min-w-0 items-center gap-2 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/12 via-orange-500/6 to-[var(--color-bg)] px-2.5 py-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/60"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/25">
              <Flame size={15} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-xs font-black tabular-nums text-amber-700 dark:text-amber-300 sm:text-[13px]">
                {status.streakDays || 0} Gün
              </div>
              <div className="mt-0.5 truncate text-[10px] font-extrabold text-amber-600/80 dark:text-amber-200/70">
                {status.streakMultiplier > 1 ? `${status.streakMultiplier}x XP` : 'SERİ'}
              </div>
            </div>
          </button>

          {/* 2. Bugün */}
          <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 via-teal-500/6 to-[var(--color-bg)] px-2.5 py-2.5 text-left">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm shadow-emerald-500/25">
              <CheckCircle2 size={15} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-xs font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-[13px]">
                {todayMainValue}
              </div>
              <div className="mt-0.5 truncate text-[10px] font-extrabold text-emerald-600/80 dark:text-emerald-200/70">
                {todaySubLabel}
              </div>
            </div>
          </div>

          {/* 3. Haftalık Tempo */}
          <button
            type="button"
            onClick={onOpenAnalytics}
            title="Haftalık soru analizi ve grafikleri aç"
            className="flex min-w-0 items-center gap-2 rounded-2xl border border-sky-500/25 bg-gradient-to-br from-sky-500/12 via-blue-500/6 to-[var(--color-bg)] px-2.5 py-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/60"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sm shadow-sky-500/25">
              <Zap size={15} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-xs font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-[13px]">
                {weeklyQuestions.toLocaleString('tr-TR')} Soru
              </div>
              <div className="mt-0.5 truncate text-[10px] font-extrabold text-sky-600/80 dark:text-sky-200/70">
                TOP. {totalQuestions.toLocaleString('tr-TR')}
              </div>
            </div>
          </button>

          {/* 4. Seviye & XP */}
          <button
            type="button"
            onClick={onOpenGamification}
            className="group flex min-w-0 flex-col justify-center rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/14 via-violet-500/8 to-fuchsia-500/10 px-2.5 py-2 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/70"
          >
            <div className="flex min-w-0 items-center gap-1.5 leading-tight">
              <span className="shrink-0 text-sm leading-none">{status.levelIcon || '🎖️'}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1 truncate text-xs font-black tabular-nums text-[var(--color-text)] sm:text-[13px]">
                  <span className="truncate">Sv.{status.level || 1}</span>
                  <span className="shrink-0 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300">
                    {(status.totalXp || 0).toLocaleString('tr-TR')} XP
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-500/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-500"
                    style={{ width: `${Math.max(10, status.levelProgress || 0)}%` }}
                  />
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
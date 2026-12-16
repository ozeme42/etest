import React from 'react';
import { ChevronRight, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * 7 günlük renkli haftalık ilerleme göstergesi.
 */
export default function WeeklyMiniProgress({ weeklyBars = [], weeklySolvedQuestions = 0 }) {
  const navigate = useNavigate();

  const totalTasks = weeklyBars.reduce((acc, d) => acc + (d.totalCount || 0), 0);
  const completedTasks = weeklyBars.reduce((acc, d) => acc + (d.completedCount || 0), 0);
  const weeklyPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <section aria-label="Haftalık ilerleme" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Haftalık ilerleme</h3>
              {totalTasks > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-700 dark:text-emerald-300">
                  %{weeklyPct}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {completedTasks}/{totalTasks} görev · {weeklySolvedQuestions.toLocaleString('tr-TR')} soru
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/my-program')}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-0.5 rounded-xl bg-emerald-500/[0.08] px-2.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300 sm:min-h-[34px] sm:text-xs"
        >
          <span>Program</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/15"
        role="progressbar"
        aria-valuenow={weeklyPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Haftalık görev ilerlemesi"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-[width] duration-300"
          style={{ width: `${weeklyPct}%` }}
        />
      </div>

      <div className="grid grid-cols-7 items-end gap-1.5 pt-1">
        {weeklyBars.map((day) => {
          const barHeight = day.totalCount > 0 ? Math.max(18, day.pct) : 10;
          const isComplete = day.totalCount > 0 && day.pct >= 100;

          let barColor = 'bg-[var(--color-border)]';
          if (isComplete) {
            barColor = 'bg-emerald-500';
          } else if (day.isToday) {
            barColor = 'bg-indigo-500';
          } else if (day.totalCount > 0) {
            barColor = 'bg-sky-500';
          }

          return (
            <div key={day.key} className="flex flex-col items-center gap-1">
              <span className="text-[11px] font-medium tabular-nums text-[var(--color-text-muted)]">
                {day.totalCount > 0 ? `%${day.pct}` : '·'}
              </span>
              <div
                className={`flex h-16 w-full items-end justify-center rounded-lg p-1 ${
                  day.isToday ? 'bg-indigo-500/10 ring-1 ring-indigo-500/35' : 'bg-[var(--color-bg)]'
                }`}
              >
                <div
                  className={`w-full rounded-md transition-[height] duration-300 ${barColor}`}
                  style={{ height: `${barHeight}%` }}
                />
              </div>
              <span
                className={`rounded-md px-1 text-xs ${
                  day.isToday
                    ? 'bg-indigo-500/12 font-semibold text-indigo-700 dark:text-indigo-300'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {day.short}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
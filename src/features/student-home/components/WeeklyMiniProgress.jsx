import React from 'react';
import { ChevronRight, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Vibrant 7-day weekly progress overview with gradient bars and today spotlight.
 */
export default function WeeklyMiniProgress({ weeklyBars = [], weeklySolvedQuestions = 0 }) {
  const navigate = useNavigate();

  const totalTasks = weeklyBars.reduce((acc, d) => acc + (d.totalCount || 0), 0);
  const completedTasks = weeklyBars.reduce((acc, d) => acc + (d.completedCount || 0), 0);
  const weeklyPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-sm shadow-emerald-500/20">
            <BarChart3 size={15} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-[var(--color-text)]">Haftalık İlerleme</h3>
              {totalTasks > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black tabular-nums text-emerald-600 dark:text-emerald-300">
                  %{weeklyPct}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
              {completedTasks}/{totalTasks} görev · {weeklySolvedQuestions.toLocaleString('tr-TR')} soru
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/my-program')}
          className="inline-flex items-center gap-0.5 rounded-xl bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-400"
        >
          <span>Program</span>
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 items-end gap-2">
        {weeklyBars.map((day) => {
          const barHeight = day.totalCount > 0 ? Math.max(18, day.pct) : 10;
          const isComplete = day.totalCount > 0 && day.pct >= 100;

          let barGradient = 'bg-[var(--color-border)]/70';
          if (isComplete) {
            barGradient = 'bg-gradient-to-t from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/25';
          } else if (day.isToday) {
            barGradient = 'bg-gradient-to-t from-indigo-600 via-violet-500 to-fuchsia-500 shadow-sm shadow-indigo-500/30';
          } else if (day.totalCount > 0) {
            barGradient = 'bg-gradient-to-t from-sky-500 to-indigo-400';
          }

          return (
            <div key={day.key} className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                {day.totalCount > 0 ? `%${day.pct}` : '·'}
              </span>
              <div
                className={`flex h-20 w-full items-end justify-center rounded-xl bg-[var(--color-bg)] p-1 ${
                  day.isToday ? 'ring-1 ring-indigo-500/35' : ''
                }`}
              >
                <div
                  className={`w-full rounded-lg transition-all duration-500 ${barGradient}`}
                  style={{ height: `${barHeight}%` }}
                />
              </div>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${
                  day.isToday
                    ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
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
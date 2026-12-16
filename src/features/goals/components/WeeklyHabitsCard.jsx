import React, { useState, useMemo } from 'react';
import { Zap, Trophy, Award, Trash2, Check, Plus } from 'lucide-react';
import { MONTH_WEEKS } from '../domain/goalsSelectors';

export function WeeklyHabitsCard({ items = [], onToggleWeek, onAddItem, onDeleteItem }) {
  const [newText, setNewText] = useState('');

  const totalWeeksCompleted = useMemo(() => {
    let count = 0;
    MONTH_WEEKS.forEach((w) => {
      if (items.length > 0 && items.every((i) => i.weeks?.[w])) count++;
    });
    return count;
  }, [items]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddItem(newText.trim());
    setNewText('');
  };

  return (
    <section aria-label="Haftalık hedefler" className="flex min-w-0 flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
            <Zap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text)] m-0">
              Haftalık hedefler ve ay takibi
            </h2>
            <p className="truncate text-xs text-[var(--color-text-muted)] m-0">
              4 haftalık dönemsel hedefleri işaretle
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-500/12 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          {totalWeeksCompleted} hafta bitti
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
          Henüz haftalık hedef eklenmedi.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {items.map((item) => {
            const completedWeeksCount = MONTH_WEEKS.filter((w) => item.weeks?.[w]).length;
            const pct = Math.round((completedWeeksCount / 4) * 100);
            const allDone = completedWeeksCount === 4;

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-2.5 border-l-4 p-3 ${
                  allDone ? 'border-l-emerald-500 bg-emerald-500/[0.04]' : 'border-l-violet-500'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden="true" />
                    <span className="min-w-0 break-words text-sm font-medium text-[var(--color-text)]">
                      {item.text}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                        allDone
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {allDone ? 'Tamamlandı' : `${completedWeeksCount}/4 · %${pct}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`${item.text} haftalık hedefini sil`}
                      title="Haftalık hedefi sil"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 sm:min-h-[30px] sm:min-w-[30px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      allDone ? 'bg-emerald-500' : 'bg-violet-500'
                    }`}
                    style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {MONTH_WEEKS.map((w, wIdx) => {
                    const done = !!item.weeks?.[w];
                    return (
                      <button
                        key={w}
                        type="button"
                        aria-pressed={done}
                        aria-label={`${item.text} - ${w}`}
                        onClick={() => onToggleWeek(item.id, w)}
                        className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                          done
                            ? 'border-violet-500 bg-violet-600 text-white shadow-sm'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-violet-400/60 hover:text-[var(--color-text)]'
                        }`}
                      >
                        <span className="sm:hidden">H{wIdx + 1}</span>
                        <span className="hidden sm:inline">{w}</span>
                        {done && <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          placeholder="Yeni haftalık hedef ekle..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none focus:border-violet-500 sm:min-h-[38px] sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 sm:min-h-[38px] sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ekle</span>
        </button>
      </form>
    </section>
  );
}
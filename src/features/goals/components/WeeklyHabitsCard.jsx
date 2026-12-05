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
    <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--color-border)] flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-violet-500/25 shrink-0">
            <Zap size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] m-0 leading-tight">
              Haftalık Hedefler & Ay İçi Takip
            </h2>
            <p className="text-[11px] font-semibold text-[var(--color-text-muted)] m-0">
              4 haftalık dönemsel hedefleri işaretle
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/25 text-xs font-extrabold">
          <Trophy size={13} /> {totalWeeksCompleted} Hafta Bitti
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <p className="text-xs italic text-[var(--color-text-muted)] text-center py-4 m-0">
            Henüz haftalık hedef eklenmedi.
          </p>
        ) : (
          items.map((item) => {
            const completedWeeksCount = MONTH_WEEKS.filter((w) => item.weeks?.[w]).length;
            const pct = Math.round((completedWeeksCount / 4) * 100);

            return (
              <div
                key={item.id}
                className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[var(--color-text)] flex items-center gap-1.5 min-w-0">
                    <Award size={14} className="text-violet-500 shrink-0" />
                    <span className="truncate">{item.text}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-extrabold ${
                        completedWeeksCount === 4
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {completedWeeksCount}/4 (%{pct})
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Haftalık Hedefi Sil"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {MONTH_WEEKS.map((w, wIdx) => {
                    const done = !!item.weeks?.[w];
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onToggleWeek(item.id, w)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer ${
                          done
                            ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-500 text-white shadow-sm shadow-violet-500/25'
                            : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-violet-400/60 hover:text-[var(--color-text)]'
                        }`}
                      >
                        <span className="sm:hidden">H{wIdx + 1}</span>
                        <span className="hidden sm:inline">{w}</span>
                        {done && <Check size={12} strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2 pt-1">
        <input
          type="text"
          placeholder="+ Yeni haftalık hedef ekle..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] text-xs sm:text-sm outline-none focus:border-violet-500 transition-colors"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1 shadow-sm shadow-violet-500/25 cursor-pointer shrink-0 transition-all"
        >
          <Plus size={14} /> Ekle
        </button>
      </form>
    </section>
  );
}

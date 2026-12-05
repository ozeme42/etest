import React, { useState, useMemo } from 'react';
import { Flame, Sparkles, Trash2, Check, Plus } from 'lucide-react';
import { WEEK_DAYS } from '../domain/goalsSelectors';

export function DailyHabitsCard({ items = [], onToggleDay, onAddItem, onDeleteItem }) {
  const [newText, setNewText] = useState('');

  const totalDaysCompleted = useMemo(() => {
    let count = 0;
    WEEK_DAYS.forEach((day) => {
      if (items.length > 0 && items.every((i) => i.days?.[day])) count++;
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
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-sm shadow-rose-500/25 shrink-0">
            <Flame size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] m-0 leading-tight">
              Günlük Rutinler & Seri
            </h2>
            <p className="text-[11px] font-semibold text-[var(--color-text-muted)] m-0">
              7 günlük zinciri kırmadan devam et
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-extrabold">
          <Flame size={13} /> {totalDaysCompleted} Gün Seri
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <p className="text-xs italic text-[var(--color-text-muted)] text-center py-4 m-0">
            Henüz günlük rutin eklenmedi. Aşağıdan hemen ekleyin!
          </p>
        ) : (
          items.map((item) => {
            const completedDaysCount = WEEK_DAYS.filter((d) => item.days?.[d]).length;
            const pct = Math.round((completedDaysCount / 7) * 100);

            return (
              <div
                key={item.id}
                className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[var(--color-text)] flex items-center gap-1.5 min-w-0">
                    <Sparkles size={14} className="text-amber-500 shrink-0" />
                    <span className="truncate">{item.text}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-extrabold ${
                        completedDaysCount === 7
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {completedDaysCount}/7 (%{pct})
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Rutini Sil"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const done = !!item.days?.[day];
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => onToggleDay(item.id, day)}
                        className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer min-h-[46px] ${
                          done
                            ? 'bg-gradient-to-b from-rose-500 to-rose-600 border-rose-500 text-white shadow-sm shadow-rose-500/25'
                            : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-rose-400/60 hover:text-[var(--color-text)]'
                        }`}
                      >
                        <span>{day}</span>
                        <span
                          className={`mt-1 w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                            done ? 'bg-white text-rose-600' : 'bg-[var(--color-surface-hover)]'
                          }`}
                        >
                          {done && <Check size={9} strokeWidth={4} />}
                        </span>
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
          placeholder="+ Yeni rutin ekle (Örn: Günlük 20 Paragraf)..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] text-xs sm:text-sm outline-none focus:border-rose-500 transition-colors"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1 shadow-sm shadow-rose-500/25 cursor-pointer shrink-0 transition-all"
        >
          <Plus size={14} /> Ekle
        </button>
      </form>
    </section>
  );
}

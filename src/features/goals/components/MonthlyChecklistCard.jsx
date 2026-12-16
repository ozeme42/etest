import React, { useState } from 'react';
import { Trophy, Check, Trash2, Plus } from 'lucide-react';

export function MonthlyChecklistCard({ items = [], onToggleItem, onAddItem, onDeleteItem }) {
  const [newText, setNewText] = useState('');
  const completedCount = items.filter((i) => i.done).length;
  const totalCount = items.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddItem(newText.trim());
    setNewText('');
  };

  return (
    <section aria-label="Bu ayın ana kazanımları" className="flex min-w-0 flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text)] m-0">
              Bu ayın ana kazanımları
            </h2>
            <p className="truncate text-xs text-[var(--color-text-muted)] m-0">
              Tamamlandıkça listeden işaretle
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-1 text-xs font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
          {completedCount}/{totalCount} · %{pct}
        </span>
      </div>

      {totalCount > 0 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              pct === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'
            }`}
            style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
          />
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
          Henüz aylık hedef maddesi eklenmedi.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => onToggleItem(item.id)}
              className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-2.5 border-l-4 px-3 py-2.5 transition ${
                item.done
                  ? 'border-l-emerald-500 bg-emerald-500/[0.04]'
                  : 'border-l-indigo-500 hover:bg-[var(--color-surface-hover)]/60'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={!!item.done}
                  aria-label={item.text}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors ${
                    item.done
                      ? 'bg-emerald-500 text-white'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-transparent'
                  }`}
                >
                  {item.done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
                </button>
                <span
                  className={`min-w-0 break-words text-sm font-medium leading-snug ${
                    item.done
                      ? 'line-through text-emerald-700 dark:text-emerald-300'
                      : 'text-[var(--color-text)]'
                  }`}
                >
                  {item.text}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-xs font-medium sm:inline-flex ${
                    item.done
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {item.done ? 'Tamamlandı' : 'Bekliyor'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteItem(item.id);
                  }}
                  aria-label={`${item.text} maddesini sil`}
                  title="Sil"
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 sm:min-h-[30px] sm:min-w-[30px]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          placeholder="Yeni aylık hedef maddesi ekle..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none focus:border-indigo-500 sm:min-h-[38px] sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:min-h-[38px] sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ekle</span>
        </button>
      </form>
    </section>
  );
}
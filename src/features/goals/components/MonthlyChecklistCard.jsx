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
    <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--color-border)] flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25 shrink-0">
            <Trophy size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] m-0 leading-tight">
              Bu Ayın Ana Kazanımları
            </h2>
            <p className="text-[11px] font-semibold text-[var(--color-text-muted)] m-0">
              Tamamlandıkça listeden işaretle
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold">
          {completedCount}/{totalCount} (%{pct})
        </span>
      </div>

      {totalCount > 0 && (
        <div className="w-full h-2 rounded-full bg-[var(--color-surface-hover)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              pct === 100
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-500 to-violet-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <div className="flex flex-col gap-2">
        {items.length === 0 ? (
          <p className="text-xs italic text-[var(--color-text-muted)] text-center py-4 m-0">
            Henüz aylık hedef maddesi eklenmedi.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              onClick={() => onToggleItem(item.id)}
              className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                item.done
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] hover:border-indigo-400/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={item.text}
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? 'bg-emerald-500 text-white'
                      : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-transparent'
                  }`}
                >
                  {item.done && <Check size={12} strokeWidth={3} />}
                </button>
                <span
                  className={`text-xs sm:text-sm font-bold leading-snug ${
                    item.done
                      ? 'line-through text-emerald-700 dark:text-emerald-400'
                      : 'text-[var(--color-text)]'
                  }`}
                >
                  {item.text}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteItem(item.id);
                }}
                className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                title="Sil"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2 pt-1">
        <input
          type="text"
          placeholder="+ Yeni aylık hedef maddesi ekle..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] text-xs sm:text-sm outline-none focus:border-indigo-500 transition-colors"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1 shadow-sm shadow-indigo-500/25 cursor-pointer shrink-0 transition-all"
        >
          <Plus size={14} /> Ekle
        </button>
      </form>
    </section>
  );
}

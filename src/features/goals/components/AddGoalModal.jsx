import React, { useEffect } from 'react';
import { Target, X } from 'lucide-react';

export function AddGoalModal({ open, onClose, newGoal, setNewGoal, onSubmit }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shadow-rose-500/25">
              <Target size={18} />
            </div>
            <h3 className="text-base font-extrabold text-[var(--color-text)] m-0">
              Yeni Özel Hedef Tanımla
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] flex items-center justify-center cursor-pointer"
            aria-label="Kapat"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
              Hedef Tanımı / Başlığı
            </label>
            <input
              type="text"
              placeholder="Örn: Günlük 30 Paragraf Sorusu / 50 Sayfa Kitap"
              value={newGoal.title}
              onChange={(e) => setNewGoal((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none focus:border-rose-500"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                Hedef Türü
              </label>
              <select
                value={newGoal.type}
                onChange={(e) => setNewGoal((p) => ({ ...p, type: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none cursor-pointer"
              >
                <option value="Soru">🎯 Soru Çözme</option>
                <option value="Sayfa">📖 Kitap Okuma</option>
                <option value="Konu">🧠 Konu Tamamlama</option>
                <option value="Dakika">⏱️ Çalışma Süresi (dk)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                Periyot
              </label>
              <select
                value={newGoal.period}
                onChange={(e) => setNewGoal((p) => ({ ...p, period: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none cursor-pointer"
              >
                <option value="Günlük">⚡ Günlük</option>
                <option value="Haftalık">📅 Haftalık</option>
                <option value="Aylık">🏆 Aylık</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
              Hedef Miktar
            </label>
            <input
              type="number"
              min="1"
              placeholder="Örn: 50"
              value={newGoal.target}
              onChange={(e) => setNewGoal((p) => ({ ...p, target: Number(e.target.value) }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none focus:border-rose-500"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-rose-500/30 cursor-pointer"
            >
              Hedef Ekle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

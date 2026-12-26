import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import Modal from '../../../components/ui/Modal';

const TONE_BG = {
  emerald: 'border-emerald-500/35 bg-emerald-500/12',
  indigo: 'border-indigo-500/35 bg-indigo-500/12',
  sky: 'border-sky-500/35 bg-sky-500/12',
  amber: 'border-amber-500/40 bg-amber-500/14',
  violet: 'border-violet-500/35 bg-violet-500/12',
  rose: 'border-rose-500/35 bg-rose-500/12'
};

export default function AdventureBadgesModal({ isOpen, onClose, badges = [], rank }) {
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const pct = badges.length > 0 ? Math.round((unlockedCount / badges.length) * 100) : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rozet Vitrini"
      subtitle={`${unlockedCount}/${badges.length} rozet açıldı · Rütbe: ${rank?.icon || '🌱'} ${rank?.title || 'Kâşif Adayı'}`}
      icon={Award}
      iconGradient="from-amber-400 to-orange-500"
      maxWidth="max-w-2xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white transition hover:bg-indigo-700"
        >
          Kapat
        </button>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-black text-[var(--color-text)]">
            <span>Rozet Koleksiyonu İlerlemesi</span>
            <span className="text-amber-600 dark:text-amber-300">%{pct}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          {rank?.nextAt && (
            <p className="m-0 mt-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
              Sonraki rütbe için toplam <strong>{rank.nextAt} ⭐</strong> hedefine doğru ilerliyorsun!
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {badges.map((badge) => {
            const toneClass = badge.unlocked
              ? TONE_BG[badge.tone] || TONE_BG.amber
              : 'border-[var(--color-border)] bg-[var(--color-bg)]/40 opacity-75';

            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3 rounded-2xl border p-3 transition ${toneClass}`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-2xl shadow-xs ${
                    badge.unlocked ? '' : 'grayscale opacity-60'
                  }`}
                >
                  {badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate text-xs font-black text-[var(--color-text)]">
                      {badge.title}
                    </div>
                    {badge.unlocked ? (
                      <CheckCircle2 size={14} className="shrink-0 text-emerald-500" />
                    ) : (
                      <Lock size={13} className="shrink-0 text-[var(--color-text-muted)]" />
                    )}
                  </div>
                  <p className="m-0 mt-0.5 text-[11px] font-medium leading-snug text-[var(--color-text-muted)]">
                    {badge.desc}
                  </p>
                  <div className="mt-1.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-black ${
                        badge.unlocked
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border border-[var(--color-border)]'
                      }`}
                    >
                      {badge.progressLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
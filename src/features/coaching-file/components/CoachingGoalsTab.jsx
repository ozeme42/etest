import React from 'react';
import { ArrowUpRight, Plus, Target } from 'lucide-react';
import { CoachingCard, CoachingStat, CoachingTip } from './CoachingPrimitives';

const DEFAULT_OVERVIEW = {
  visualTotal: 0,
  visualDone: 0,
  visualAvg: 0,
  dailyCount: 0,
  dailyTodayDone: 0,
  dailyTodayTotal: 0,
  weeklyCount: 0,
  monthlyCount: 0,
  monthlyDone: 0,
  monthlyTotal: 0,
  routineTotal: 0,
  counterCount: 0,
  counterDone: 0
};

/**
 * Koçluk Dosyası > Hedefler sekmesi.
 * Hedef listesi ve yönetimi tek kaynak olan Hedef Merkezi'nde (/student/goals) yapılır;
 * burada yalnızca kısa özet ve yönlendirmeler gösterilir.
 */
export default function CoachingGoalsTab({ goalOverview, onOpenGoals, onAddGoal }) {
  const overview = { ...DEFAULT_OVERVIEW, ...(goalOverview || {}) };
  const {
    visualTotal,
    visualDone,
    visualAvg,
    dailyCount,
    weeklyCount,
    monthlyCount,
    routineTotal,
    counterCount,
    counterDone
  } = overview;

  const links = [
    {
      id: 'goal-center',
      icon: '🎯',
      label: 'Hedeflerim',
      hint: 'Sayısal hedefleri ekle, düzenle ve ilerlet',
      onClick: () => onOpenGoals?.()
    },
    {
      id: 'quick-add',
      icon: '➕',
      label: 'Hızlı hedef ekle',
      hint: 'Hedef Merkezi’nde yeni hedef oluştur',
      onClick: () => (onAddGoal ? onAddGoal() : onOpenGoals?.({ openNewGoal: true }))
    },
    {
      id: 'routines',
      icon: '🔁',
      label: 'Rutin & Seri',
      hint: 'Günlük rutinler ve haftalık alışkanlıklar',
      onClick: () => onOpenGoals?.({ tab: 'habits' })
    },
    {
      id: 'academic',
      icon: '🎓',
      label: 'Akademik Hedefler',
      hint: 'Hedef okul, puan, net ve aylık kontrol listesi',
      onClick: () => onOpenGoals?.({ tab: 'academic' })
    }
  ];

  return (
    <div className="mcf-stack">
      <CoachingTip>
        Hedef listesi artık tek yerde: Hedef Merkezi’nde ekle, düzenle ve ilerlet. Koçluk dosyanda
        yalnızca kısa özetini görürsün.
      </CoachingTip>

      <div className="mcf-stat-grid is-4">
        <CoachingStat
          label="Sayısal Hedef"
          value={`${visualDone}/${visualTotal}`}
          subtext="Tamamlanan / toplam"
          icon="🎯"
          tone="indigo"
        />
        <CoachingStat
          label="Rutin & Görev"
          value={routineTotal}
          subtext={`${dailyCount} günlük · ${weeklyCount} haftalık · ${monthlyCount} aylık`}
          icon="🔁"
          tone="emerald"
        />
        <CoachingStat
          label="Canlı Sayaç"
          value={counterCount}
          subtext={`${counterDone} hedefe ulaştı`}
          icon="🔢"
          tone="amber"
        />
        <CoachingStat
          label="Ortalama İlerleme"
          value={`%${visualAvg}`}
          subtext="Sayısal hedeflerde"
          icon="📈"
          tone="violet"
        />
      </div>

      <CoachingCard
        emoji="🎯"
        title="Hedef Merkezi"
        subtitle="Hedef ve rutin yönetimi artık Hedef Merkezi’nde; buradan hızlıca ulaşabilirsin."
      >
        <div className="mcf-redirect-grid">
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={link.onClick}
              className="mcf-redirect-btn"
            >
              <span className="mcf-redirect-ico" aria-hidden="true">
                {link.icon}
              </span>
              <span className="mcf-redirect-copy">
                <strong>{link.label}</strong>
                <small>{link.hint}</small>
              </span>
              {link.id === 'quick-add' ? (
                <Plus size={15} aria-hidden="true" />
              ) : (
                <ArrowUpRight size={15} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
        <p className="mcf-empty-note" style={{ marginTop: '0.55rem' }}>
          <Target size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Sayısal hedef, rutin ve sayaç ekleme işlemleri Hedef Merkezi’nde anında kaydedilir.
        </p>
      </CoachingCard>
    </div>
  );
}

import React from 'react';
import { ClipboardList, BookOpen, Flame, Trophy } from 'lucide-react';

/**
 * Tactile 4-tab segmented pill dock for StudentHomePage.
 */
export default function DashboardTabBar({
  activeTab,
  onSelectTab,
  counts = {}
}) {
  const tabs = [
    {
      id: 'tasks',
      label: 'Bugün & Plan',
      mobileLabel: 'Bugün',
      icon: ClipboardList,
      count: counts.pendingCount || 0,
      gradient: 'from-indigo-500 via-violet-500 to-purple-600',
      glow: 'shadow-indigo-500/25',
      badgeTone: 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
    },
    {
      id: 'books',
      label: 'Kütüphanem',
      mobileLabel: 'Kitaplar',
      icon: BookOpen,
      count: counts.booksCount || 0,
      gradient: 'from-sky-500 via-blue-500 to-indigo-600',
      glow: 'shadow-sky-500/25',
      badgeTone: 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
    },
    {
      id: 'remedial',
      label: 'Telafi Havuzu',
      mobileLabel: 'Telafi',
      icon: Flame,
      count: counts.catchUpCount || 0,
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      glow: 'shadow-orange-500/25',
      badgeTone: 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
    },
    {
      id: 'analytics',
      label: 'Arena & Analiz',
      mobileLabel: 'Analiz',
      icon: Trophy,
      count: 0,
      gradient: 'from-fuchsia-500 via-purple-500 to-indigo-600',
      glow: 'shadow-fuchsia-500/25',
      badgeTone: ''
    }
  ];

  return (
    <nav
      aria-label="Öğrenci Paneli Sekmeleri"
      className="grid grid-cols-4 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:gap-2 sm:p-2"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`group flex items-center justify-center gap-1.5 rounded-2xl px-2 py-2.5 text-xs font-extrabold transition duration-200 sm:gap-2 sm:px-4 sm:py-3 sm:text-[13px] ${
              isActive
                ? `bg-gradient-to-r ${tab.gradient} text-white shadow-md ${tab.glow}`
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'
            }`}
          >
            <Icon size={16} className="shrink-0 transition-transform duration-200 group-hover:scale-110" />
            <span className="hidden truncate sm:inline">{tab.label}</span>
            <span className="truncate sm:hidden">{tab.mobileLabel}</span>
            {tab.count > 0 && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none tabular-nums ${
                  isActive ? 'bg-white/25 text-white' : tab.badgeTone
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
import React from 'react';
import { ClipboardList, BookOpen, Flame, Trophy } from 'lucide-react';

/**
 * Yatay kaydırılabilen, renk kodlu 4 sekmeli gezinme çubuğu.
 */
export default function DashboardTabBar({
  activeTab,
  onSelectTab,
  counts = {}
}) {
  const tabs = [
    {
      id: 'tasks',
      label: 'Bugün ve plan',
      mobileLabel: 'Bugün',
      icon: ClipboardList,
      count: counts.pendingCount || 0,
      activeClass: 'border-indigo-600 bg-indigo-600 text-white',
      idleClass: 'border-indigo-500/20 bg-indigo-500/[0.06] text-indigo-700 hover:bg-indigo-500/12 dark:text-indigo-300',
      badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
    },
    {
      id: 'books',
      label: 'Kütüphanem',
      mobileLabel: 'Kitaplar',
      icon: BookOpen,
      count: counts.booksCount || 0,
      activeClass: 'border-sky-600 bg-sky-600 text-white',
      idleClass: 'border-sky-500/20 bg-sky-500/[0.06] text-sky-700 hover:bg-sky-500/12 dark:text-sky-300',
      badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-200'
    },
    {
      id: 'remedial',
      label: 'Telafi havuzu',
      mobileLabel: 'Telafi',
      icon: Flame,
      count: counts.catchUpCount || 0,
      activeClass: 'border-amber-600 bg-amber-600 text-white',
      idleClass: 'border-amber-500/20 bg-amber-500/[0.06] text-amber-700 hover:bg-amber-500/12 dark:text-amber-300',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
    },
    {
      id: 'analytics',
      label: 'Arena ve analiz',
      mobileLabel: 'Analiz',
      icon: Trophy,
      count: 0,
      activeClass: 'border-violet-600 bg-violet-600 text-white',
      idleClass: 'border-violet-500/20 bg-violet-500/[0.06] text-violet-700 hover:bg-violet-500/12 dark:text-violet-300',
      badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-200'
    }
  ];

  return (
    <div
      role="tablist"
      aria-label="Öğrenci paneli sekmeleri"
      className="flex items-center gap-2 overflow-x-auto"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-pressed={isActive}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelectTab(tab.id)}
            className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border px-3.5 text-sm font-medium transition sm:min-h-[38px] sm:flex-1 ${
              isActive ? tab.activeClass : tab.idleClass
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{tab.label}</span>
            <span className="truncate sm:hidden">{tab.mobileLabel}</span>
            {tab.count > 0 && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium leading-none tabular-nums ${
                  isActive ? 'bg-white/25 text-white' : tab.badgeClass
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
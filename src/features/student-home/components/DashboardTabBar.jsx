import React from 'react';
import { ClipboardList, BookOpen, Flame, Trophy } from 'lucide-react';

/**
 * Dört ana bölüm arasında geçiş sağlayan kompakt segmentli sekme çubuğu.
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
      count: counts.pendingCount || 0
    },
    {
      id: 'books',
      label: 'Kütüphanem',
      mobileLabel: 'Kitaplar',
      icon: BookOpen,
      count: counts.booksCount || 0
    },
    {
      id: 'remedial',
      label: 'Telafi havuzu',
      mobileLabel: 'Telafi',
      icon: Flame,
      count: counts.catchUpCount || 0
    },
    {
      id: 'analytics',
      label: 'Arena ve analiz',
      mobileLabel: 'Analiz',
      icon: Trophy,
      count: 0
    }
  ];

  return (
    <div role="tablist" aria-label="Öğrenci paneli sekmeleri" className="sh-tabs">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={tab.count > 0 ? `${tab.label} (${tab.count})` : tab.label}
            onClick={() => onSelectTab(tab.id)}
            className={`sh-tab ${isActive ? 'is-active' : ''}`}
          >
            <Icon className="h-[15px] w-[15px] shrink-0" aria-hidden="true" />
            <span className="sh-tab-label sh-tab-label-short">{tab.mobileLabel}</span>
            <span className="sh-tab-label sh-tab-label-full">{tab.label}</span>
            {tab.count > 0 && <span className="sh-tab-count">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

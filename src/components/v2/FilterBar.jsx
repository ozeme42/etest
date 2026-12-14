import React from 'react';
import { Search } from 'lucide-react';

/**
 * Shared v2 filter bar with segmented pill tabs, search input, and optional subject/chip filters.
 */
export default function FilterBar({
  tabs = [],
  activeTab,
  onTabChange,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Ara...',
  chips = [],
  activeChip,
  onChipChange,
  chipLabel = ''
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {tabs.length > 0 && (
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-[var(--color-bg)] p-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange?.(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    isActive
                      ? `bg-gradient-to-r ${tab.gradient || 'from-indigo-500 to-violet-600'} text-white shadow-sm`
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none tabular-nums ${
                        isActive ? 'bg-white/25 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {onSearchChange && (
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pr-3 pl-9 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chipLabel && (
            <span className="mr-1 text-[11px] font-extrabold text-[var(--color-text-muted)]">
              {chipLabel}
            </span>
          )}
          {chips.map((chip) => {
            const isSelected = activeChip === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => onChipChange?.(chip.value)}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
import React from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Columns,
  FileText,
  Grid2X2,
  Grid3X3,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import { getSubjectTheme, getUnitDetails, getUnitTheme, sortTopicsNaturally } from '../domain/summarySelectors';

const COLUMN_OPTIONS = [
  { id: 'auto', label: 'Otomatik', icon: LayoutGrid, gridClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' },
  { id: '2', label: "2'li", icon: Grid2X2, gridClass: 'grid-cols-1 md:grid-cols-2' },
  { id: '3', label: "3'lü", icon: Grid3X3, gridClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' },
  { id: '4', label: "4'lü", icon: Columns, gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4' },
  { id: '1', label: 'Liste', icon: List, gridClass: 'grid-cols-1' }
];

const FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'has_summary', label: '✨ Özetliler' },
  { id: 'unread', label: 'Okunmamış' },
  { id: 'completed', label: '✓ Tamamlananlar' }
];

// Halka: renk dışarıdan verilir (ders veya ünite teması)
function Ring({ pct = 0, size = 40, stroke = 4, color = '#6366f1', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--color-border)' }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p / 100)}
          style={{ stroke: color, transition: 'stroke-dashoffset .5s ease' }}
        />
      </svg>
      {children != null && (
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums text-[var(--color-text)]">
          {children}
        </span>
      )}
    </span>
  );
}

export default function SummaryCatalogView({
  isDark,
  userId,
  filteredSubjects,
  selectedSubjectId,
  setSelectedSubjectId,
  currentSubject,
  filteredUnits,
  units,
  topics,
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  colLayout,
  setColLayout,
  openUnitIds,
  allUnitsOpen,
  onToggleUnit,
  onExpandAll,
  onCollapseAll,
  hasSummary,
  isSummaryRead,
  toggleSummaryRead,
  onSelectTarget
}) {
  const activeGridClass =
    COLUMN_OPTIONS.find((c) => c.id === colLayout)?.gridClass || 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Ders seçici: yatay kaydırılan, ilerleme halkalı kartlar */}
      <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Dersler">
        {filteredSubjects.map((s) => {
          const theme = getSubjectTheme(s.name, isDark);
          const isSelected = String(selectedSubjectId) === String(s.id);
          const sUnits = units.filter((u) => String(u.subjectId) === String(s.id));
          let summaryCount = 0;
          let total = 0;
          let read = 0;
          sUnits.forEach((u) => {
            total += 1;
            if (hasSummary('unit', u.id)) summaryCount += 1;
            if (isSummaryRead('unit', u.id, userId)) read += 1;
            topics
              .filter((t) => String(t.unitId) === String(u.id))
              .forEach((t) => {
                total += 1;
                if (hasSummary('topic', t.id)) summaryCount += 1;
                if (isSummaryRead('topic', t.id, userId)) read += 1;
              });
          });
          const pct = total > 0 ? Math.round((read / total) * 100) : 0;

          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedSubjectId(s.id)}
              className={`flex min-h-14 w-[190px] shrink-0 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2 text-left transition ${
                isSelected
                  ? 'shadow-md'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/60'
              }`}
              style={isSelected ? { borderColor: theme.color, background: theme.bg, boxShadow: `0 8px 20px ${theme.glow}` } : undefined}
            >
              <span className="text-2xl leading-none">{theme.icon}</span>
              <span className="min-w-0 flex-1">
                <span
                  className="block truncate text-sm font-semibold leading-tight text-[var(--color-text)]"
                  style={isSelected ? { color: theme.color } : undefined}
                >
                  {s.name}
                </span>
                <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                  {summaryCount > 0 ? `${summaryCount} özet hazır` : `${sUnits.length} ünite`}
                </span>
              </span>
              <Ring pct={pct} size={34} stroke={4} color={theme.color} />
            </button>
          );
        })}
      </div>

      {/* Arama, filtre ve görünüm */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-sm sm:p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" aria-hidden="true" />
          <input
            type="text"
            placeholder={`${currentSubject?.name || 'Ders'} içinde ünite veya konu ara`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] pl-10 pr-11 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {FILTERS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              aria-pressed={filterStatus === pill.id}
              onClick={() => setFilterStatus(pill.id)}
              className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition ${
                filterStatus === pill.id
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={allUnitsOpen ? onCollapseAll : onExpandAll}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm font-semibold text-[var(--color-text)] transition hover:border-indigo-400"
            >
              <ChevronsUpDown size={14} aria-hidden="true" />
              {allUnitsOpen ? 'Tümünü kapat' : 'Tümünü aç'}
            </button>
            <span className="text-sm font-semibold tabular-nums text-[var(--color-text-muted)]">{filteredUnits.length} ünite</span>
          </div>

          {/* Sütun seçici: telefonda tek sütun olduğu için sadece geniş ekranda */}
          <div className="hidden items-center gap-2 md:flex">
            <span className="text-sm text-[var(--color-text-muted)]">Görünüm</span>
            <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-0.5">
              {COLUMN_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = colLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    title={opt.label}
                    onClick={() => setColLayout(opt.id)}
                    className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
                      active ? 'bg-indigo-600 text-white shadow-sm' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span className="hidden lg:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Ünite kartları */}
      {filteredUnits.length === 0 ? (
        <EmptyState
          icon="📚"
          title="Bu derse ait ünite bulunamadı"
          description="Seçtiğin sınıf veya derse ait müfredat bilgisi henüz sisteme girilmemiş."
        />
      ) : (
        <div className={`grid ${activeGridClass} items-start gap-4`}>
          {filteredUnits.map((u, uIdx) => {
            const det = getUnitDetails(u, uIdx);
            const unitTheme = getUnitTheme(uIdx, det.unitNum, isDark);
            const unitHasSummary = hasSummary('unit', u.id);
            const isUnitRead = isSummaryRead('unit', u.id, userId);
            const unitTopics = sortTopicsNaturally(topics.filter((t) => String(t.unitId) === String(u.id)));
            const isOpen = openUnitIds.has(String(u.id));

            const filteredTopicsList = unitTopics.filter((t) => {
              const topicHasSummary = hasSummary('topic', t.id);
              const isTopicRead = isSummaryRead('topic', t.id, userId);
              if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const matchTopic = String(t.name || '').toLowerCase().includes(q);
                const matchUnit = det.fullDisplayName.toLowerCase().includes(q);
                if (!matchTopic && !matchUnit) return false;
              }
              if (filterStatus === 'has_summary' && !topicHasSummary && !unitHasSummary) return false;
              if (filterStatus === 'unread' && isTopicRead) return false;
              if (filterStatus === 'completed' && !isTopicRead) return false;
              return true;
            });

            if (searchQuery || filterStatus !== 'all') {
              const unitMatchesSearch =
                searchQuery && det.fullDisplayName.toLowerCase().includes(searchQuery.toLowerCase());
              const unitMatchesFilter =
                (filterStatus === 'has_summary' && unitHasSummary) ||
                (filterStatus === 'unread' && !isUnitRead) ||
                (filterStatus === 'completed' && isUnitRead);
              if (!unitMatchesSearch && !unitMatchesFilter && filteredTopicsList.length === 0) return null;
            }

            const totalTopicsCount = unitTopics.length;
            const readTopicsCount = unitTopics.filter((t) => isSummaryRead('topic', t.id, userId)).length;
            const progressPct =
              totalTopicsCount > 0 ? Math.round((readTopicsCount / totalTopicsCount) * 100) : isUnitRead ? 100 : 0;
            const isUnitCompleted = totalTopicsCount > 0 ? readTopicsCount === totalTopicsCount : isUnitRead;
            const ringColor = isUnitCompleted ? '#10b981' : unitTheme.color;

            const openUnitSummary = () =>
              onSelectTarget({ type: 'unit', id: u.id, name: det.fullDisplayName, unitId: u.id, unitName: det.fullDisplayName });

            return (
              <article
                key={u.id}
                className="min-w-0 overflow-hidden rounded-3xl border bg-[var(--color-surface)] shadow-sm transition-shadow hover:shadow-md"
                style={{ borderColor: isUnitCompleted ? 'rgba(16, 185, 129, 0.45)' : undefined }}
              >
                <div className="h-1.5 w-full" style={{ background: unitTheme.gradient }} />

                {/* Başlık alanı: dokununca konular açılır */}
                <button
                  type="button"
                  onClick={() => onToggleUnit(u.id)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-start gap-3.5 px-4 pb-2 pt-4 text-left"
                >
                  <Ring pct={progressPct} size={48} stroke={5} color={ringColor}>
                    {isUnitCompleted ? <Check size={18} strokeWidth={3} className="text-emerald-500" /> : progressPct}
                  </Ring>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-lg px-2.5 py-0.5 text-xs font-semibold text-white"
                        style={{ background: unitTheme.gradient }}
                      >
                        {det.badgeText}
                      </span>
                      {unitHasSummary && (
                        <span
                          className="rounded-full px-2 py-0.5 text-xs font-semibold"
                          style={{ color: unitTheme.color, background: unitTheme.bg }}
                        >
                          ● Özet
                        </span>
                      )}
                      {isUnitCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <Award size={11} aria-hidden="true" /> Tamamlandı
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 block break-words text-base font-bold leading-snug text-[var(--color-text)]">
                      {det.cleanTitle || det.fullDisplayName}
                    </span>
                    <span className="mt-1 block text-xs tabular-nums text-[var(--color-text-muted)]">
                      {totalTopicsCount > 0
                        ? `${readTopicsCount}/${totalTopicsCount} konu okundu`
                        : isUnitRead
                        ? 'Okundu'
                        : 'Okunmadı'}
                    </span>
                  </span>
                  <ChevronDown
                    size={20}
                    className={`mt-1 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {/* Ünite özeti düğmesi */}
                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={openUnitSummary}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition hover:brightness-95 sm:min-h-10"
                    style={{
                      background: isUnitRead ? 'rgba(16,185,129,0.12)' : unitHasSummary ? unitTheme.bg : 'var(--color-bg)',
                      color: isUnitRead ? '#10b981' : unitHasSummary ? unitTheme.color : 'var(--color-text-muted)',
                      borderColor: isUnitRead ? 'rgba(16,185,129,0.4)' : unitHasSummary ? unitTheme.border : 'var(--color-border)'
                    }}
                  >
                    {isUnitRead ? <CheckCircle2 size={15} aria-hidden="true" /> : <BookMarked size={15} aria-hidden="true" />}
                    {isUnitRead ? 'Ünite özeti (okundu)' : 'Ünite özetini aç'}
                  </button>
                </div>

                {/* Konular: ayraçlı liste */}
                {isOpen && (
                  <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)]/50">
                    {filteredTopicsList.length > 0 ? (
                      <ul className="m-0 list-none p-0">
                        {filteredTopicsList.map((t, tIdx) => {
                          const topicHasSummary = hasSummary('topic', t.id);
                          const isTopicRead = isSummaryRead('topic', t.id, userId);
                          const target = { type: 'topic', id: t.id, name: t.name, unitId: u.id, unitName: det.fullDisplayName };

                          return (
                            <li
                              key={t.id}
                              onClick={() => onSelectTarget(target)}
                              className="flex cursor-pointer items-center gap-1 border-t border-[var(--color-border)]/70 pl-1.5 pr-3 transition first:border-t-0 hover:bg-[var(--color-surface-hover)]/70"
                            >
                              {/* Okundu işareti: görünen daire küçük, dokunma alanı 44px */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSummaryRead('topic', t.id, userId);
                                }}
                                aria-pressed={isTopicRead}
                                aria-label={isTopicRead ? 'Okundu işaretini kaldır' : 'Okundu olarak işaretle'}
                                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
                              >
                                <span
                                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums transition"
                                  style={
                                    isTopicRead
                                      ? { background: '#10b981', borderColor: '#10b981', color: '#ffffff' }
                                      : { background: unitTheme.bg, borderColor: unitTheme.border, color: unitTheme.color }
                                  }
                                >
                                  {isTopicRead ? <Check size={14} strokeWidth={3} /> : tIdx + 1}
                                </span>
                              </button>

                              <div className="min-w-0 flex-1 py-3">
                                <div
                                  className={`break-words text-sm font-medium leading-snug ${
                                    isTopicRead ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'
                                  }`}
                                >
                                  {t.name || `Konu ${tIdx + 1}`}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  {topicHasSummary ? (
                                    <span
                                      className="rounded-full px-2 py-0.5 text-xs font-semibold"
                                      style={{ background: unitTheme.bg, color: unitTheme.color }}
                                    >
                                      ● Özet hazır
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-[var(--color-surface-hover)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                                      Notlar
                                    </span>
                                  )}
                                  {isTopicRead && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                      <CheckCircle2 size={11} aria-hidden="true" /> Okundu
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTarget(target);
                                }}
                                className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-sm font-semibold transition sm:min-h-9 sm:text-xs ${
                                  topicHasSummary
                                    ? 'text-white shadow-sm hover:brightness-110'
                                    : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                                }`}
                                style={topicHasSummary ? { background: unitTheme.gradient } : undefined}
                              >
                                {topicHasSummary ? <BookOpen size={14} aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
                                {topicHasSummary ? 'Özet' : 'İncele'}
                                <ChevronRight size={13} aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <div className="px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
                        {unitTopics.length === 0 ? 'Bu ünitede kayıtlı konu bulunmuyor.' : 'Filtreye uygun konu bulunamadı.'}
                      </div>
                    )}

                    {isUnitCompleted && totalTopicsCount > 0 && (
                      <div className="m-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                        <Sparkles size={15} className="shrink-0 text-emerald-500" aria-hidden="true" />
                        <span>Tebrikler! Bu ünitedeki tüm konuları tamamladın. 🎉</span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
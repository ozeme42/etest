import React from 'react';
import {
  BookOpen,
  BookMarked,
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
  Award,
  X,
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import {
  getSubjectTheme,
  getUnitDetails,
  getUnitTheme,
  sortTopicsNaturally,
} from '../domain/summarySelectors';

const COLUMN_OPTIONS = [
  { id: 'auto', label: 'Otomatik', icon: LayoutGrid, gridClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' },
  { id: '2', label: "2'li", icon: Grid2X2, gridClass: 'grid-cols-1 md:grid-cols-2' },
  { id: '3', label: "3'lü", icon: Grid3X3, gridClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' },
  { id: '4', label: "4'lü", icon: Columns, gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4' },
  { id: '1', label: 'Liste', icon: List, gridClass: 'grid-cols-1' },
];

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
  onSelectTarget,
}) {
  const activeGridClass =
    COLUMN_OPTIONS.find((c) => c.id === colLayout)?.gridClass ||
    'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="space-y-5">
      {/* Ders Seçim Çubuğu (2-col compact on mobile) */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
        {filteredSubjects.map((s) => {
          const theme = getSubjectTheme(s.name, isDark);
          const isSelected = String(selectedSubjectId) === String(s.id);
          const sUnits = units.filter((u) => String(u.subjectId) === String(s.id));
          let summaryCount = 0;
          sUnits.forEach((u) => {
            if (hasSummary('unit', u.id)) summaryCount++;
            topics
              .filter((t) => String(t.unitId) === String(u.id))
              .forEach((t) => {
                if (hasSummary('topic', t.id)) summaryCount++;
              });
          });
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSubjectId(s.id)}
              className={`inline-flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl border text-left transition-all cursor-pointer min-w-0 ${
                isSelected
                  ? 'shadow-md scale-[1.01]'
                  : 'border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-white/25'
              }`}
              style={
                isSelected
                  ? {
                      borderColor: theme.color,
                      background: theme.bg,
                      boxShadow: `0 8px 20px ${theme.glow}`,
                    }
                  : undefined
              }
            >
              <span className="text-xl leading-none">{theme.icon}</span>
              <div className="flex flex-col">
                <span
                  className="text-xs sm:text-sm font-black leading-tight"
                  style={{ color: isSelected ? theme.color : undefined }}
                >
                  {s.name}
                </span>
                <span
                  className="text-[11px] font-bold"
                  style={{ color: isSelected ? theme.text : undefined }}
                >
                  {summaryCount > 0 ? `${summaryCount} Özet Hazır` : `${sUnits.length} Ünite`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Arama, Durum Filtresi ve Sütun Seçici */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/80 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder={`${currentSubject?.name || 'Ders'} içinde ünite veya konu ara...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                title="Aramayı Temizle"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'has_summary', label: '✨ Özetliler' },
              { id: 'unread', label: 'Okunmamış' },
              { id: 'completed', label: '✓ Tamamlananlar' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterStatus(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  filterStatus === pill.id
                    ? 'border-indigo-500 bg-indigo-500 text-white shadow-sm'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={allUnitsOpen ? onCollapseAll : onExpandAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronsUpDown size={14} />
              <span>{allUnitsOpen ? 'Tümünü Kapat' : 'Tümünü Genişlet'}</span>
            </button>
            <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold">
              {filteredUnits.length} Ünite
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 hidden sm:inline">
              Görünüm:
            </span>
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              {COLUMN_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = colLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColLayout(opt.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon size={13} />
                    <span className="hidden sm:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Ünite Kartları Grid */}
      {filteredUnits.length === 0 ? (
        <EmptyState
          icon="📚"
          title="Bu Derse Ait Ünite Bulunamadı"
          description="Seçtiğiniz sınıf veya derse ait müfredat bilgisi henüz sisteme girilmemiş."
        />
      ) : (
        <div className={`grid ${activeGridClass} gap-4 items-start`}>
          {filteredUnits.map((u, uIdx) => {
            const det = getUnitDetails(u, uIdx);
            const unitTheme = getUnitTheme(uIdx, det.unitNum, isDark);
            const unitHasSummary = hasSummary('unit', u.id);
            const isUnitRead = isSummaryRead('unit', u.id, userId);
            const unitTopics = sortTopicsNaturally(
              topics.filter((t) => String(t.unitId) === String(u.id))
            );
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
              if (filterStatus === 'has_summary' && !topicHasSummary && !unitHasSummary) {
                return false;
              }
              if (filterStatus === 'unread' && isTopicRead) return false;
              if (filterStatus === 'completed' && !isTopicRead) return false;
              return true;
            });

            if (searchQuery || filterStatus !== 'all') {
              const unitMatchesSearch =
                searchQuery &&
                det.fullDisplayName.toLowerCase().includes(searchQuery.toLowerCase());
              const unitMatchesFilter =
                (filterStatus === 'has_summary' && unitHasSummary) ||
                (filterStatus === 'unread' && !isUnitRead) ||
                (filterStatus === 'completed' && isUnitRead);
              if (!unitMatchesSearch && !unitMatchesFilter && filteredTopicsList.length === 0) {
                return null;
              }
            }

            const totalTopicsCount = unitTopics.length;
            const readTopicsCount = unitTopics.filter((t) =>
              isSummaryRead('topic', t.id, userId)
            ).length;
            const progressPct =
              totalTopicsCount > 0
                ? Math.round((readTopicsCount / totalTopicsCount) * 100)
                : isUnitRead
                ? 100
                : 0;
            const isUnitCompleted =
              totalTopicsCount > 0 ? readTopicsCount === totalTopicsCount : isUnitRead;

            return (
              <div
                key={u.id}
                className="rounded-2xl border bg-white/95 dark:bg-slate-900/85 overflow-hidden shadow-sm transition-all"
                style={{
                  borderColor: isUnitCompleted
                    ? 'rgba(16, 185, 129, 0.45)'
                    : isDark
                    ? 'rgba(255,255,255,0.1)'
                    : unitTheme.border,
                }}
              >
                <div className="h-1.5 w-full" style={{ background: unitTheme.gradient }} />

                <div
                  onClick={() => onToggleUnit(u.id)}
                  className="p-4 cursor-pointer select-none space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className="px-2.5 py-0.5 rounded-lg text-[11px] font-black text-white"
                      style={{ background: unitTheme.gradient }}
                    >
                      {det.badgeText}
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        {totalTopicsCount} Konu
                      </span>
                      {unitHasSummary && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-extrabold"
                          style={{ color: unitTheme.color, background: unitTheme.bg }}
                        >
                          ● Özet
                        </span>
                      )}
                      {isUnitCompleted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-extrabold">
                          <Award size={11} /> Tamamlandı
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug m-0">
                    {det.cleanTitle || det.fullDisplayName}
                  </h3>

                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-slate-500 dark:text-slate-400">
                        {totalTopicsCount > 0
                          ? `${readTopicsCount} / ${totalTopicsCount} Konu Okundu`
                          : isUnitRead
                          ? 'Okundu'
                          : 'Okunmadı'}
                      </span>
                      <span style={{ color: unitTheme.color }} className="font-black">
                        %{progressPct}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${progressPct}%`,
                          background: isUnitCompleted
                            ? 'linear-gradient(90deg, #10b981, #059669)'
                            : unitTheme.gradient,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget({
                          type: 'unit',
                          id: u.id,
                          name: det.fullDisplayName,
                          unitId: u.id,
                          unitName: det.fullDisplayName,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition"
                      style={{
                        background: isUnitRead
                          ? 'rgba(16,185,129,0.12)'
                          : unitHasSummary
                          ? unitTheme.bg
                          : isDark
                          ? 'rgba(255,255,255,0.04)'
                          : '#f8fafc',
                        color: isUnitRead
                          ? '#10b981'
                          : unitHasSummary
                          ? unitTheme.color
                          : '#64748b',
                        borderColor: isUnitRead
                          ? 'rgba(16,185,129,0.4)'
                          : unitHasSummary
                          ? unitTheme.border
                          : isDark
                          ? 'rgba(255,255,255,0.1)'
                          : '#e2e8f0',
                      }}
                    >
                      {isUnitRead ? (
                        <CheckCircle2 size={13} className="text-emerald-500" />
                      ) : (
                        <BookMarked size={13} />
                      )}
                      <span>{isUnitRead ? 'Ünite Özeti (Okundu)' : 'Ünite Özeti'}</span>
                    </button>

                    <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>{isOpen ? 'Gizle' : 'Konular'}</span>
                      <ChevronDown
                        size={16}
                        className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-white/10 space-y-2 bg-slate-50/50 dark:bg-black/15">
                    {filteredTopicsList.length > 0 ? (
                      filteredTopicsList.map((t, tIdx) => {
                        const topicHasSummary = hasSummary('topic', t.id);
                        const isTopicRead = isSummaryRead('topic', t.id, userId);

                        return (
                          <div
                            key={t.id}
                            onClick={() =>
                              onSelectTarget({
                                type: 'topic',
                                id: t.id,
                                name: t.name,
                                unitId: u.id,
                                unitName: det.fullDisplayName,
                              })
                            }
                            className={`rounded-xl border p-3 cursor-pointer transition hover:shadow-sm ${
                              isTopicRead
                                ? 'border-emerald-500/35 bg-emerald-500/5'
                                : 'border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900/70 hover:border-indigo-400/50'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 mb-2">
                              <span
                                className="w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-black shrink-0"
                                style={{
                                  background: isTopicRead ? 'rgba(16,185,129,0.14)' : unitTheme.bg,
                                  color: isTopicRead ? '#059669' : unitTheme.color,
                                  borderColor: isTopicRead ? 'rgba(16,185,129,0.4)' : unitTheme.border,
                                }}
                              >
                                {isTopicRead ? <Check size={12} /> : tIdx + 1}
                              </span>
                              <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 leading-snug">
                                {t.name || `Konu ${tIdx + 1}`}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {topicHasSummary ? (
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[10px] font-black"
                                    style={{ background: unitTheme.bg, color: unitTheme.color }}
                                  >
                                    ● Özet Hazır
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                    Notlar
                                  </span>
                                )}
                                {isTopicRead && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-black">
                                    <CheckCircle2 size={10} /> Okundu
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSummaryRead('topic', t.id, userId);
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                    isTopicRead
                                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  <CheckCircle2 size={11} />
                                  <span>{isTopicRead ? 'Okundu' : 'Okudum'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectTarget({
                                      type: 'topic',
                                      id: t.id,
                                      name: t.name,
                                      unitId: u.id,
                                      unitName: det.fullDisplayName,
                                    });
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                                    topicHasSummary
                                      ? 'text-white shadow-sm'
                                      : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5'
                                  }`}
                                  style={topicHasSummary ? { background: unitTheme.gradient } : undefined}
                                >
                                  {topicHasSummary ? <BookOpen size={11} /> : <FileText size={11} />}
                                  <span>{topicHasSummary ? 'Özet' : 'İncele'}</span>
                                  <ChevronRight size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {unitTopics.length === 0
                          ? 'Bu ünitede kayıtlı konu bulunmuyor.'
                          : 'Filtreye uygun konu bulunamadı.'}
                      </div>
                    )}

                    {isUnitCompleted && totalTopicsCount > 0 && (
                      <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 flex items-center gap-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        <Sparkles size={14} className="text-emerald-500 shrink-0" />
                        <span>Tebrikler! Bu ünitedeki tüm konuları tamamladın. 🎉</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

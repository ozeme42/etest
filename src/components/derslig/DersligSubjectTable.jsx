import React from 'react';
import { BookOpen, CalendarPlus, Check, ChevronDown, ChevronRight, Clock, PlayCircle } from 'lucide-react';
import { getSuccessMeta } from '../../utils/dersligPoolHelpers';
import { getStudySourceTypeMeta } from '../../utils/curriculumCenterHelpers';

export default function DersligSubjectTable({
  tblSubj,
  rows = [],
  extraBookGroups = [],
  tblStats,
  subjSummary,
  subjSuccess,
  selectedSourceId,
  onSelectSourceId,
  isTableCollapsed,
  onToggleCollapse,
  topicStudyMetaMap = {},
  onToggleTopicStudied,
  onOpenStudyModal,
  onOpenPracticeModal,
  onOpenAddToPlanModal,
  onOpenExtraGroupModal,
  autoExpandAll = false
}) {
  const [expandedUnitIds, setExpandedUnitIds] = React.useState({});
  const toggleUnitOpen = (uid) => setExpandedUnitIds((prev) => ({ ...prev, [uid]: !prev[uid] }));
  const distinctUnitIds = React.useMemo(() => Array.from(new Set((rows || []).map((r) => r.unit?.id).filter(Boolean))), [rows]);
  const allUnitsExpanded = distinctUnitIds.length > 0 && distinctUnitIds.every((id) => Boolean(expandedUnitIds[id]));
  const toggleAllUnitsInTable = () => {
    const nextState = !allUnitsExpanded;
    const map = {};
    distinctUnitIds.forEach((id) => { map[id] = nextState; });
    setExpandedUnitIds(map);
  };
  const studiedInRows = tblStats.studiedCount;
  const solvedTopicInRows = tblStats.solvedTopicCount;
  let lastUnitId = null;

  return (
    <section
      id={`derslig-table-${tblSubj.id}`}
      className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-sm scroll-mt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/75">
        <button
          type="button"
          onClick={() => onToggleCollapse(tblSubj.id)}
          className="flex items-center gap-3 cursor-pointer text-left min-w-0 flex-1"
        >
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tblSubj.gradient} text-xl text-white shadow-xs`}>
            {tblSubj.emoji}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-base font-black text-[var(--color-text)]">
                {tblSubj.name} Tablosu
              </h2>
              <span className="rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-2 py-0.5 text-xs font-extrabold text-[var(--color-text-muted)]">
                {rows.length} Konu
              </span>
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                ✓ {tblSubj.studiedCount}/{tblSubj.totalTopics} Çalışıldı
              </span>
              {subjSummary.totalQuestions > 0 && (
                <>
                  <span className="text-xs font-bold text-[var(--color-text-muted)]">
                    · {subjSummary.solvedCount} Test ({subjSummary.totalQuestions} Soru)
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-black ${subjSuccess.badgeClass}`}>
                    %{subjSummary.successPct} {subjSuccess.label}
                  </span>
                </>
              )}
            </div>
            {subjSummary.bySource.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {subjSummary.bySource.map((src) => {
                  const isActiveSrc = selectedSourceId === src.sourceId;
                  return (
                    <span
                      key={src.sourceId}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSourceId(isActiveSrc ? 'all' : src.sourceId);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectSourceId(isActiveSrc ? 'all' : src.sourceId);
                        }
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold transition ${
                        isActiveSrc
                          ? 'border-violet-600 bg-violet-600 text-white'
                          : 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 hover:border-indigo-400'
                      }`}
                    >
                      📚 <span className="max-w-[180px] truncate">{src.sourceName}</span>
                      <span className="opacity-85">({src.solvedCount}T · %{src.successPct ?? 0})</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {!isTableCollapsed && distinctUnitIds.length > 0 && (
            <button
              type="button"
              onClick={toggleAllUnitsInTable}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20"
            >
              {allUnitsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              {allUnitsExpanded ? 'Konuları Kapat' : 'Konuları Aç'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleCollapse(tblSubj.id)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)]"
          >
            {isTableCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
            {isTableCollapsed ? 'Aç' : 'Gizle'}
          </button>
        </div>
      </div>
      {!isTableCollapsed && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)] divide-x divide-[var(--color-border)]/60">
                <th className="py-2.5 px-2 text-center w-12" title="Çalışıldı olarak tik at">Tik</th>
                <th className="py-2.5 px-2 text-center w-10">#</th>
                <th className="py-2.5 px-3 min-w-[220px]">Konu / Alt Başlık</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Test Durumu</th>
                <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Soru · D / Y</th>
                <th className="py-2.5 px-2.5 w-28 whitespace-nowrap">Başarı</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {rows.length === 0 && extraBookGroups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm font-bold text-[var(--color-text-muted)]">
                    Bu filtreye uyan alt başlık veya kitap testi bulunamadı.
                  </td>
                </tr>
              ) : (
                <>
                  {rows.map(({ theme, unit, item }, rowIdx) => {
                    const isNewUnit = unit.id !== lastUnitId;
                    lastUnitId = unit.id;

                    const isStudied = item.status === 'studied';
                    const isStudying = item.status === 'studying';
                    const tm = item.topicMetrics;
                    const comp = item.completionInfo || { state: 'no_tests', shortLabel: '—', isAllSolved: false };
                    const hasTopicSolved = tm.solvedCount > 0;
                    const successMeta = getSuccessMeta(tm.successPct);
                    const unitSummary = unit.unitSummary || { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, successPct: null, bySource: [] };
                    const unitComp = unit.unitCompletion || { total: 0, solved: 0 };
                    const isUnitOpen = autoExpandAll || Boolean(expandedUnitIds[unit.id]);

                    return (
                      <React.Fragment key={item.topicKey}>
                        {isNewUnit && (
                          <tr
                            onClick={() => toggleUnitOpen(unit.id)}
                            className="cursor-pointer bg-[var(--color-surface-hover)]/85 border-t border-[var(--color-border)] divide-x divide-[var(--color-border)]/50 hover:bg-indigo-500/[0.06]"
                          >
                            <td className="py-2.5 px-2 text-center text-xs font-black text-indigo-600 dark:text-indigo-300">
                              <span className="inline-flex items-center justify-center">
                                {isUnitOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                              </span>
                            </td>
                            <td colSpan={2} className="py-2.5 px-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs sm:text-sm font-black text-[var(--color-text)]">{unit.name}</span>
                                <span className="rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-300">
                                  {unit.unitStudiedCount}/{unit.topics.length} Tik
                                </span>
                                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                                  {isUnitOpen ? 'Gizle ▲' : `Konuları Gör (${unit.topics.length}) ▼`}
                                </span>
                                {unitSummary.bySource?.map((src) => (
                                  <span key={src.sourceId} className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-700 dark:text-sky-200">
                                    📘 {src.sourceName} ({src.solvedCount}T · %{src.successPct ?? 0})
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 whitespace-nowrap text-[11px] font-bold text-[var(--color-text-muted)]">
                              {unitComp.total > 0 ? `${unitComp.solved}/${unitComp.total} Bölüm Testi` : unitSummary.solvedCount > 0 ? `${unitSummary.solvedCount} Test` : '—'}
                            </td>
                            <td className="py-2 px-2.5 text-center whitespace-nowrap text-xs font-black">
                              {unitSummary.totalQuestions > 0 ? (
                                <span>
                                  <span className="text-[var(--color-text)]">{unitSummary.totalQuestions}S</span>{' · '}
                                  <span className="text-emerald-600 dark:text-emerald-300">{unitSummary.correct}D</span>{' / '}
                                  <span className="text-rose-500">{unitSummary.wrong}Y</span>
                                </span>
                              ) : '—'}
                            </td>
                            <td className="py-2 px-2.5 whitespace-nowrap">
                              {unitSummary.successPct !== null ? (
                                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${getSuccessMeta(unitSummary.successPct).badgeClass}`}>
                                  %{unitSummary.successPct}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              {unit.unitTestPoolCount > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); onOpenPracticeModal(tblSubj, theme, unit, '', null); }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/12 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-200 hover:bg-sky-500/20"
                                >
                                  <PlayCircle size={12} /> Bölüm Testleri
                                </button>
                              )}
                            </td>
                          </tr>
                        )}
                        {isUnitOpen && (
                        <tr
                          className={`transition-colors divide-x divide-[var(--color-border)]/50 hover:bg-indigo-500/[0.04] ${
                            isStudied ? 'bg-emerald-500/[0.04]' : 'even:bg-[var(--color-bg)]/35'
                          }`}
                        >
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleTopicStudied(item.topicKey, isStudied ? null : 'studied')}
                              aria-label={isStudied ? `${item.topicName} tikini kaldır` : `${item.topicName} çalışıldı olarak tik at`}
                              title={isStudied ? 'Çalışıldı — tiki kaldırmak için tıkla' : isStudying ? 'Çalışılıyor — tamamlamak için tik at' : 'Çalışıldı olarak tik at'}
                              className={`mx-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border-2 transition-all ${
                                isStudied
                                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-2xs hover:bg-emerald-600'
                                  : isStudying
                                  ? 'border-amber-500 bg-amber-500/20 text-amber-600 hover:bg-amber-500 hover:text-white'
                                  : 'border-slate-300 dark:border-slate-600 bg-[var(--color-surface)] text-transparent hover:border-emerald-500 hover:bg-emerald-500/10'
                              }`}
                            >
                              {isStudied ? <Check size={14} strokeWidth={3} /> : isStudying ? <Clock size={12} /> : <Check size={13} />}
                            </button>
                          </td>
                          <td className="py-2 px-2 text-center font-bold text-[var(--color-text-muted)] tabular-nums">
                            {rowIdx + 1}
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`font-bold text-xs sm:text-sm leading-snug ${isStudied ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--color-text)]'}`}>
                                {item.topicName}
                              </span>
                              {item.matches.exactTests.length > 0 && (
                                <span className="rounded bg-indigo-500/12 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300">
                                  {item.matches.exactTests.length} Test
                                </span>
                              )}
                              {topicStudyMetaMap[item.topicKey]?.sourceType && (
                                <span className="rounded bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] max-w-[150px] truncate">
                                  {getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).emoji}{' '}
                                  {topicStudyMetaMap[item.topicKey].sourceLabel || getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).label}
                                </span>
                              )}
                            </div>
                            {tm.bySource.length > 0 && (
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                {tm.bySource.map((src) => (
                                  <span key={src.sourceId} className="inline-flex items-center gap-1 rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-200">
                                    📘 <span className="max-w-[160px] truncate">{src.sourceName}</span> ({src.correct}D/{src.wrong}Y)
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {hasTopicSolved ? (
                              <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${comp.isAllSolved ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'}`}>
                                ✓ {tm.solvedCount} Test{comp.state !== 'no_tests' && comp.shortLabel ? ` · ${comp.shortLabel}` : ''}
                              </span>
                            ) : item.matches.exactTests.length > 0 ? (
                              <span className="inline-flex items-center rounded-lg bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                                {item.matches.exactTests.length} Bekliyor
                              </span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-center whitespace-nowrap tabular-nums">
                            {hasTopicSolved ? (
                              <span className="inline-flex items-center gap-1 font-black">
                                <span className="text-[var(--color-text)]">{tm.totalQuestions}S</span>
                                <span className="text-[var(--color-text-muted)]">·</span>
                                <span className="text-emerald-600 dark:text-emerald-300">{tm.correct}D</span>
                                <span className="text-rose-500">{tm.wrong}Y{tm.blank > 0 ? `+${tm.blank}B` : ''}</span>
                              </span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5">
                            {hasTopicSolved && tm.successPct !== null ? (
                              <div className="flex flex-col gap-1">
                                <span className={`w-fit rounded-md px-1.5 py-0.5 text-[10px] font-black whitespace-nowrap ${successMeta.badgeClass}`}>
                                  %{tm.successPct} {successMeta.label}
                                </span>
                                <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-hover)] overflow-hidden">
                                  <div className={`h-full rounded-full ${successMeta.barClass}`} style={{ width: `${Math.min(100, Math.max(4, tm.successPct))}%` }} />
                                </div>
                              </div>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">—</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenStudyModal(tblSubj, theme, unit, item.topicName, item.topicKey, item.status)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20"
                              >
                                <BookOpen size={12} /> Kaynak
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenAddToPlanModal(tblSubj, theme, unit, item.topicName, item.topicKey)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-violet-500/35 bg-violet-500/10 px-2 py-1 text-[11px] font-extrabold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
                              >
                                <CalendarPlus size={12} /> Plan
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenPracticeModal(tblSubj, theme, unit, item.topicName, item.topicKey)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:brightness-110"
                              >
                                <PlayCircle size={12} /> {hasTopicSolved ? 'İncele' : 'Çöz'}
                              </button>
                            </div>
                          </td>
                        </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {extraBookGroups.length > 0 && (
                    <>
                      <tr className="bg-violet-500/[0.08] border-t-2 border-violet-500/25">
                        <td colSpan={7} className="py-2 px-3 text-xs font-black text-violet-700 dark:text-violet-300">
                          📘 Fasikül &amp; Kitap Ünite Testleri ({extraBookGroups.length} Grup)
                        </td>
                      </tr>
                      {extraBookGroups.map((eg, egIdx) => {
                        const egMeta = getSuccessMeta(eg.metrics.successPct);
                        const isAllEgSolved = eg.totalTests > 0 && eg.remainingTests === 0;
                        return (
                          <tr key={eg.id} className="bg-violet-500/[0.02] divide-x divide-[var(--color-border)]/50 hover:bg-[var(--color-surface-hover)]/60">
                            <td className="py-2 px-2 text-center font-black text-violet-500">—</td>
                            <td className="py-2 px-2 text-center font-black text-violet-500">F{egIdx + 1}</td>
                            <td className="py-2 px-3">
                              <div className="font-bold text-[var(--color-text)] text-xs sm:text-sm leading-snug">{eg.unitLabel}</div>
                              <div className="mt-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">📘 {eg.sourceName}</div>
                            </td>
                            <td className="py-2 px-2.5 whitespace-nowrap">
                              <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${isAllEgSolved ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : eg.solvedTests > 0 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'}`}>
                                {isAllEgSolved ? `✓ Tümü (${eg.solvedTests}/${eg.totalTests})` : `${eg.solvedTests}/${eg.totalTests} Test`}
                              </span>
                            </td>
                            <td className="py-2 px-2.5 text-center whitespace-nowrap tabular-nums">
                              {eg.metrics.totalQuestions > 0 ? (
                                <span className="inline-flex items-center gap-1 font-black">
                                  <span className="text-[var(--color-text)]">{eg.metrics.totalQuestions}S</span>
                                  <span className="text-[var(--color-text-muted)]">·</span>
                                  <span className="text-emerald-600 dark:text-emerald-300">{eg.metrics.correct}D</span>
                                  <span className="text-rose-500">{eg.metrics.wrong}Y{eg.metrics.blank > 0 ? `+${eg.metrics.blank}B` : ''}</span>
                                </span>
                              ) : '—'}
                            </td>
                            <td className="py-2 px-2.5 whitespace-nowrap">
                              {eg.metrics.successPct !== null ? (
                                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${egMeta.badgeClass}`}>%{eg.metrics.successPct} {egMeta.label}</span>
                              ) : '—'}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              {eg.tests.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onOpenExtraGroupModal(tblSubj, eg)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:brightness-110"
                                >
                                  <PlayCircle size={12} /> {eg.solvedTests > 0 ? 'İncele / Çöz' : 'Çöz'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  )}
                </>
              )}
            </tbody>
            {(rows.length > 0 || extraBookGroups.length > 0) && (
              <tfoot>
                <tr className="border-t-2 border-[var(--color-border)] bg-[var(--color-surface-hover)]/90 font-black text-xs divide-x divide-[var(--color-border)]/60">
                  <td className="py-2.5 px-2 text-center text-emerald-600 dark:text-emerald-300">✓</td>
                  <td className="py-2.5 px-2 text-center">—</td>
                  <td className="py-2.5 px-3 text-[var(--color-text)]">{tblSubj.name} Toplam ({studiedInRows}/{rows.length} Çalışıldı)</td>
                  <td className="py-2.5 px-2.5 text-indigo-600 dark:text-indigo-300 whitespace-nowrap">{subjSummary.solvedCount} Test · {solvedTopicInRows} Konu</td>
                  <td className="py-2.5 px-2.5 text-center whitespace-nowrap tabular-nums">
                    <span>{subjSummary.totalQuestions}S</span>{' · '}
                    <span className="text-emerald-600 dark:text-emerald-300">{subjSummary.correct}D</span>{' / '}
                    <span className="text-rose-500">{subjSummary.wrong}Y{subjSummary.blank > 0 ? `+${subjSummary.blank}B` : ''}</span>
                  </td>
                  <td className="py-2.5 px-2.5 whitespace-nowrap">
                    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${subjSuccess.badgeClass}`}>
                      {subjSummary.successPct !== null ? `%${subjSummary.successPct} ${subjSuccess.label}` : '—'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}
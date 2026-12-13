import React from 'react';
import {
  BookOpen,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  Layers,
  PlayCircle,
  Sparkles,
  Star,
  Target
} from 'lucide-react';
import { getSuccessMeta } from '../../utils/dersligPoolHelpers';
import { getStudySourceTypeMeta } from '../../utils/curriculumCenterHelpers';
import { computeTopicQuestMeta } from '../../utils/questProgressionHelpers';

function StarRatingPips({ stars = 0 }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`${stars}/3 Yıldız`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          size={11}
          className={
            n <= stars
              ? 'fill-amber-400 text-amber-400'
              : 'text-slate-300 dark:text-slate-600'
          }
        />
      ))}
    </span>
  );
}

/**
 * Clean, game-inspired step-by-step level progression map for a subject's themes, units (stages),
 * and subtopics (steps).
 */
export default function QuestSubjectStageMap({
  visibleThemes = [],
  currentSubject,
  expandedUnits = {},
  searchNorm = '',
  topicStudyMetaMap = {},
  onToggleUnit,
  onOpenUnitTopic,
  onToggleTopicStudied,
  onOpenStudyModal,
  onOpenPracticeModal,
  onOpenAddToPlanModal
}) {
  // Flatten visible units once to number Stages sequentially (Aşama 1, 2, 3...)
  // and detect the very first non-mastered unit as the Active Stage!
  let globalStageCounter = 0;
  let firstActiveUnitId = null;

  visibleThemes.forEach((theme) => {
    (theme.units || []).forEach((unit) => {
      if (firstActiveUnitId) return;
      const doneCnt = (unit.enrichedTopics || []).filter((t) => computeTopicQuestMeta(t).isCompleted).length;
      if ((unit.enrichedTopics || []).length > 0 && doneCnt < unit.enrichedTopics.length) {
        firstActiveUnitId = unit.id;
      }
    });
  });

  return (
    <div className="flex flex-col gap-6">
      {visibleThemes.map((theme) => (
        <section key={theme.id} className="flex flex-col gap-3">
          {/* Theme Banner */}
          <div className="flex items-center gap-2.5 px-1">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${currentSubject.gradient} text-white shadow-xs`}>
              <Layers size={14} />
            </span>
            <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
              {theme.name}
            </h2>
          </div>

          {/* Connected Vertical Stage Spine */}
          <div className="relative flex flex-col gap-3.5 pl-0 sm:pl-3">
            {theme.units.map((unit, uIdx) => {
              globalStageCounter += 1;
              const stageNo = globalStageCounter;
              const isOpen = Boolean(searchNorm) || expandedUnits[unit.id] === true;
              const topicsList = unit.enrichedTopics || [];
              const completedInUnit = topicsList.filter((t) => computeTopicQuestMeta(t).isCompleted).length;
              const starsInUnit = topicsList.reduce((acc, t) => acc + computeTopicQuestMeta(t).stars, 0);
              const maxStarsInUnit = topicsList.length * 3;
              const unitPct = topicsList.length > 0 ? Math.round((completedInUnit / topicsList.length) * 100) : 0;

              const isMastered = topicsList.length > 0 && completedInUnit === topicsList.length;
              const isActiveStage = !isMastered && unit.id === firstActiveUnitId;
              const firstActiveTopicIdx = topicsList.findIndex((t) => !computeTopicQuestMeta(t).isCompleted);

              const unitSummary = unit.unitSummary || { totalQuestions: 0, correct: 0, wrong: 0, successPct: null };
              const unitTestCount = topicsList.reduce(
                (acc, t) => acc + (t.matches?.exactTests?.length || 0),
                0
              ) + (unit.unitTestPoolCount || 0);

              const isLastInTheme = uIdx === theme.units.length - 1;

              return (
                <div
                  key={unit.id}
                  id={`derslig-unit-${unit.id}`}
                  className="relative flex items-stretch gap-3 scroll-mt-4"
                >
                  {/* Left Stage Node + Vertical Connector */}
                  <div className="hidden sm:flex flex-col items-center shrink-0 w-10 pt-3">
                    <button
                      type="button"
                      onClick={() => onToggleUnit(unit.id)}
                      title={`Aşama ${stageNo}: ${unit.name}`}
                      className={`relative z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl text-xs font-black transition-all shadow-sm ${
                        isMastered
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white ring-4 ring-emerald-500/15'
                          : isActiveStage
                          ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white ring-4 ring-indigo-500/25 scale-105'
                          : 'border-2 border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {isMastered ? <Crown size={17} /> : isActiveStage ? <Target size={17} /> : String(stageNo).padStart(2, '0')}
                    </button>
                    {!isLastInTheme && (
                      <div
                        className={`mt-1.5 w-0.5 flex-1 rounded-full ${
                          isMastered ? 'bg-emerald-500/45' : 'bg-[var(--color-border)]'
                        }`}
                      />
                    )}
                  </div>

                  {/* Stage Card */}
                  <div
                    className={`flex-1 min-w-0 rounded-3xl border overflow-hidden transition-all ${
                      isMastered
                        ? 'border-emerald-500/40 bg-[var(--color-surface)] shadow-xs'
                        : isActiveStage
                        ? 'border-indigo-500/50 bg-[var(--color-surface)] shadow-md ring-1 ring-indigo-500/15'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs hover:border-indigo-400/50'
                    }`}
                  >
                    {/* Stage Card Header */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 ${
                        isActiveStage
                          ? 'bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-transparent'
                          : isMastered
                          ? 'bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent'
                          : 'bg-[var(--color-surface-hover)]/50'
                      } ${isOpen || topicsList.length > 0 ? 'border-b border-[var(--color-border)]' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleUnit(unit.id)}
                        className="flex flex-1 cursor-pointer items-center gap-2.5 text-left min-w-0"
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition ${
                            isActiveStage
                              ? 'bg-indigo-600 text-white'
                              : isMastered
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                          }`}
                        >
                          {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-lg px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                isMastered
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : isActiveStage
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-muted)]'
                              }`}
                            >
                              {isMastered ? `✓ Aşama ${stageNo} · Tamam` : isActiveStage ? `🎯 Aşama ${stageNo} · Aktif` : `Aşama ${stageNo}`}
                            </span>
                            <h3 className="m-0 truncate text-sm sm:text-base font-black text-[var(--color-text)]">
                              {unit.name}
                            </h3>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} /> {unit.hours} Saat
                            </span>
                            <span className={completedInUnit > 0 ? 'text-emerald-600 dark:text-emerald-300 font-extrabold' : ''}>
                              {completedInUnit}/{topicsList.length} Adım (%{unitPct})
                            </span>
                            {starsInUnit > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                                ⭐ {starsInUnit}/{maxStarsInUnit}
                              </span>
                            )}
                            {unitSummary.totalQuestions > 0 && (
                              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${getSuccessMeta(unitSummary.successPct).badgeClass}`}>
                                %{unitSummary.successPct ?? 0} Test Başarısı
                              </span>
                            )}
                          </div>

                          {/* Sleek Progress Bar */}
                          <div className="mt-1.5 h-1.5 w-full max-w-sm rounded-full bg-[var(--color-border)] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isMastered
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                  : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400'
                              }`}
                              style={{ width: `${unitPct}%` }}
                            />
                          </div>
                        </div>
                      </button>

                      {/* Clean Stage Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenStudyModal(currentSubject, theme, unit, '', null, 'pending')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                          title="Bölüme YouTube / EBA / Konu Kitabı kaynağı ekle"
                        >
                          <BookOpen size={13} /> Kaynaklar
                        </button>
                        {unitTestCount > 0 && (
                          <button
                            type="button"
                            onClick={() => onOpenPracticeModal(currentSubject, theme, unit, '', null)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                          >
                            <PlayCircle size={13} /> Testler ({unitTestCount})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAddToPlanModal(currentSubject, theme, unit, '', null)}
                          className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 p-1.5 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
                          title="Bölümü Çalışma Planına Ekle"
                        >
                          <CalendarPlus size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Compact Interactive Step-Dot Track (replaces cluttered text chip walls when closed!) */}
                    {topicsList.length > 0 && (
                      <div
                        className={`px-4 sm:px-5 py-2.5 bg-[var(--color-bg)]/35 flex flex-wrap items-center gap-1.5 ${
                          isOpen ? 'border-b border-[var(--color-border)]' : ''
                        }`}
                      >
                        <span className="text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)] mr-1">
                          Adımlar:
                        </span>
                        {topicsList.map((item, idx) => {
                          const qm = computeTopicQuestMeta(item);
                          const isCurrentStep = idx === firstActiveTopicIdx && isActiveStage;
                          const tm = item.topicMetrics || { solvedCount: 0, successPct: null };

                          return (
                            <button
                              key={item.topicKey}
                              type="button"
                              onClick={() => onOpenUnitTopic(unit.id, item.topicKey)}
                              title={`Adım ${idx + 1}: ${item.topicName}${
                                qm.needsRemedial
                                  ? ` · ⚠️ %${tm.successPct} Telafi Önerilir`
                                  : qm.isCompleted
                                  ? ' · ✓ Tamamlandı'
                                  : ' · Henüz çalışılmadı'
                              }`}
                              className={`group inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-extrabold transition ${
                                qm.needsRemedial
                                  ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-300'
                                  : qm.isCompleted
                                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                  : isCurrentStep
                                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                              }`}
                            >
                              <span className="font-black">
                                {qm.isCompleted && !qm.needsRemedial ? '✓' : idx + 1}
                              </span>
                              <span className="max-w-[130px] truncate hidden md:inline">
                                {item.topicName}
                              </span>
                              {qm.stars > 0 && (
                                <span className="text-[9px] text-amber-500">
                                  {'★'.repeat(qm.stars)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                        {!isOpen && (
                          <button
                            type="button"
                            onClick={() => onToggleUnit(unit.id)}
                            className="ml-auto cursor-pointer text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 hover:underline"
                          >
                            Tüm Adımları Aç ▼
                          </button>
                        )}
                      </div>
                    )}

                    {/* Expanded Connected Quest Steps */}
                    {isOpen && (
                      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 bg-[var(--color-bg)]/20">
                        {topicsList.map((item, idx) => {
                          const isStudied = item.status === 'studied';
                          const isStudying = item.status === 'studying';
                          const tm = item.topicMetrics || { solvedCount: 0, successPct: null };
                          const hasSolved = tm.solvedCount > 0;
                          const qm = computeTopicQuestMeta(item);
                          const isNextStep = idx === firstActiveTopicIdx;
                          const studyMeta = topicStudyMetaMap[item.topicKey];

                          return (
                            <div
                              key={item.topicKey}
                              id={`topic-row-${item.topicKey}`}
                              className={`relative flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border p-3 sm:p-3.5 transition ${
                                qm.needsRemedial
                                  ? 'border-rose-500/40 bg-rose-500/[0.04]'
                                  : isStudied
                                  ? 'border-emerald-500/35 bg-emerald-500/[0.05]'
                                  : isNextStep
                                  ? 'border-indigo-500/50 bg-indigo-500/[0.06] ring-1 ring-indigo-500/20'
                                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/50'
                              }`}
                            >
                              <div className="flex items-start sm:items-center gap-3 min-w-0">
                                {/* Interactive Step Circle */}
                                <button
                                  type="button"
                                  onClick={() => onToggleTopicStudied(item.topicKey, isStudied ? null : 'studied', item.topicName)}
                                  title={isStudied ? 'Tamamlandı işaretini kaldır' : 'Adımı tamamlandı olarak işaretle (+20 XP)'}
                                  className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-xs font-black transition shadow-xs ${
                                    isStudied
                                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                                      : isStudying
                                      ? 'bg-amber-500 text-white'
                                      : isNextStep
                                      ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white ring-2 ring-indigo-500/30'
                                      : 'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:border-emerald-500'
                                  }`}
                                >
                                  {isStudied ? <Check size={16} /> : isStudying ? <Clock size={15} /> : idx + 1}
                                </button>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {isNextStep && !isStudied && (
                                      <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-600 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                                        <Sparkles size={9} /> Sıradaki Adım
                                      </span>
                                    )}
                                    <span className="text-xs sm:text-sm font-black text-[var(--color-text)]">
                                      {item.topicName}
                                    </span>
                                    <StarRatingPips stars={qm.stars} />
                                    {qm.xp > 0 && (
                                      <span className="rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                                        +{qm.xp} XP
                                      </span>
                                    )}
                                  </div>

                                  {/* Clean 2-Stage Mini Status Line */}
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                    {isStudied ? (
                                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                                        ① Çalışıldı
                                        {studyMeta?.sourceType
                                          ? ` · ${getStudySourceTypeMeta(studyMeta.sourceType).emoji} ${
                                              studyMeta.sourceLabel || getStudySourceTypeMeta(studyMeta.sourceType).label
                                            }`
                                          : ''}
                                      </span>
                                    ) : isStudying ? (
                                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300">
                                        ① Çalışılıyor
                                      </span>
                                    ) : (
                                      <span className="rounded-md bg-[var(--color-surface-hover)] px-2 py-0.5 text-[var(--color-text-muted)]">
                                        ① Kaynaktan Çalış
                                      </span>
                                    )}

                                    {hasSolved ? (
                                      <span className={`rounded-md px-2 py-0.5 font-black ${getSuccessMeta(tm.successPct).badgeClass}`}>
                                        ② {tm.totalQuestions}S ({tm.correct}D/{tm.wrong}Y · %{tm.successPct ?? 0})
                                      </span>
                                    ) : item.matches.exactTests.length > 0 ? (
                                      <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 text-indigo-600 dark:text-indigo-300">
                                        ② 🎯 {item.matches.exactTests.length} Hazır Test
                                      </span>
                                    ) : item.matches.unitTests.length > 0 ? (
                                      <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-sky-600 dark:text-sky-300">
                                        ② 📚 {item.matches.unitTests.length} Bölüm Testi
                                      </span>
                                    ) : null}

                                    {tm.bySource?.map((src) => (
                                      <span
                                        key={src.sourceId}
                                        className="rounded-md border border-indigo-500/20 bg-indigo-500/8 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-200"
                                      >
                                        📘 {src.sourceName} ({src.correct}D/{src.wrong}Y)
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Compact Action Controls */}
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0 justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenStudyModal(currentSubject, theme, unit, item.topicName, item.topicKey, item.status)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                                >
                                  <BookOpen size={12} /> Kaynak
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onToggleTopicStudied(item.topicKey, isStudied ? null : 'studied', item.topicName)}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                                    isStudied
                                      ? 'border-emerald-500 bg-emerald-500 text-white'
                                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-emerald-500 hover:text-emerald-500'
                                  }`}
                                >
                                  <Check size={12} /> {isStudied ? 'Tamam' : 'Çalıştım'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPracticeModal(currentSubject, theme, unit, item.topicName, item.topicKey)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                                >
                                  <PlayCircle size={13} /> Test Çöz{item.readyCount > 0 ? ` (${item.readyCount})` : ''}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenAddToPlanModal(currentSubject, theme, unit, item.topicName, item.topicKey, qm.needsRemedial)
                                  }
                                  title={qm.needsRemedial ? 'Telafi Planına Ekle' : 'Çalışma Planına Ekle'}
                                  className={`inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition ${
                                    qm.needsRemedial
                                      ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
                                      : 'border-violet-500/35 bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20'
                                  }`}
                                >
                                  <CalendarPlus size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

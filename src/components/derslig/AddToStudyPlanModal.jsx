import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarPlus,
  ExternalLink,
  Check,
  Library,
  Calendar,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Modal from '../ui/Modal';

import { dayKeyFromYMD, enumerateDatesYMD } from '../../utils/dersligPoolHelpers';

const TR_DAY_KEYS = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
const TR_DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

function toYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(ymd, daysToAdd = 0) {
  if (!ymd) return toYMD(new Date());
  const [y, m, d] = String(ymd).split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(y, m - 1, d + daysToAdd, 12, 0, 0);
  return toYMD(dt);
}

function formatShortTrDate(ymd) {
  if (!ymd) return '';
  const [, m, d] = String(ymd).split('-');
  if (!m || !d) return ymd;
  return `${d}.${m}`;
}

function getQuickDateOptions() {
  const list = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, 12, 0, 0);
    const ymd = toYMD(dt);
    const dayIdx = dt.getDay();
    const label =
      i === 0
        ? 'Bugün'
        : i === 1
        ? 'Yarın'
        : `${dt.getDate()}.${dt.getMonth() + 1} ${TR_DAY_KEYS[dayIdx]}`;
    list.push({
      ymd,
      dayKey: TR_DAY_KEYS[dayIdx],
      dayName: TR_DAY_NAMES[dayIdx],
      label
    });
  }
  return list;
}

/**
 * Modal allowing student / teacher to add both:
 * 1) Derslig Konu Çalışması (with direct unit link), and
 * 2) Practice tests / question goals from ONE or MULTIPLE selected Soru Bankaları
 * straight into the student's Çalışma Planı (coachingProfile.weeklyProgram).
 */
export default function AddToStudyPlanModal({
  isOpen,
  onClose,
  target, // { subject, theme, unit, topicName, topicKey, allMatches, remedialMode? }
  subjectSources = [], // active grade sources for this subject
  studyResources = [], // Derslig / YouTube / EBA / Konu Kitabı / Ders Özeti
  initialSelectedSourceId = 'all',
  studentName = '',
  getSolvedForTest,
  onConfirmAdd,
  onGoToProgram
}) {
  const quickDates = useMemo(() => getQuickDateOptions(), []);
  const [startYMD, setStartYMD] = useState(() => quickDates[0]?.ymd || toYMD(new Date()));
  const [endYMD, setEndYMD] = useState(() => quickDates[0]?.ymd || toYMD(new Date()));
  const [includeStudyTask, setIncludeStudyTask] = useState(true);
  const [selectedStudyResId, setSelectedStudyResId] = useState('');
  const [selectedTopicNames, setSelectedTopicNames] = useState([]);
  const [selectedSourceIds, setSelectedSourceIds] = useState([]);
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [manualGoalQuestions, setManualGoalQuestions] = useState(20);
  const [isSaving, setIsSaving] = useState(false);

  const isRemedial = Boolean(target?.remedialMode);

  const isUnitPlan = Boolean(
    target && !target.topicName && Array.isArray(target.unit?.enrichedTopics) && target.unit.enrichedTopics.length > 0
  );
  const unitEnrichedTopics = useMemo(
    () => (isUnitPlan ? target?.unit?.enrichedTopics || [] : []),
    [isUnitPlan, target]
  );

  // Tests from all sources matching this topic / unit
  const allCandidateTests = useMemo(() => {
    if (!target?.allMatches) return [];
    const { exactTests = [], unitTests = [] } = target.allMatches;
    const seen = new Set();
    const out = [];
    [...exactTests.map((t) => ({ ...t, matchTier: 'exact' })), ...unitTests.map((t) => ({ ...t, matchTier: 'unit' }))].forEach((t) => {
      const k = `${t.kind}_${t.id}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push(t);
    });
    return out;
  }, [target]);

  // Reset modal defaults cleanly when opening a new topic or unit
  useEffect(() => {
    if (!isOpen || !target) return;
    const baseStart = target.suggestedYMD || quickDates[0]?.ymd || toYMD(new Date());
    const unitMode = !target.topicName && Array.isArray(target.unit?.enrichedTopics) && target.unit.enrichedTopics.length > 0;
    const defaultSpanDays = unitMode ? Math.min(4, Math.max(1, target.unit.enrichedTopics.length - 1)) : 0;
    const resolvedEnd = target.suggestedEndYMD && target.suggestedEndYMD >= baseStart
      ? target.suggestedEndYMD
      : defaultSpanDays > 0
      ? addDaysYMD(baseStart, defaultSpanDays)
      : baseStart;
    setStartYMD(baseStart);
    setEndYMD(resolvedEnd);
    setIncludeStudyTask(true);
    setSelectedStudyResId(studyResources[0]?.id || '');

    if (unitMode) {
      const unstudied = target.unit.enrichedTopics
        .filter((t) => t.status !== 'studied')
        .map((t) => t.topicName);
      setSelectedTopicNames(
        unstudied.length > 0 ? unstudied : target.unit.enrichedTopics.map((t) => t.topicName)
      );
    } else {
      setSelectedTopicNames([]);
    }

    // Pre-select active bookshelf source if one is chosen, otherwise sources that have matching tests
    const exactSourceIds = Array.from(
      new Set(allCandidateTests.filter((t) => t.matchTier === 'exact').map((t) => t.sourceId))
    );
    const anyMatchSourceIds = Array.from(new Set(allCandidateTests.map((t) => t.sourceId)));
    let initSources = [];
    if (initialSelectedSourceId && initialSelectedSourceId !== 'all') {
      initSources = [initialSelectedSourceId];
    } else if (exactSourceIds.length > 0) {
      initSources = exactSourceIds;
    } else if (unitMode && anyMatchSourceIds.length > 0) {
      initSources = anyMatchSourceIds;
    } else if (subjectSources.length > 0) {
      initSources = [subjectSources[0].sourceId];
    }
    setSelectedSourceIds(initSources);

    // Pre-select unsolved tests across selected sources
    const autoTests = [];
    const maxAutoPerSource = unitMode ? 5 : 2;
    initSources.forEach((srcId) => {
      const srcTests = allCandidateTests.filter((t) => t.sourceId === srcId);
      const unsolvedExact = srcTests.filter((t) => t.matchTier === 'exact' && !getSolvedForTest?.(t.id));
      const pool = unsolvedExact.length > 0 ? unsolvedExact : srcTests.filter((t) => !getSolvedForTest?.(t.id));
      pool.slice(0, maxAutoPerSource).forEach((t) => autoTests.push(String(t.id)));
    });
    setSelectedTestIds(autoTests);
  }, [isOpen, target, initialSelectedSourceId, allCandidateTests, subjectSources, studyResources, getSolvedForTest, quickDates]);

  const dayDates = useMemo(() => enumerateDatesYMD(startYMD, endYMD), [startYMD, endYMD]);

  if (!target) return null;

  const toggleTopicName = (name) => {
    setSelectedTopicNames((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const toggleSource = (srcId) => {
    setSelectedSourceIds((prev) => {
      const exists = prev.includes(srcId);
      if (exists) {
        const next = prev.filter((id) => id !== srcId);
        // Remove tests belonging to unchecked source
        const remainingIds = new Set(next);
        setSelectedTestIds((tPrev) =>
          tPrev.filter((tid) => {
            const tObj = allCandidateTests.find((c) => String(c.id) === String(tid));
            return tObj ? remainingIds.has(tObj.sourceId) : false;
          })
        );
        return next;
      }
      // Newly checked source: auto-pick its first unsolved exact/unit test
      const srcTests = allCandidateTests.filter((t) => t.sourceId === srcId);
      const pick =
        srcTests.find((t) => t.matchTier === 'exact' && !getSolvedForTest?.(t.id)) ||
        srcTests.find((t) => !getSolvedForTest?.(t.id));
      if (pick) {
        setSelectedTestIds((tPrev) => (tPrev.includes(String(pick.id)) ? tPrev : [...tPrev, String(pick.id)]));
      }
      return [...prev, srcId];
    });
  };

  const toggleTest = (testId) => {
    const idStr = String(testId);
    setSelectedTestIds((prev) => (prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]));
  };

  const visibleTestsForSelectedSources = allCandidateTests.filter((t) => selectedSourceIds.includes(t.sourceId));

  // Sources checked by user that currently have NO matching digital/book tests checked -> get manual goal tasks
  const sourcesWithoutCheckedTests = subjectSources.filter(
    (src) =>
      selectedSourceIds.includes(src.sourceId) &&
      !visibleTestsForSelectedSources.some(
        (t) => t.sourceId === src.sourceId && selectedTestIds.includes(String(t.id))
      )
  );

  const selectedTestsCount = visibleTestsForSelectedSources.filter((t) => selectedTestIds.includes(String(t.id))).length;
  const studyTaskCount = !includeStudyTask ? 0 : isUnitPlan ? selectedTopicNames.length : 1;
  const practiceTaskCount = selectedTestsCount + sourcesWithoutCheckedTests.length;
  const totalTasksToCreate = studyTaskCount + practiceTaskCount;

  const handleStartChange = (newStart) => {
    if (!newStart) return;
    setStartYMD(newStart);
    if (endYMD < newStart) setEndYMD(newStart);
  };

  const handleSave = async () => {
    if (totalTasksToCreate === 0 || isSaving) return;
    setIsSaving(true);
    try {
      const effectiveEnd = endYMD < startYMD ? startYMD : endYMD;
      const targetDayKey = dayKeyFromYMD(startYMD);
      const selectedTests = visibleTestsForSelectedSources.filter((t) => selectedTestIds.includes(String(t.id)));
      const preferredStudySource =
        studyResources.find((r) => String(r.id) === String(selectedStudyResId)) || studyResources[0] || null;
      await onConfirmAdd({
        target,
        startYMD,
        endYMD: effectiveEnd,
        selectedYMD: startYMD,
        targetDayKey,
        selectedTopics: isUnitPlan ? selectedTopicNames : [],
        includeStudyTask,
        preferredStudySource,
        remedialMode: isRemedial,
        selectedTests,
        manualSources: sourcesWithoutCheckedTests,
        manualGoalQuestions
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const effectiveEnd = endYMD < startYMD ? startYMD : endYMD;
  const spanDaysCount = dayDates.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isRemedial
          ? '🎯 Ek Çalışma & Tekrar Planına Ekle'
          : isUnitPlan
          ? 'Bölümü Çalışma Planına Ekle'
          : 'Çalışma Planına Ekle'
      }
      subtitle={`${target.subject.name} • ${target.unit.name}${studentName ? ` · 👤 ${studentName}` : ''}`}
      icon={CalendarPlus}
      iconGradient="from-indigo-500 to-emerald-500"
      maxWidth="max-w-2xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="text-xs font-extrabold text-[var(--color-text-muted)]">
            {totalTasksToCreate > 0 ? (
              <span>
                Plana eklenecek: <strong className="text-[var(--color-text)]">{totalTasksToCreate} görev</strong>
                {' ('}
                {studyTaskCount > 0 ? `${studyTaskCount} Konu` : ''}
                {practiceTaskCount > 0
                  ? `${studyTaskCount > 0 ? ' + ' : ''}${practiceTaskCount} Test/Kaynak`
                  : ''}
                {spanDaysCount > 1 ? ` · ${spanDaysCount} güne dağıtılacak` : ''}
                {')'}
              </span>
            ) : (
              <span className="text-rose-500">En az 1 konu veya soru bankası seçin</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-bold text-[var(--color-text)]"
            >
              İptal
            </button>
            <button
              type="button"
              disabled={totalTasksToCreate === 0 || isSaving}
              onClick={handleSave}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
            >
              <CalendarPlus size={14} /> {isSaving ? 'Ekleniyor...' : 'Çalışma Planına Ekle'}
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Selected Bölüm / Alt Başlık Summary */}
        <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/8 p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              {isUnitPlan ? `Seçili Bölüm (${unitEnrichedTopics.length} Alt Başlık)` : 'Seçili Alt Başlık'}
            </div>
            <div className="text-sm font-black text-[var(--color-text)] truncate">
              {target.topicName || target.unit.name}
            </div>
          </div>
          {onGoToProgram && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToProgram();
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300"
            >
              Plana Git <ArrowRight size={12} />
            </button>
          )}
        </div>

        {/* Date Range Picker: Başlangıç & Bitiş Tarihi */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)]/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-black text-[var(--color-text)]">
              <Calendar size={14} className="text-indigo-500" /> Başlangıç &amp; Bitiş Tarihi
            </label>
            <span className="rounded-lg bg-indigo-500/12 px-2 py-0.5 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
              {formatShortTrDate(startYMD)}
              {effectiveEnd !== startYMD ? ` → ${formatShortTrDate(effectiveEnd)} (${spanDaysCount} Gün)` : ' (Tek Gün)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                Başlangıç Tarihi
              </span>
              <input
                type="date"
                value={startYMD}
                onChange={(e) => handleStartChange(e.target.value)}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                Bitiş Tarihi
              </span>
              <input
                type="date"
                value={effectiveEnd}
                min={startYMD}
                onChange={(e) => e.target.value && setEndYMD(e.target.value < startYMD ? startYMD : e.target.value)}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {quickDates.slice(0, 4).map((qd) => (
              <button
                key={qd.ymd}
                type="button"
                onClick={() => {
                  const diff = Math.max(0, spanDaysCount - 1);
                  setStartYMD(qd.ymd);
                  setEndYMD(diff > 0 ? addDaysYMD(qd.ymd, diff) : qd.ymd);
                }}
                className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
                  startYMD === qd.ymd
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                }`}
              >
                Başla: {qd.label}
              </button>
            ))}
            <span className="text-[var(--color-text-muted)] px-0.5">|</span>
            {[
              { days: 1, label: 'Tek Gün' },
              { days: 3, label: '3 Günlük' },
              { days: 5, label: '5 Günlük' },
              { days: 7, label: '1 Hafta' }
            ].map((preset) => {
              const isPresetActive = spanDaysCount === preset.days;
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => setEndYMD(preset.days === 1 ? startYMD : addDaysYMD(startYMD, preset.days - 1))}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
                    isPresetActive
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-emerald-400'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 1: Konu Çalışması (Çoklu Kaynak) */}
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[var(--color-text)]">
            <Sparkles size={14} className="text-sky-500" />{' '}
            {isRemedial ? '1. Adım: Ek Konu Çalışması (Eksik Giderme)' : '1. Adım: Konu Çalışması'}
          </span>
          <label
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 transition ${
              includeStudyTask
                ? 'border-sky-500/40 bg-sky-500/8'
                : 'border-[var(--color-border)] bg-[var(--color-surface-hover)]/60'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <input
                type="checkbox"
                checked={includeStudyTask}
                onChange={(e) => setIncludeStudyTask(e.target.checked)}
                className="h-4 w-4 accent-sky-600 cursor-pointer shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[var(--color-text)]">
                  {isUnitPlan
                    ? `Bölüm Alt Konularını Plana Ekle (${selectedTopicNames.length}/${unitEnrichedTopics.length} Seçili)`
                    : `${isRemedial ? 'Ek Konu Tekrarı' : 'Konu Çalış'}: ${target.topicName || target.unit.name}`}
                </div>
                <div className="text-[11px] font-semibold text-[var(--color-text-muted)] truncate">
                  {isUnitPlan && spanDaysCount > 1
                    ? `Seçili alt konular ${spanDaysCount} gün boyunca dengeli dağıtılır`
                    : 'Planda seçili kaynağın linki veya notu doğrudan gösterilir'}
                </div>
              </div>
            </div>
            <ExternalLink size={14} className="text-sky-500 shrink-0" />
          </label>

          {includeStudyTask && studyResources.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-1">
              <span className="text-[11px] font-extrabold text-[var(--color-text-muted)]">Çalışma Kaynağı:</span>
              {studyResources.map((res) => {
                const active = String(selectedStudyResId) === String(res.id);
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setSelectedStudyResId(res.id)}
                    className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-extrabold transition max-w-[230px] truncate ${
                      active
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-sky-400'
                    }`}
                    title={res.title}
                  >
                    {res.title}
                  </button>
                );
              })}
            </div>
          )}

          {isUnitPlan && includeStudyTask && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
                <span className="text-[var(--color-text-muted)]">Bölüm Alt Başlıkları:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicNames(unitEnrichedTopics.map((t) => t.topicName))}
                    className="cursor-pointer text-sky-600 dark:text-sky-300 hover:underline"
                  >
                    Tümü
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTopicNames(
                        unitEnrichedTopics.filter((t) => t.status !== 'studied').map((t) => t.topicName)
                      )
                    }
                    className="cursor-pointer text-emerald-600 dark:text-emerald-300 hover:underline"
                  >
                    Çalışılmayanlar
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTopicNames([])}
                    className="cursor-pointer text-[var(--color-text-muted)] hover:underline"
                  >
                    Temizle
                  </button>
                </div>
              </div>
              <div className="flex max-h-[135px] flex-wrap gap-1.5 overflow-y-auto pr-1">
                {unitEnrichedTopics.map((item, idx) => {
                  const isSel = selectedTopicNames.includes(item.topicName);
                  return (
                    <button
                      key={item.topicKey}
                      type="button"
                      onClick={() => toggleTopicName(item.topicName)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                        isSel
                          ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      <span>{isSel ? '☑' : '☐'}</span>
                      <span>{idx + 1}. {item.topicName}</span>
                      {item.status === 'studied' && <span className="text-emerald-500">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Multi-Select Soru Bankası / Bankaları */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[var(--color-text)]">
              <Library size={14} className="text-violet-500" /> 2. Adım: Hangi Soru Bankası / Bankalarından Çözülsün?
            </span>
            {subjectSources.length > 1 && (
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setSelectedSourceIds(subjectSources.map((s) => s.sourceId))}
                  className="cursor-pointer text-violet-600 dark:text-violet-300 hover:underline"
                >
                  Tümünü Seç
                </button>
                <span className="text-[var(--color-text-muted)]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSourceIds([]);
                    setSelectedTestIds([]);
                  }}
                  className="cursor-pointer text-[var(--color-text-muted)] hover:underline"
                >
                  Temizle
                </button>
              </div>
            )}
          </div>

          {subjectSources.length === 0 ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-bold text-amber-700 dark:text-amber-300">
              Bu ders için henüz aktif 5. sınıf soru bankası eklenmemiş. Yine de 1. adımla Derslig konusunu plana ekleyebilirsiniz.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {subjectSources.map((src) => {
                const isChecked = selectedSourceIds.includes(src.sourceId);
                const exactCnt = allCandidateTests.filter(
                  (t) => t.sourceId === src.sourceId && t.matchTier === 'exact'
                ).length;
                const unitCnt = allCandidateTests.filter(
                  (t) => t.sourceId === src.sourceId && t.matchTier === 'unit'
                ).length;

                return (
                  <button
                    key={src.sourceId}
                    type="button"
                    onClick={() => toggleSource(src.sourceId)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition ${
                      isChecked
                        ? 'border-violet-500 bg-violet-500/10 shadow-xs'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-hover)]/50 hover:border-violet-400/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isChecked
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                        }`}
                      >
                        {isChecked && <Check size={12} strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[var(--color-text)]">
                          {src.sourceName}
                        </div>
                        <div className="text-[10px] font-bold text-[var(--color-text-muted)]">
                          {exactCnt > 0
                            ? `🎯 ${exactCnt} Konu Testi`
                            : unitCnt > 0
                            ? `📚 ${unitCnt} Bölüm Testi`
                            : 'Manuel soru hedefi olarak eklenir'}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Specific Matching Tests from Selected Soru Bankaları */}
        {visibleTestsForSelectedSources.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Seçili Bankalardaki Testler ({selectedTestsCount} Seçili)
            </span>
            <div className="flex max-h-[210px] flex-col gap-1.5 overflow-y-auto pr-1">
              {visibleTestsForSelectedSources.map((t) => {
                const isTChecked = selectedTestIds.includes(String(t.id));
                const solved = getSolvedForTest?.(t.id);
                return (
                  <label
                    key={`${t.kind}_${t.id}`}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                      isTChecked
                        ? 'border-emerald-500/45 bg-emerald-500/8'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isTChecked}
                        onChange={() => toggleTest(t.id)}
                        className="h-4 w-4 accent-emerald-600 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-violet-500/12 px-1.5 py-0.2 text-[10px] font-extrabold text-violet-700 dark:text-violet-200 max-w-[160px] truncate">
                            {t.sourceName}
                          </span>
                          <span className="text-[10px] font-bold text-[var(--color-text-muted)]">
                            {t.matchTier === 'exact' ? '🎯 Konu Testi' : '📚 Bölüm'} · {t.questionCount}S
                          </span>
                        </div>
                        <div className="truncate text-xs font-extrabold text-[var(--color-text)] mt-0.5">
                          {t.title}
                        </div>
                      </div>
                    </div>
                    {solved && (
                      <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                        ✓ Çözülmüş
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Fallback Manual Question Goal if a checked bank has no selected digital/book test */}
        {sourcesWithoutCheckedTests.length > 0 && (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[var(--color-text)]">
                Seçili kaynak için soru sayısı hedefi:
              </div>
              <div className="text-[11px] font-semibold text-[var(--color-text-muted)] truncate">
                {sourcesWithoutCheckedTests.map((s) => s.sourceName).join(', ')}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {[10, 15, 20, 30].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setManualGoalQuestions(cnt)}
                  className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-black border ${
                    manualGoalQuestions === cnt
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                  }`}
                >
                  {cnt}S
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

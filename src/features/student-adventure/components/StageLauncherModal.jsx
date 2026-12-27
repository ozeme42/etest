import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ClipboardCheck,
  Crown,
  ExternalLink,
  FolderPlus,
  Layers,
  Lightbulb,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trophy
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { getStudySourceTypeMeta } from '../domain/studySourceTypes';
import ProgressRing from './ProgressRing';

const LEVEL_STYLES = {
  weak: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-300',
  developing: 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  mastered: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  starting: 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300'
};

const TABS = [
  { key: 'topics', label: 'Konular', icon: BookOpen },
  { key: 'tests', label: 'Testler', icon: ClipboardCheck },
  { key: 'sources', label: 'Kaynaklar', icon: BookMarked }
];

const TEST_FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'unsolved', label: 'Çözülmemiş' },
  { key: 'solved', label: 'Çözülen' }
];

function accuracyChipClass(pct) {
  if (pct === null || pct === undefined) return 'bg-[var(--color-bg)] text-[var(--color-text-muted)]';
  if (pct >= 85) return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  if (pct >= 60) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
  return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
}

export default function StageLauncherModal({
  stage,
  island,
  studentId,
  isTeacherPreview = false,
  savingTopicKey = null,
  onToggleSubTopicStatus,
  onOpenAssignSource,
  onOpenEditMappings,
  onOpenStudySources,
  onClose,
  onNavigate
}) {
  const [activeTab, setActiveTab] = useState('topics');
  const [testFilter, setTestFilter] = useState('all');
  const [expandedRoundId, setExpandedRoundId] = useState(null);

  const stageId = stage?.id || null;

  // Adım değiştiğinde sekmeyi ve açık turu sıfırla
  useEffect(() => {
    if (!stageId) return;
    setActiveTab('topics');
    setTestFilter('all');
    const rounds = Array.isArray(stage?.miniRounds) ? stage.miniRounds : [];
    const firstActive = rounds.find((r) => !r.isDone) || rounds[0] || null;
    setExpandedRoundId(firstActive ? firstActive.bookId : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId]);

  if (!stage || !island) return null;

  const theme = island.theme;
  const levelKey = stage.level?.key || 'starting';
  const levelClass = LEVEL_STYLES[levelKey] || LEVEL_STYLES.starting;
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
  const teacherQs = isTeacherPreview
    ? studentId
      ? `?studentId=${encodeURIComponent(studentId)}&fromTeacher=true`
      : '?fromTeacher=true'
    : '';

  const subTopics = Array.isArray(stage.subTopics) ? stage.subTopics : [];
  const miniRounds = Array.isArray(stage.miniRounds) ? stage.miniRounds : [];
  const studySources = Array.isArray(stage.studySources) ? stage.studySources : [];

  const totalSubTopics = stage.totalSubTopics ?? subTopics.length;
  const studiedCount = stage.studiedCount ?? 0;
  const totalTests = stage.totalTests ?? 0;
  const solvedTests = stage.solvedTests ?? 0;
  const studyPct =
    stage.studyPct ?? (totalSubTopics > 0 ? Math.round((studiedCount / totalSubTopics) * 100) : 0);
  const testPct = totalTests > 0 ? Math.round((solvedTests / totalTests) * 100) : 0;

  const trackableUnits = totalSubTopics + totalTests;
  const completedUnits = studiedCount + solvedTests;
  const overallPct =
    trackableUnits > 0 ? Math.round((completedUnits / trackableUnits) * 100) : 0;

  const allRoundsDone = miniRounds.length > 0 && miniRounds.every((r) => r.isDone);
  const allRoundTests = miniRounds.flatMap((r) => (Array.isArray(r.tests) ? r.tests : []));
  const solvedRoundTests = allRoundTests.filter((tt) => tt.isCompleted).length;
  const unsolvedRoundTests = allRoundTests.length - solvedRoundTests;

  const visibleRounds = miniRounds
    .map((round) => ({
      ...round,
      visibleTests: (Array.isArray(round.tests) ? round.tests : []).filter((tt) =>
        testFilter === 'all' ? true : testFilter === 'unsolved' ? !tt.isCompleted : tt.isCompleted
      )
    }))
    .filter((round) => testFilter === 'all' || round.visibleTests.length > 0);

  const totalQuestions = stage.totalQuestions ?? 0;
  const correct = stage.correct ?? 0;
  const wrong = stage.wrong ?? 0;
  const blank = stage.blank ?? 0;
  const remainingForEval = stage.remainingForEval ?? 0;
  const evalThreshold = totalQuestions + remainingForEval;
  const evalPct =
    evalThreshold > 0 ? Math.min(100, Math.round((totalQuestions / evalThreshold) * 100)) : 100;

  const tabCounts = {
    topics: `${studiedCount}/${totalSubTopics}`,
    tests: `${solvedTests}/${totalTests}`,
    sources: `${studySources.length}`
  };

  const filterCounts = {
    all: allRoundTests.length,
    unsolved: unsolvedRoundTests,
    solved: solvedRoundTests
  };

  const masteryHint =
    remainingForEval > 0
      ? `Değerlendirme eşiği için ${remainingForEval} soru daha çözmelisin (min. ${evalThreshold}).`
      : levelKey === 'mastered'
        ? 'Harika! Bu adımda ustalık seviyesine (≥%85) ulaştın!'
        : levelKey === 'weak'
          ? 'Önce yanlışlarına göz at, sonra ek testle eksiklerini kapat.'
          : '1 pekiştirme testi + yanlış tekrarıyla ustalığa geçebilirsin.';

  const openBook = (bookId) => {
    onClose?.();
    onNavigate?.(`/student/books/${bookId}${teacherQs}`);
  };

  const openQuiz = (testId) => {
    onClose?.();
    onNavigate?.(`/book-quiz/${testId}${qs}`);
  };

  const openStudy = () => {
    onClose?.();
    onNavigate?.(
      isTeacherPreview && studentId
        ? `/konu-takibi?studentId=${encodeURIComponent(studentId)}`
        : '/student/konu-takibi'
    );
  };

  const openWrongAnswers = () => {
    onClose?.();
    onNavigate?.('/student/wrong-answers');
  };

  const handleAssignClick = () => {
    if (onOpenAssignSource) {
      onOpenAssignSource(stage);
      return;
    }
    onClose?.();
    onNavigate?.(`/topic-matrix${qs}`);
  };

  const handleEditClick = () => {
    if (onOpenEditMappings) {
      onOpenEditMappings(stage);
      return;
    }
    onClose?.();
    onNavigate?.(`/topic-matrix${qs}`);
  };

  const handleOpenSourcesClick = () => {
    if (onOpenStudySources) {
      onOpenStudySources(stage);
      return;
    }
    handleAssignClick();
  };

  const footer = (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {isTeacherPreview && (
          <>
            <button
              type="button"
              onClick={handleAssignClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/14 px-3 py-2 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
            >
              <FolderPlus size={13} />
              Kaynak Bağla
            </button>
            <button
              type="button"
              onClick={handleEditClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
            >
              <SlidersHorizontal size={13} />
              Eşleşme
            </button>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-text-muted)] transition hover:text-[var(--color-text)]"
        >
          Kapat
        </button>
        {stage.nextUnsolvedTest ? (
          <button
            type="button"
            onClick={() => openQuiz(stage.nextUnsolvedTest.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r ${theme.gradient} px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95`}
          >
            <Play size={13} fill="currentColor" />
            Sıradaki Testi Çöz
          </button>
        ) : stage.nextTopicToStudy ? (
          <button
            type="button"
            onClick={openStudy}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r ${theme.gradient} px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95`}
          >
            <BookOpen size={13} />
            Konuya Başla
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={Boolean(stage)}
      onClose={onClose}
      title={`Adım ${stage.stepNumber} · ${stage.shortTitle}`}
      subtitle={`${island.emoji} ${island.name} · ${stage.name}`}
      icon={Trophy}
      iconGradient={theme.gradient}
      maxWidth="max-w-3xl"
      footer={footer}
    >
      <div className="space-y-4">
        {/* HERO */}
        <div
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${theme.gradient} p-4 text-white shadow-lg sm:p-5`}
        >
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-16 h-36 w-36 rounded-full bg-black/10 blur-2xl" />

          <div className="relative flex items-center gap-3 sm:gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-xl font-black shadow-inner backdrop-blur-md sm:h-[72px] sm:w-[72px] sm:text-2xl">
              {stage.stars === 3 ? (
                <Crown size={28} className="fill-yellow-100 text-yellow-50" />
              ) : (
                String(stage.stepNumber || 1).padStart(2, '0')
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur-sm">
                  Adım {String(stage.stepNumber || 1).padStart(2, '0')}
                </span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur-sm">
                  {island.emoji} {island.name}
                </span>
                <span className="rounded-full border border-white/30 bg-white/10 px-2 py-0.5 backdrop-blur-sm">
                  {stage.level?.shortLabel || stage.level?.label || 'Başlangıç'}
                </span>
              </div>

              <h3 className="m-0 mt-1.5 text-base font-black leading-tight text-white sm:text-xl">
                {stage.shortTitle}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-black">
                <span className="inline-flex items-center gap-0.5 rounded-full bg-black/15 px-2 py-1">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      size={13}
                      className={
                        n <= stage.stars ? 'fill-amber-300 text-amber-300' : 'text-white/35'
                      }
                    />
                  ))}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1">
                  <Sparkles size={11} className="text-amber-200" />+{stage.xp} XP
                </span>
                {stage.accuracyPct !== null && stage.accuracyPct !== undefined && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1">
                    <Target size={11} />%{stage.accuracyPct} başarı
                  </span>
                )}
              </div>
            </div>

            <ProgressRing
              size={66}
              strokeWidth={6}
              percent={overallPct}
              color="#fde68a"
              trackColor="rgba(255,255,255,0.25)"
            >
              <div className="flex flex-col items-center leading-none">
                <span className="text-sm font-black text-white">%{overallPct}</span>
                <span className="mt-0.5 text-[8px] font-black uppercase tracking-wide text-white/80">
                  İlerleme
                </span>
              </div>
            </ProgressRing>
          </div>
        </div>

        {/* Tebrik bandı */}
        {(stage.stars === 3 || allRoundsDone) && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-400/15 via-yellow-300/15 to-emerald-400/15 p-3">
            <span className="text-2xl leading-none">🎉</span>
            <div className="min-w-0">
              <div className="text-xs font-black text-amber-800 dark:text-amber-200">
                {stage.stars === 3
                  ? 'Tebrikler! Bu adımda ustalığa ulaştın!'
                  : 'Harika! Bu adımdaki tüm test turlarını bitirdin!'}
              </div>
              <div className="text-[11px] font-semibold text-amber-700/80 dark:text-amber-300/80">
                {stage.stars === 3
                  ? '3 yıldızı kaptın. Dilersen 30 gün sonra kısa bir tekrar yapabilirsin.'
                  : 'Eksik varsa yanlışlara göz atıp ustalığa çıkabilirsin.'}
              </div>
            </div>
          </div>
        )}

        {/* KPI Kartları */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              <BookOpen size={12} /> Konu
            </div>
            <div className="mt-1 flex items-baseline gap-1 text-lg font-black leading-none text-[var(--color-text)]">
              {studiedCount}
              <span className="text-xs font-bold text-[var(--color-text-muted)]">
                / {totalSubTopics}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                style={{ width: `${studyPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              <ClipboardCheck size={12} /> Test
            </div>
            <div className="mt-1 flex items-baseline gap-1 text-lg font-black leading-none text-[var(--color-text)]">
              {solvedTests}
              <span className="text-xs font-bold text-[var(--color-text-muted)]">
                / {totalTests}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${theme.gradient} transition-all duration-500`}
                style={{ width: `${testPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-300">
              <Target size={12} /> Soru
            </div>
            <div className="mt-1 text-lg font-black leading-none text-[var(--color-text)]">
              {totalQuestions}
            </div>
            <div className="mt-1.5 truncate text-[10px] font-bold text-[var(--color-text-muted)]">
              {totalQuestions > 0
                ? `${correct}D · ${wrong}Y${blank > 0 ? ` · ${blank}B` : ''}`
                : 'Henüz soru yok'}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Trophy size={12} /> Başarı
            </div>
            <div className="mt-1 text-lg font-black leading-none text-[var(--color-text)]">
              {stage.accuracyPct !== null && stage.accuracyPct !== undefined
                ? `%${stage.accuracyPct}`
                : '—'}
            </div>
            <div className="mt-1.5 truncate text-[10px] font-bold text-[var(--color-text-muted)]">
              {stage.level?.label || 'Başlangıç'}
              {remainingForEval > 0 ? ` · ${remainingForEval} soru kaldı` : ' · eşik tamam'}
            </div>
          </div>
        </div>

        {/* Öneri */}
        {stage.level?.hint && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2">
            <Lightbulb size={14} className="mt-0.5 shrink-0 text-amber-500" />
            <p className="m-0 text-[11px] font-semibold leading-snug text-[var(--color-text-muted)]">
              <strong className="text-[var(--color-text)]">Öneri:</strong> {stage.level.hint}
            </p>
          </div>
        )}

        {/* SEKMELER */}
        <div className="sticky top-0 z-20 -mx-5 border-y border-[var(--color-border)] bg-[var(--color-surface)]/95 px-5 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div
            role="tablist"
            aria-label="Adım içeriği"
            className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-1"
          >
            {TABS.map(({ key, label, icon: TabIcon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-[10px] font-black transition sm:gap-1.5 sm:text-[11px] ${
                    isActive
                      ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm ring-1 ring-[var(--color-border)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)]/60 hover:text-[var(--color-text)]'
                  }`}
                >
                  <TabIcon
                    size={13}
                    className={`hidden shrink-0 sm:block ${isActive ? 'text-indigo-500' : ''}`}
                  />
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                      isActive
                        ? 'bg-indigo-500/14 text-indigo-700 dark:text-indigo-300'
                        : 'bg-[var(--color-border)]/70 text-[var(--color-text-muted)]'
                    }`}
                  >
                    {tabCounts[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB: KONULAR */}
        {activeTab === 'topics' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 px-3.5 py-3">
              <div className="flex items-center justify-between gap-3 text-xs font-black text-[var(--color-text)]">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={14} className="text-indigo-500" />
                  Konu Çalışması
                  <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-black text-indigo-700 dark:text-indigo-300">
                    {studiedCount}/{totalSubTopics}
                  </span>
                </span>
                <span
                  className={
                    stage.learnDone
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-indigo-600 dark:text-indigo-300'
                  }
                >
                  %{studyPct}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-border)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${studyPct}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="m-0 text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {stage.learnDone ? (
                    'Bu adımın tüm alt konuları çalışıldı! 🎉'
                  ) : stage.nextTopicToStudy ? (
                    <>
                      Sıradaki konu:{' '}
                      <strong className="text-[var(--color-text)]">
                        {stage.nextTopicToStudy.title}
                      </strong>
                    </>
                  ) : (
                    'Alt konu bulunamadı.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={openStudy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500/14 px-3 py-1.5 text-[11px] font-black text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                >
                  Konu Çalış <ArrowRight size={12} />
                </button>
              </div>
            </div>

            {subTopics.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
                <Layers size={22} className="mx-auto text-[var(--color-text-muted)] opacity-60" />
                <p className="m-0 mt-2 text-xs font-semibold text-[var(--color-text-muted)]">
                  Bu adım için tanımlı alt konu yok.
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {subTopics.map((st, idx) => {
                  const isStudied = st.status === 'studied';
                  const isStudying = st.status === 'studying';
                  const stKey = `${st.unitId}__${st.index}`;
                  const isSaving = savingTopicKey === stKey;
                  const canToggle = typeof onToggleSubTopicStatus === 'function';
                  const isNext =
                    !isStudied &&
                    stage.nextTopicToStudy &&
                    String(stage.nextTopicToStudy.unitId) === String(st.unitId) &&
                    stage.nextTopicToStudy.index === st.index;
                  const metaParts = [
                    st.unitName && st.unitName !== 'Özel Konu' ? st.unitName : null,
                    st.note || null
                  ].filter(Boolean);

                  return (
                    <li
                      key={`${st.unitId}-${idx}`}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
                        isStudied
                          ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
                          : isNext
                            ? 'border-indigo-400/60 bg-indigo-500/[0.05] ring-1 ring-indigo-500/15'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/45'
                      } ${isSaving ? 'opacity-60' : ''}`}
                    >
                      <button
                        type="button"
                        disabled={!canToggle || isSaving}
                        onClick={() => onToggleSubTopicStatus?.(st)}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                          canToggle ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isStudied
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : isStudying
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                          }`}
                        >
                          {isStudied ? (
                            <CheckCircle2 size={16} />
                          ) : isStudying ? (
                            <Clock size={15} />
                          ) : (
                            <Circle size={15} className="opacity-60" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-xs font-bold leading-snug ${
                                isStudied
                                  ? 'text-[var(--color-text-muted)] line-through'
                                  : 'text-[var(--color-text)]'
                              }`}
                            >
                              {st.title}
                            </span>
                            {isNext && (
                              <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-black text-indigo-700 dark:text-indigo-300">
                                SIRADAKİ
                              </span>
                            )}
                            {st.isCustom && (
                              <span className="rounded-full bg-violet-500/12 px-1.5 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300">
                                ÖZEL
                              </span>
                            )}
                          </span>
                          {metaParts.length > 0 && (
                            <span className="mt-0.5 block truncate text-[10px] font-semibold text-[var(--color-text-muted)]">
                              {metaParts.join(' · ')}
                            </span>
                          )}
                        </span>

                        {canToggle && (
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                              isStudied
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                            }`}
                          >
                            {isSaving ? '...' : isStudied ? 'Çalışıldı ✓' : 'İşaretle'}
                          </span>
                        )}
                      </button>

                      {st.unitUrl && (
                        <a
                          href={st.unitUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Konu anlatımını yeni sekmede aç"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* TAB: TESTLER */}
        {activeTab === 'tests' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 px-3.5 py-3">
              <div className="flex items-center justify-between gap-3 text-xs font-black text-[var(--color-text)]">
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardCheck size={14} className="text-emerald-500" />
                  Mini Soru Turları
                  <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                    {solvedTests}/{totalTests} test
                  </span>
                </span>
                <span
                  className={
                    allRoundsDone
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-[var(--color-text-muted)]'
                  }
                >
                  %{testPct}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-border)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    allRoundsDone ? 'bg-emerald-500' : `bg-gradient-to-r ${theme.gradient}`
                  }`}
                  style={{ width: `${testPct}%` }}
                />
              </div>
              <p className="m-0 mt-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
                {stage.nextUnsolvedTest ? (
                  <>
                    Sıradaki test:{' '}
                    <strong className="text-[var(--color-text)]">
                      {stage.nextUnsolvedTest.name}
                    </strong>
                  </>
                ) : totalTests > 0 ? (
                  'Bu adımdaki tüm testler çözüldü! 🎉'
                ) : (
                  'Bu adıma henüz kaynak testi eşleştirilmemiş.'
                )}
              </p>
            </div>

            {miniRounds.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
                <ClipboardCheck
                  size={22}
                  className="mx-auto text-[var(--color-text-muted)] opacity-60"
                />
                <p className="m-0 mt-2 text-xs font-bold text-[var(--color-text)]">
                  Henüz test bağlanmamış
                </p>
                <p className="m-0 mt-0.5 text-[11px] font-medium text-[var(--color-text-muted)]">
                  {isTeacherPreview
                    ? 'Kitap ve test bağlayarak öğrencinin pekiştirme turunu oluştur.'
                    : 'Öğretmenin test eklediğinde burada görünecek.'}
                </p>
                {isTeacherPreview && (
                  <button
                    type="button"
                    onClick={handleAssignClick}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700"
                  >
                    <FolderPlus size={13} />
                    Bu Adıma Kaynak Bağla
                  </button>
                )}
              </div>
            ) : (
              <>
                {allRoundTests.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {TEST_FILTERS.map((f) => {
                      const isActive = testFilter === f.key;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setTestFilter(f.key)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-black transition ${
                            isActive
                              ? 'border-transparent bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                          }`}
                        >
                          {f.label}
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                              isActive
                                ? 'bg-white/20 dark:bg-slate-900/10'
                                : 'bg-[var(--color-bg)]'
                            }`}
                          >
                            {filterCounts[f.key]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {visibleRounds.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center text-[11px] font-semibold text-[var(--color-text-muted)]">
                    Bu filtreye uyan test yok.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {visibleRounds.map((round) => {
                      const isExpanded = expandedRoundId === round.bookId;
                      const roundTestTotal = Array.isArray(round.tests) ? round.tests.length : 0;
                      return (
                        <div
                          key={round.bookId}
                          className={`overflow-hidden rounded-2xl border transition ${
                            round.isDone
                              ? 'border-emerald-500/30 bg-emerald-500/[0.05]'
                              : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                          }`}
                        >
                          <div className="p-3">
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-black text-[var(--color-text-muted)]">
                                    {round.roundIndex}. Tur
                                  </span>
                                  {round.isDone ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                                      <CheckCircle2 size={10} /> Tamamlandı
                                    </span>
                                  ) : round.solvedCount > 0 ? (
                                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                                      Devam ediyor
                                    </span>
                                  ) : null}
                                  {round.accuracyPct !== null &&
                                    round.accuracyPct !== undefined && (
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${accuracyChipClass(
                                          round.accuracyPct
                                        )}`}
                                      >
                                        %{round.accuracyPct} başarı
                                      </span>
                                    )}
                                </div>

                                <div className="mt-1.5 flex items-center gap-1.5">
                                  <BookOpen
                                    size={14}
                                    className="shrink-0 text-[var(--color-text-muted)]"
                                  />
                                  <span className="truncate text-sm font-black text-[var(--color-text)]">
                                    {round.bookTitle}
                                  </span>
                                </div>

                                {(round.nextTest || round.bookPublisher) && (
                                  <div className="mt-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                                    {round.nextTest ? (
                                      <>
                                        Sıradaki:{' '}
                                        <strong className="font-bold text-[var(--color-text)]">
                                          {round.nextTest.name}
                                        </strong>
                                      </>
                                    ) : (
                                      round.bookPublisher
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="flex shrink-0 flex-col items-stretch gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    round.nextTest
                                      ? openQuiz(round.nextTest.id)
                                      : openBook(round.bookId)
                                  }
                                  className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black transition ${
                                    round.isDone
                                      ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                                      : `bg-gradient-to-r ${theme.gradient} text-white shadow-xs hover:opacity-95`
                                  }`}
                                >
                                  <Play size={11} fill="currentColor" />
                                  {round.isDone
                                    ? 'İncele'
                                    : round.solvedCount > 0
                                      ? 'Devam Et'
                                      : 'Başla'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openBook(round.bookId)}
                                  title="Kitap detayına git"
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1 text-[10px] font-black text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-[var(--color-text)]"
                                >
                                  Kitabı Gör <ExternalLink size={10} />
                                </button>
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    round.isDone
                                      ? 'bg-emerald-500'
                                      : `bg-gradient-to-r ${theme.gradient}`
                                  }`}
                                  style={{ width: `${round.progressPct || 0}%` }}
                                />
                              </div>
                              <span className="shrink-0 text-[10px] font-black text-[var(--color-text-muted)]">
                                {round.solvedCount}/{round.totalCount} test
                              </span>
                            </div>
                          </div>

                          {roundTestTotal > 0 && (
                            <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)]/40">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRoundId((prev) =>
                                    prev === round.bookId ? null : round.bookId
                                  )
                                }
                                aria-expanded={isExpanded}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[11px] font-black text-[var(--color-text-muted)] transition hover:text-[var(--color-text)]"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <ClipboardCheck size={12} />
                                  Testler{' '}
                                  {testFilter === 'all'
                                    ? `(${round.visibleTests.length})`
                                    : `(${round.visibleTests.length}/${roundTestTotal})`}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  {isExpanded ? 'Gizle' : 'Listele'}
                                  {isExpanded ? (
                                    <ChevronUp size={13} />
                                  ) : (
                                    <ChevronDown size={13} />
                                  )}
                                </span>
                              </button>

                              {isExpanded && (
                                <ul className="space-y-1.5 px-3 pb-3">
                                  {round.visibleTests.map((tt) => (
                                    <li
                                      key={tt.id}
                                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2"
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-2">
                                        <span
                                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                                            tt.isCompleted
                                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                              : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                          }`}
                                        >
                                          {tt.isCompleted ? (
                                            <CheckCircle2 size={14} />
                                          ) : (
                                            <Circle size={13} className="opacity-60" />
                                          )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                          <div className="truncate text-[11px] font-bold text-[var(--color-text)]">
                                            {tt.name}
                                          </div>
                                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
                                            <span>{tt.questionCount || 0} soru</span>
                                            {tt.isCompleted &&
                                            tt.accuracyPct !== null &&
                                            tt.accuracyPct !== undefined ? (
                                              <span
                                                className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${accuracyChipClass(
                                                  tt.accuracyPct
                                                )}`}
                                              >
                                                {tt.correct}D/{tt.wrong}Y
                                                {tt.blank ? `/${tt.blank}B` : ''} · %
                                                {tt.accuracyPct}
                                              </span>
                                            ) : tt.isCompleted ? (
                                              <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                                                Tamamlandı
                                              </span>
                                            ) : (
                                              <span className="rounded-full bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-black text-indigo-700 dark:text-indigo-300">
                                                Çözülmedi
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => openQuiz(tt.id)}
                                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-black transition ${
                                          tt.isCompleted
                                            ? 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                                            : 'bg-indigo-500/12 text-indigo-700 hover:bg-indigo-600 hover:text-white dark:text-indigo-300'
                                        }`}
                                      >
                                        {tt.isCompleted ? 'İncele' : 'Çöz'}
                                        <ArrowRight size={10} />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB: KAYNAKLAR */}
        {activeTab === 'sources' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 px-3.5 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-[var(--color-text)]">
                  Konu Kaynakları ({studySources.length})
                </div>
                <p className="m-0 mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {studySources.length > 0
                    ? 'Bu adımı öğrenmek için önerilen Derslig, EBA, video ve dokümanlar.'
                    : 'Bu adım için henüz özel bir konu kaynağı eklenmedi.'}
                </p>
              </div>
              {isTeacherPreview && onOpenStudySources && (
                <button
                  type="button"
                  onClick={handleOpenSourcesClick}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-violet-500/14 px-3 py-1.5 text-[11px] font-black text-violet-700 transition hover:bg-violet-600 hover:text-white dark:text-violet-300"
                >
                  <Plus size={12} />
                  Kaynak Ekle / Düzenle
                </button>
              )}
            </div>

            {studySources.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
                  <BookMarked size={20} />
                </span>
                <p className="m-0 mt-2 text-xs font-bold text-[var(--color-text)]">
                  Henüz konu kaynağı yok
                </p>
                <p className="m-0 mt-0.5 text-[11px] font-medium text-[var(--color-text-muted)]">
                  {isTeacherPreview
                    ? 'Derslig, EBA, video veya PDF bağlayarak konu çalışmasını kolaylaştır.'
                    : 'Öğretmenin kaynak eklediğinde burada görünecek.'}
                </p>
                {isTeacherPreview && (
                  <button
                    type="button"
                    onClick={handleOpenSourcesClick}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-black text-white hover:bg-violet-700"
                  >
                    <Plus size={13} />
                    Konu Kaynağı Ekle
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {studySources.map((src) => {
                  const meta = getStudySourceTypeMeta(src.type);
                  const SrcIcon = meta.icon;
                  const detail = [src.pages, src.note].filter(Boolean).join(' · ');
                  return (
                    <div
                      key={src.id}
                      className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 transition hover:border-indigo-400/50 hover:shadow-sm"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.badgeClass}`}
                        >
                          <SrcIcon size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span
                            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9px] font-black ${meta.badgeClass}`}
                          >
                            {meta.shortLabel}
                          </span>
                          <div className="mt-1 text-xs font-black leading-snug text-[var(--color-text)]">
                            {src.title}
                          </div>
                          {detail && (
                            <div className="mt-0.5 text-[10px] font-semibold leading-snug text-[var(--color-text-muted)]">
                              {detail}
                            </div>
                          )}
                        </div>
                      </div>

                      {src.url ? (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-500/12 px-3 py-1.5 text-[11px] font-black text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                        >
                          Kaynağı Aç <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="inline-flex w-full items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] px-3 py-1.5 text-[10px] font-bold text-[var(--color-text-muted)]">
                          Bağlantı eklenmemiş
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* USTALIK & TELAFİ */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  levelKey === 'weak'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : levelKey === 'mastered'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {levelKey === 'mastered' ? <Trophy size={18} /> : <Repeat size={18} />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Ustalık & Telafi
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-black ${levelClass}`}
                  >
                    {stage.level?.shortLabel || stage.level?.label || 'Başlangıç'}
                  </span>
                </div>
                <h4 className="m-0 mt-0.5 text-sm font-black text-[var(--color-text)]">
                  {totalQuestions > 0
                    ? `${totalQuestions} Soru · ${correct}D ${wrong}Y ${blank}B${
                        stage.accuracyPct !== null && stage.accuracyPct !== undefined
                          ? ` (%${stage.accuracyPct})`
                          : ''
                      }`
                    : 'Henüz soru çözülmedi'}
                </h4>
                <p className="m-0 mt-0.5 text-[11px] font-medium leading-snug text-[var(--color-text-muted)]">
                  {masteryHint}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openWrongAnswers}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition ${
                levelKey === 'weak'
                  ? 'bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-amber-500/15 text-amber-700 hover:bg-amber-500 hover:text-white dark:text-amber-300'
              }`}
            >
              Yanlışları Kapat
              <ArrowRight size={13} />
            </button>
          </div>

          {evalThreshold > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    remainingForEval <= 0
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-amber-400 to-orange-500'
                  }`}
                  style={{ width: `${evalPct}%` }}
                />
              </div>
              <span className="shrink-0 text-[10px] font-black text-[var(--color-text-muted)]">
                {Math.min(totalQuestions, evalThreshold)}/{evalThreshold} soru eşiği
              </span>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}

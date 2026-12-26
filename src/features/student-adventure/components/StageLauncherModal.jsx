import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  BookMarked,
  FolderPlus,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { getStudySourceTypeMeta } from '../domain/studySourceTypes';

const LEVEL_STYLES = {
  weak: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-300',
  developing: 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  mastered: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  starting: 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300'
};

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
  const [showSubTopics, setShowSubTopics] = useState(false);
  const [expandedRoundId, setExpandedRoundId] = useState(null);

  if (!stage || !island) return null;

  const theme = island.theme;
  const levelKey = stage.level?.key || 'starting';
  const levelClass = LEVEL_STYLES[levelKey] || LEVEL_STYLES.starting;
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
  const teacherQs = isTeacherPreview ? (studentId ? `?studentId=${encodeURIComponent(studentId)}&fromTeacher=true` : '?fromTeacher=true') : '';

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
    onNavigate?.(isTeacherPreview && studentId ? `/konu-takibi?studentId=${encodeURIComponent(studentId)}` : '/student/konu-takibi');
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
        {stage.nextUnsolvedTest && (
          <button
            type="button"
            onClick={() => openQuiz(stage.nextUnsolvedTest.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r ${theme.gradient} px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95`}
          >
            <Play size={13} fill="currentColor" />
            Sıradaki Testi Çöz
          </button>
        )}
      </div>
    </div>
  );

  const allRoundsDone = stage.miniRounds.length > 0 && stage.miniRounds.every((r) => r.isDone);

  return (
    <Modal
      isOpen={Boolean(stage)}
      onClose={onClose}
      title={`Adım ${stage.stepNumber} · ${stage.shortTitle}`}
      subtitle={`${island.emoji} ${island.name} · ${stage.name}`}
      icon={Trophy}
      iconGradient={theme.gradient}
      maxWidth="max-w-2xl"
      footer={footer}
    >
      <div className="space-y-4">
        {/* Celebration Banner for Mastered Stages */}
        {(stage.stars === 3 || allRoundsDone) && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-400/15 via-yellow-300/15 to-emerald-400/15 p-3">
            <span className="text-2xl leading-none">🎉</span>
            <div className="min-w-0">
              <div className="text-xs font-black text-amber-800 dark:text-amber-200">
                {stage.stars === 3 ? 'Tebrikler! Bu adımda ustalığa ulaştın!' : 'Harika! Bu adımdaki tüm test turlarını bitirdin!'}
              </div>
              <div className="text-[11px] font-semibold text-amber-700/80 dark:text-amber-300/80">
                {stage.stars === 3
                  ? '3 yıldızı kaptın. Dilersen 30 gün sonra kısa bir tekrar yapabilirsin.'
                  : 'Eksik varsa yanlışlara göz atıp ustalığa çıkabilirsin.'}
              </div>
            </div>
          </div>
        )}

        {/* Top Reward Strip */}
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${theme.softBg} ${theme.border}`}>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={20}
                  className={
                    n <= stage.stars
                      ? 'fill-amber-400 text-amber-500 drop-shadow-xs'
                      : 'text-slate-300 dark:text-slate-600'
                  }
                />
              ))}
            </div>
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-black text-amber-700 dark:text-amber-300">
              <Sparkles size={12} />
              +{stage.xp} XP
            </span>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-black ${levelClass}`}>
            {stage.level?.shortLabel || stage.level?.label || 'Başlangıç'}
          </span>
        </div>

        {stage.level?.hint && (
          <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
            💡 <strong className="text-[var(--color-text)]">Öneri:</strong> {stage.level.hint}
          </p>
        )}

        {/* Phase 1: Learn (Konu Çalış + Hızlı İşaretleme) */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  stage.learnDone
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                }`}
              >
                {stage.learnDone ? <CheckCircle2 size={18} /> : <BookOpen size={18} />}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    Faz 1 · Keşfet
                  </span>
                  {stage.learnDone && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                      Tamamlandı
                    </span>
                  )}
                </div>
                <h4 className="m-0 mt-0.5 text-sm font-black text-[var(--color-text)]">
                  Konu Çalışması ({stage.studiedCount}/{stage.totalSubTopics})
                </h4>
                <p className="m-0 mt-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                  {stage.nextTopicToStudy
                    ? `Sıradaki konu: ${stage.nextTopicToStudy.title}`
                    : 'Bu adımın tüm alt konuları çalışıldı!'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openStudy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500/14 px-3 py-2 text-xs font-black text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
            >
              Konu Çalış
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${stage.studyPct || 0}%` }}
            />
          </div>

          {/* Assigned Study Sources (Derslig, EBA, Video, Book, PDF, Custom) */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                <BookMarked size={11} className="text-violet-500" />
                Konu Kaynakları ({Array.isArray(stage.studySources) ? stage.studySources.length : 0})
              </span>
              {isTeacherPreview && onOpenStudySources && (
                <button
                  type="button"
                  onClick={() => onOpenStudySources(stage)}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-500/14 px-2 py-0.5 text-[10px] font-black text-violet-700 transition hover:bg-violet-600 hover:text-white dark:text-violet-300"
                >
                  <Plus size={11} />
                  Konu Kaynağı Ekle / Düzenle
                </button>
              )}
            </div>

            {Array.isArray(stage.studySources) && stage.studySources.length > 0 ? (
              <div className="space-y-1.5">
                {stage.studySources.map((src) => {
                  const meta = getStudySourceTypeMeta(src.type);
                  const SrcIcon = meta.icon;
                  return (
                    <div
                      key={src.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-black ${meta.badgeClass}`}>
                          <SrcIcon size={11} />
                          {meta.shortLabel}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[var(--color-text)]">{src.title}</div>
                          {(src.pages || src.note) && (
                            <div className="truncate text-[10px] font-medium text-[var(--color-text-muted)]">
                              {[src.pages, src.note].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>
                      {src.url && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-500/12 px-2.5 py-1 text-[10px] font-black text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                        >
                          Aç <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                Henüz özel konu kaynağı belirlenmedi{isTeacherPreview ? ' — yukarıdan Derslig, EBA, video veya kitap ekleyebilirsin.' : '.'}
              </p>
            )}
          </div>

          {Array.isArray(stage.subTopics) && stage.subTopics.length > 0 && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowSubTopics((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              >
                {showSubTopics ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                Alt konuları {showSubTopics ? 'gizle' : `göster & işaretle (${stage.subTopics.length})`}
              </button>

              {showSubTopics && (
                <ul className="mt-2 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {stage.subTopics.map((st, idx) => {
                    const isStudied = st.status === 'studied';
                    const isStudying = st.status === 'studying';
                    const stKey = `${st.unitId}__${st.index}`;
                    const isSaving = savingTopicKey === stKey;
                    const canToggle = typeof onToggleSubTopicStatus === 'function';

                    return (
                      <li key={`${st.unitId}-${idx}`}>
                        <button
                          type="button"
                          disabled={!canToggle || isSaving}
                          onClick={() => onToggleSubTopicStatus?.(st)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                            isStudied
                              ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                              : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/50'
                          } ${canToggle ? 'cursor-pointer' : 'cursor-default'} ${isSaving ? 'opacity-60' : ''}`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {isStudied ? (
                              <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
                            ) : isStudying ? (
                              <Clock size={15} className="shrink-0 text-amber-500" />
                            ) : (
                              <Circle size={15} className="shrink-0 text-[var(--color-text-muted)] opacity-50" />
                            )}
                            <span
                              className={`truncate font-semibold ${
                                isStudied
                                  ? 'text-[var(--color-text-muted)] line-through'
                                  : 'text-[var(--color-text)]'
                              }`}
                            >
                              {st.title}
                            </span>
                          </span>
                          {canToggle && (
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                                isStudied
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                              }`}
                            >
                              {isSaving ? '...' : isStudied ? 'Çalışıldı ✓' : 'İşaretle'}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Phase 2: Reinforce (Mini Rounds grouped by book) */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                Faz 2 · Pekiştir
              </span>
              <h4 className="m-0 mt-0.5 text-sm font-black text-[var(--color-text)]">
                Mini Soru Turları ({stage.solvedTests}/{stage.totalTests} test)
              </h4>
            </div>
            {stage.miniRounds.length > 0 && (
              <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--color-text-muted)]">
                {stage.miniRounds.length} kaynak kitap
              </span>
            )}
          </div>

          {stage.miniRounds.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center">
              <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
                Bu adıma henüz kaynak testi eşleştirilmemiş.
              </p>
              {isTeacherPreview && (
                <button
                  type="button"
                  onClick={handleAssignClick}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/14 px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                >
                  <FolderPlus size={13} />
                  Bu Adıma Kaynak Bağla
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {stage.miniRounds.map((round) => (
                <div
                  key={round.bookId}
                  className={`rounded-xl border p-3 transition ${
                    round.isDone
                      ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[var(--color-bg)] px-1.5 py-0.5 text-[10px] font-black text-[var(--color-text-muted)]">
                          {round.roundIndex}. Tur
                        </span>
                        <span className="truncate text-xs font-black text-[var(--color-text)]">
                          {round.bookTitle}
                        </span>
                        {round.isDone && (
                          <CheckCircle2 size={14} className="shrink-0 text-emerald-500" />
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
                        <span>
                          {round.solvedCount}/{round.totalCount} test
                        </span>
                        {round.accuracyPct !== null && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                              round.accuracyPct >= 85
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : round.accuracyPct >= 60
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            %{round.accuracyPct} başarı
                          </span>
                        )}
                        {round.nextTest && (
                          <span className="truncate">· Sıradaki: {round.nextTest.name}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openBook(round.bookId)}
                        title="Kitap detayına git"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-[var(--color-text)]"
                      >
                        <ExternalLink size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          round.nextTest ? openQuiz(round.nextTest.id) : openBook(round.bookId)
                        }
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black transition ${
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
                    </div>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        round.isDone
                          ? 'bg-emerald-500'
                          : `bg-gradient-to-r ${theme.gradient}`
                      }`}
                      style={{ width: `${round.progressPct}%` }}
                    />
                  </div>

                  {Array.isArray(round.tests) && round.tests.length > 0 && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRoundId((prev) =>
                            prev === round.bookId ? null : round.bookId
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                      >
                        {expandedRoundId === round.bookId ? (
                          <ChevronUp size={12} />
                        ) : (
                          <ChevronDown size={12} />
                        )}
                        {expandedRoundId === round.bookId
                          ? 'Testleri gizle'
                          : `Testleri listele (${round.tests.length})`}
                      </button>

                      {expandedRoundId === round.bookId && (
                        <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                          {round.tests.map((tt) => (
                            <li
                              key={tt.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="flex min-w-0 items-center gap-1.5">
                                {tt.isCompleted ? (
                                  <CheckCircle2 size={13} className="shrink-0 text-emerald-500" />
                                ) : (
                                  <Circle size={13} className="shrink-0 text-[var(--color-text-muted)] opacity-50" />
                                )}
                                <span className="truncate font-bold text-[var(--color-text)]">
                                  {tt.name}
                                </span>
                                {tt.isCompleted && tt.accuracyPct !== null && (
                                  <span
                                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                                      tt.accuracyPct >= 85
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                        : tt.accuracyPct >= 60
                                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                    }`}
                                  >
                                    {tt.correct}D/{tt.wrong}Y · %{tt.accuracyPct}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openQuiz(tt.id)}
                                className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black transition ${
                                  tt.isCompleted
                                    ? 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                                    : 'bg-indigo-500/12 text-indigo-700 hover:bg-indigo-600 hover:text-white dark:text-indigo-300'
                                }`}
                              >
                                {tt.isCompleted ? 'İncele' : 'Çöz'}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Phase 3: Mastery & Remedial */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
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
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Faz 3 · Ustalık & Telafi
                </span>
                <h4 className="m-0 mt-0.5 text-sm font-black text-[var(--color-text)]">
                  {stage.totalQuestions > 0
                    ? `${stage.totalQuestions} Soru · ${stage.correct}D ${stage.wrong}Y ${stage.blank}B`
                    : 'Henüz soru çözülmedi'}
                  {stage.accuracyPct !== null ? ` (%${stage.accuracyPct})` : ''}
                </h4>
                <p className="m-0 mt-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                  {stage.remainingForEval > 0
                    ? `Değerlendirme eşiği için ${stage.remainingForEval} soru daha çözmelisin (min. 20).`
                    : levelKey === 'mastered'
                      ? 'Harika! Bu adımda ustalık seviyesine (≥%85) ulaştın!'
                      : levelKey === 'weak'
                        ? 'Önce yanlışlarına göz at, sonra ek testle eksiklerini kapat.'
                        : '1 pekiştirme testi + yanlış tekrarıyla ustalığa geçebilirsin.'}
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
        </section>
      </div>
    </Modal>
  );
}
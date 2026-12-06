import React from 'react';
import {
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Lock,
  Play,
  PlayCircle,
  ClipboardList,
  Eye,
  Edit,
  RotateCcw,
  AlertCircle,
  Compass
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';

function TestRow({
  test,
  subjectName,
  topicName,
  mistakeItem,
  onOpenMistakeModal,
  isTeacherViewing,
  onStartStudyRoom,
  onStartQuiz,
  onOpenManualTest,
  onReviewTest,
  onOpenEditTest,
  onResetTestResult
}) {
  return (
    <div
      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
        test.isCompleted
          ? 'bg-emerald-500/5 border-emerald-500/30'
          : test.isLocked
          ? 'bg-[var(--color-surface-hover)] border-[var(--color-border)] opacity-75'
          : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-indigo-400/50'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
            test.isCompleted
              ? 'bg-emerald-500 text-white'
              : test.isLocked
              ? 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
              : 'bg-indigo-600 text-white'
          }`}
        >
          {test.isCompleted ? (
            <CheckCircle2 size={16} />
          ) : test.isLocked ? (
            <Lock size={14} />
          ) : (
            test.index
          )}
        </div>

        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[var(--color-text)] truncate">
            {test.name}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--color-text-muted)] mt-0.5">
            <span>📝 {test.questionCount || 20} Soru</span>
            {test.testDueDate && (
              <span className="text-indigo-600 dark:text-indigo-400">📅 {test.testDueDate}</span>
            )}
            {test.bestSub && (
              <span className="flex items-center gap-1">
                <span className="text-emerald-600 dark:text-emerald-400">
                  {test.bestSub.correctCount || 0}D
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  {test.bestSub.wrongCount || 0}Y
                </span>
                <span>{test.bestSub.blankCount || 0}B</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap justify-end">
        {test.isCompleted ? (
          <>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
              %{test.bestScore ?? 0}
            </span>
            {mistakeItem && mistakeItem.wrongCount > 0 && onOpenMistakeModal && (
              <button
                type="button"
                onClick={() => onOpenMistakeModal(mistakeItem)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer border transition-colors ${
                  mistakeItem.pendingCount > 0
                    ? 'bg-amber-500/15 border-amber-500/35 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                    : 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                }`}
                title="Yanlış nedenlerini etiketle"
              >
                <AlertCircle size={12} />
                {mistakeItem.pendingCount > 0
                  ? `${mistakeItem.pendingCount} Hata Etiketle`
                  : `${mistakeItem.wrongCount} Yanlış`}
              </button>
            )}
            <button
              type="button"
              onClick={() => onReviewTest(test)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <Eye size={12} /> İncele
            </button>
            <button
              type="button"
              onClick={() => onOpenManualTest(test, subjectName, topicName)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
            >
              <ClipboardList size={12} /> Manuel
            </button>
            <button
              type="button"
              onClick={(e) => onResetTestResult(test, e)}
              title="Test Sonucunu Sıfırla"
              className="p-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
            >
              <RotateCcw size={12} />
            </button>
          </>
        ) : test.isLocked ? (
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] text-xs font-extrabold">
            <Lock size={12} /> Öğretmen Atamalı
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onOpenManualTest(test, subjectName, topicName)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
            >
              <ClipboardList size={12} /> Manuel Gir
            </button>
            <button
              type="button"
              onClick={() => onStartStudyRoom(test, subjectName, topicName)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold cursor-pointer"
            >
              <Play size={12} fill="currentColor" /> Çalışma Odası
            </button>
            <button
              type="button"
              onClick={() => onStartQuiz(test.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <PlayCircle size={13} /> Testi Başlat
            </button>
          </>
        )}

        {isTeacherViewing && (
          <button
            type="button"
            onClick={() => onOpenEditTest(test)}
            title="Test Ayarlarını Düzenle"
            className="p-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-indigo-500 cursor-pointer"
          >
            <Edit size={13} />
          </button>
        )}
      </div>
    </div>
  );
}

export function BookTestsAccordionView({
  filteredSubjectProgress = [],
  testSearchQuery,
  setTestSearchQuery,
  testStatusFilter,
  setTestStatusFilter,
  openSubjects,
  openTopics,
  onToggleSubject,
  onToggleTopic,
  onExpandAll,
  onCollapseAll,
  onJumpToTopic,
  mistakesByTestMap = {},
  onOpenMistakeModal,
  isTeacherViewing,
  onStartStudyRoom,
  onStartQuiz,
  onOpenManualTest,
  onReviewTest,
  onOpenEditTest,
  onResetTestResult
}) {
  const quickTopics = [];
  filteredSubjectProgress.forEach((subj) => {
    if ((subj.topics || []).length > 0) {
      subj.topics.forEach((tp) => {
        quickTopics.push({
          subjId: subj.id,
          topicId: tp.id,
          label: tp.name,
          completed: tp.completedCount,
          total: tp.totalCount
        });
      });
    } else if ((subj.directTests || []).length > 0) {
      quickTopics.push({
        subjId: subj.id,
        topicId: null,
        label: subj.name,
        completed: subj.completedCount,
        total: subj.totalCount
      });
    }
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Search, Filter & Expand/Collapse Bar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3 sm:p-4 flex flex-col gap-3 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <input
              type="text"
              placeholder="Test veya konu ara..."
              value={testSearchQuery}
              onChange={(e) => setTestSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
              {[
                { id: 'all', label: 'Tümü' },
                { id: 'pending', label: 'Bekleyen' },
                { id: 'completed', label: 'Biten' }
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTestStatusFilter(s.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                    testStatusFilter === s.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onExpandAll}
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-xs font-extrabold text-[var(--color-text)] cursor-pointer"
            >
              Tümünü Aç
            </button>
            <button
              type="button"
              onClick={onCollapseAll}
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-xs font-extrabold text-[var(--color-text)] cursor-pointer"
            >
              Daralt
            </button>
          </div>
        </div>

        {/* Sticky Quick Topic / Fasikül Jump Strip */}
        {quickTopics.length >= 2 && onJumpToTopic && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[var(--color-border)]">
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-[var(--color-text-muted)] shrink-0 pr-1">
              <Compass size={12} className="text-indigo-500" /> Hızlı Git:
            </span>
            {quickTopics.map((qt) => {
              const isDone = qt.total > 0 && qt.completed >= qt.total;
              const isActive = qt.topicId ? Boolean(openTopics[qt.topicId]) : openSubjects[qt.subjId] !== false;
              return (
                <button
                  key={`${qt.subjId}_${qt.topicId || 'direct'}`}
                  type="button"
                  onClick={() => onJumpToTopic(qt.subjId, qt.topicId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-all ${
                    isActive
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                      : isDone
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400 hover:border-emerald-500/50'
                      : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text)] hover:border-indigo-400'
                  }`}
                >
                  <span className="max-w-[160px] truncate">{qt.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}>
                    {qt.completed}/{qt.total}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hierarchy */}
      {filteredSubjectProgress.length === 0 ? (
        <EmptyState
          icon="📚"
          title="Aranan Kriterde Test Bulunamadı"
          description="Arama metnini veya durum filtresini temizleyerek tüm üniteleri görebilirsiniz."
        />
      ) : (
        <div className="flex flex-col gap-3.5">
          {filteredSubjectProgress.map((subj) => {
            const isSubjOpen = openSubjects[subj.id] !== false;
            return (
              <div
                key={subj.id}
                id={`book-subj-${subj.id}`}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm scroll-mt-4"
              >
                <button
                  type="button"
                  onClick={() => onToggleSubject(subj.id)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isSubjOpen ? (
                      <ChevronDown size={18} className="text-indigo-500 shrink-0" />
                    ) : (
                      <ChevronRight size={18} className="text-[var(--color-text-muted)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] truncate">
                        {subj.name}
                      </h3>
                      <p className="m-0 text-xs font-bold text-[var(--color-text-muted)]">
                        {subj.completedCount} / {subj.totalCount} Test Tamamlandı
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold shrink-0">
                    %{subj.pct}
                  </span>
                </button>

                {isSubjOpen && (
                  <div className="p-4 pt-2 border-t border-[var(--color-border)] flex flex-col gap-3">
                    {/* Direct subject tests */}
                    {(subj.directTests || []).length > 0 && (
                      <div className="flex flex-col gap-2">
                        {subj.directTests.map((t) => (
                          <TestRow
                            key={t.id}
                            test={t}
                            subjectName={subj.name}
                            topicName={null}
                            mistakeItem={mistakesByTestMap[String(t.id)]}
                            onOpenMistakeModal={onOpenMistakeModal}
                            isTeacherViewing={isTeacherViewing}
                            onStartStudyRoom={onStartStudyRoom}
                            onStartQuiz={onStartQuiz}
                            onOpenManualTest={onOpenManualTest}
                            onReviewTest={onReviewTest}
                            onOpenEditTest={onOpenEditTest}
                            onResetTestResult={onResetTestResult}
                          />
                        ))}
                      </div>
                    )}

                    {/* Topic Accordions */}
                    {(subj.topics || []).map((topic) => {
                      const isTopicOpen = Boolean(openTopics[topic.id]);
                      return (
                        <div
                          key={topic.id}
                          id={`book-topic-${topic.id}`}
                          className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl overflow-hidden scroll-mt-4"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTopic(topic.id)}
                            className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer hover:bg-[var(--color-surface)]/50 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isTopicOpen ? (
                                <ChevronDown size={15} className="text-indigo-500 shrink-0" />
                              ) : (
                                <ChevronRight
                                  size={15}
                                  className="text-[var(--color-text-muted)] shrink-0"
                                />
                              )}
                              <span className="text-xs sm:text-sm font-extrabold text-[var(--color-text)] truncate">
                                {topic.name}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-extrabold text-[var(--color-text)] shrink-0">
                              {topic.completedCount} / {topic.totalCount}
                            </span>
                          </button>

                          {isTopicOpen && (
                            <div className="p-3 pt-1 flex flex-col gap-2">
                              {topic.tests.map((t) => (
                                <TestRow
                                  key={t.id}
                                  test={t}
                                  subjectName={subj.name}
                                  topicName={topic.name}
                                  mistakeItem={mistakesByTestMap[String(t.id)]}
                                  onOpenMistakeModal={onOpenMistakeModal}
                                  isTeacherViewing={isTeacherViewing}
                                  onStartStudyRoom={onStartStudyRoom}
                                  onStartQuiz={onStartQuiz}
                                  onOpenManualTest={onOpenManualTest}
                                  onReviewTest={onReviewTest}
                                  onOpenEditTest={onOpenEditTest}
                                  onResetTestResult={onResetTestResult}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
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

import React from 'react';
import {
  Target,
  Play,
  PlayCircle,
  ClipboardList,
  Eye,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';

export function BookFocusQueueView({
  focusTestFilter,
  setFocusTestFilter,
  pendingFocusCount,
  completedFocusCount,
  allFocusedCount,
  filteredFocusedTests = [],
  nextIncompleteTest,
  studentId,
  onStartQuiz,
  onStartStudyRoom,
  onOpenManualTest,
  onReviewTest
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Next Up Highlight Banner */}
      {nextIncompleteTest && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Target size={22} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/80 block">
                Sıradaki Önerilen Test
              </span>
              <h3 className="m-0 text-base sm:text-lg font-black truncate">
                {nextIncompleteTest.test?.name}
              </h3>
              <p className="m-0 text-xs font-semibold text-white/85 truncate">
                {nextIncompleteTest.subject?.name}
                {nextIncompleteTest.topic?.name ? ` · ${nextIncompleteTest.topic.name}` : ''} ·{' '}
                {nextIncompleteTest.test?.questionCount || 20} Soru
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onStartStudyRoom(
                  nextIncompleteTest.test,
                  nextIncompleteTest.subject?.name,
                  nextIncompleteTest.topic?.name
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer shadow-sm"
            >
              <Play size={13} fill="currentColor" /> Çalışma Odası
            </button>
            <button
              type="button"
              onClick={() => onStartQuiz(nextIncompleteTest.test.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-700 text-xs font-extrabold cursor-pointer shadow-sm"
            >
              <PlayCircle size={14} /> Hemen Çöz
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenManualTest(
                  nextIncompleteTest.test,
                  nextIncompleteTest.subject?.name,
                  nextIncompleteTest.topic?.name
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold cursor-pointer"
            >
              <ClipboardList size={13} /> Optik / Manuel
            </button>
          </div>
        </div>
      )}

      {/* Filter Pills */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-1.5 flex items-center gap-1.5 shadow-sm">
        {[
          { id: 'pending', label: `Bekleyenler (${pendingFocusCount})` },
          { id: 'completed', label: `Tamamlananlar (${completedFocusCount})` },
          { id: 'all', label: `Tümü (${allFocusedCount})` }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFocusTestFilter(f.id)}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              focusTestFilter === f.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Focused Queue List */}
      {filteredFocusedTests.length === 0 ? (
        <EmptyState
          icon="🎯"
          title="Bu Listede Test Bulunmuyor"
          description="Tüm testleri tamamladınız veya başka bir filtre seçebilirsiniz."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredFocusedTests.map((test, idx) => (
            <div
              key={`${test.id}_${idx}`}
              className={`bg-[var(--color-surface)] border rounded-2xl p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                test.isCompleted ? 'border-emerald-500/35' : 'border-[var(--color-border)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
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
                    <Lock size={15} />
                  ) : (
                    test.index || idx + 1
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[var(--color-text)] truncate">
                    {test.name}
                  </div>
                  <div className="text-xs font-semibold text-[var(--color-text-muted)] truncate">
                    {test.subjectName}
                    {test.topicName ? ` › ${test.topicName}` : ''} · {test.questionCount || 20} Soru
                    {test.bestSub &&
                      ` · (${test.bestSub.correctCount || 0}D ${test.bestSub.wrongCount || 0}Y ${
                        test.bestSub.blankCount || 0
                      }B)`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                {test.isCompleted ? (
                  <>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
                      %{test.bestScore ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => onReviewTest(test)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Eye size={12} /> İncele
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenManualTest(test, test.subjectName, test.topicName)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                    >
                      <ClipboardList size={12} /> Düzenle
                    </button>
                  </>
                ) : test.isLocked ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] text-xs font-extrabold">
                    <Lock size={12} /> Atanmadı
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenManualTest(test, test.subjectName, test.topicName)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                    >
                      <ClipboardList size={12} /> Manuel
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartStudyRoom(test, test.subjectName, test.topicName)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Play size={12} fill="currentColor" /> Odada Başlat
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartQuiz(test.id)}
                      data-student-id={studentId}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <PlayCircle size={13} /> Testi Çöz
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

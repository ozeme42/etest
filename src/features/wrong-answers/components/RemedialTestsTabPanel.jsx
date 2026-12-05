import React from 'react';
import {
  Scissors,
  Table,
  LayoutGrid,
  Calendar,
  Sparkles,
  RotateCcw,
  Eye,
  Zap,
  Lock,
  Play,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { toUUID } from '../../../services/supabaseService';
import { getRemedialLockStatus } from '../../../services/remedialSpacedRepetitionService';
import { DAYS_LIST, getSubjectBadge } from '../domain/wrongAnswersSelectors';
import { EmptyState } from '../../../components/v2';

function computeTestRowMeta({ test, submissions = [], currentStudentId }) {
  const testIdStr = String(test.id || '');
  const testUuid = toUUID(testIdStr);

  const sub = (submissions || []).find((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
    const sId = String(s.testId || s.hwId || s.id || '');
    const sStudentId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
    const matchStudent =
      sStudentId === String(currentStudentId) ||
      (toUUID(currentStudentId) && sStudentId === String(toUUID(currentStudentId)));
    if (!matchStudent) return false;
    return sId === testIdStr || (testUuid && toUUID(sId) === testUuid);
  });

  const isSolved = Boolean(sub);
  const totalQ = test.questionCount || test.totalQuestions || test.questionsList?.length || 1;
  const correctCount = sub?.correctCount ?? sub?.correct ?? 0;
  const wrongCount = sub?.wrongCount ?? sub?.wrong ?? 0;
  const blankCount =
    sub?.emptyCount ?? sub?.blankCount ?? Math.max(0, totalQ - correctCount - wrongCount);
  const scorePct =
    sub?.scorePercentage !== undefined
      ? sub.scorePercentage
      : totalQ > 0
      ? Math.round((correctCount / totalQ) * 100)
      : 0;
  const isTeacherAssigned = Boolean(
    test.teacherAssigned ||
      test.isTeacherRemedial ||
      test.assignedTeacherId ||
      test.createdBy === 'teacher' ||
      test.source === 'teacher'
  );

  return {
    sub,
    isSolved,
    totalQ,
    correctCount,
    wrongCount,
    blankCount,
    scorePct,
    isTeacherAssigned
  };
}

export function RemedialTestsTabPanel({
  remedialTests = [],
  submissions = [],
  currentUser,
  currentStudentId,
  remedialViewMode,
  setRemedialViewMode,
  openDaySelectorId,
  setOpenDaySelectorId,
  onOpenSlicer,
  onAddTestToProgram,
  onAddSpacedPlan,
  onPracticeMistakes,
  onDeleteRemedialTest,
  onNavigate
}) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-sm shadow-rose-500/25 shrink-0">
            <Scissors size={18} />
          </div>
          <div>
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
              Özel & Atanan Telafi Testlerim ({remedialTests.length})
            </h3>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              PDF&apos;den kırpılan veya öğretmeninizin atadığı birebir telafi testleri
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenSlicer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white text-xs font-extrabold shadow-sm shadow-rose-500/25 cursor-pointer"
          >
            <Scissors size={14} /> PDF Soru Kırp &amp; Test Yap
          </button>

          <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setRemedialViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                remedialViewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <Table size={13} /> Tablo
            </button>
            <button
              type="button"
              onClick={() => setRemedialViewMode('cards')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                remedialViewMode === 'cards'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <LayoutGrid size={13} /> Kartlar
            </button>
          </div>
        </div>
      </div>

      {remedialTests.length === 0 ? (
        <EmptyState
          icon={<Scissors size={28} className="text-rose-500" />}
          title="Henüz Telafi Testi Bulunmuyor"
          description="Yanlış yaptığınız soruları PDF Soru Kırpıcı ile kesip kendinize özel telafi testi oluşturabilirsiniz."
          action={
            <button
              type="button"
              onClick={onOpenSlicer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
            >
              <Scissors size={15} /> İlk Telafi Testini Oluştur
            </button>
          }
        />
      ) : remedialViewMode === 'table' ? (
        <div className="overflow-x-auto border border-[var(--color-border)] rounded-2xl">
          <table className="w-full border-collapse min-w-[780px] text-xs">
            <thead>
              <tr className="bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] text-[11px] font-extrabold uppercase text-[var(--color-text-muted)]">
                <th className="text-left px-4 py-3">Ders &amp; Test</th>
                <th className="text-left px-4 py-3">Hazırlayan</th>
                <th className="text-left px-4 py-3">Durum &amp; Net</th>
                <th className="text-left px-4 py-3">Programa Ekle</th>
                <th className="text-right px-4 py-3">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {remedialTests.map((test, idx) => {
                const {
                  sub,
                  isSolved,
                  totalQ,
                  correctCount,
                  wrongCount,
                  blankCount,
                  scorePct,
                  isTeacherAssigned
                } = computeTestRowMeta({ test, submissions, currentStudentId });
                const badge = getSubjectBadge(test.subject);
                const lockStatus = !isSolved
                  ? getRemedialLockStatus(test, null, submissions, currentStudentId)
                  : { isLocked: false };
                const canDelete =
                  currentUser?.role === 'teacher' ||
                  currentUser?.role === 'admin' ||
                  (!isTeacherAssigned && test.createdBy === currentUser?.id);

                return (
                  <tr
                    key={test.id || idx}
                    className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${badge.pillClass}`}
                        >
                          {test.subject || 'Genel'}
                        </span>
                        <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                          📝 {totalQ} Soru
                        </span>
                      </div>
                      <div className="font-extrabold text-sm text-[var(--color-text)]">
                        {test.title || test.name || 'Özel Telafi Testi'}
                      </div>
                      {test.bookTitle && (
                        <div className="text-[11px] font-semibold text-[var(--color-text-muted)] mt-0.5">
                          📚 {test.bookTitle}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {isTeacherAssigned ? (
                        <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25 font-extrabold">
                          👨‍🏫 Öğretmen Atadı
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/25 font-extrabold">
                          👤 Kendi Hazırladığım
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {isSolved ? (
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold">
                              <CheckCircle2 size={11} /> %{scorePct} Başarı
                            </span>
                            <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                              Net: {(correctCount - wrongCount / 3).toFixed(2)}
                            </span>
                          </div>
                          <div className="text-[11px] font-extrabold flex gap-2 text-[var(--color-text-muted)]">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ✓ {correctCount} D
                            </span>
                            <span className="text-rose-600 dark:text-rose-400">✗ {wrongCount} Y</span>
                            <span>— {blankCount} B</span>
                          </div>
                        </div>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-extrabold">
                          ⏳ Çözülmedi
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenDaySelectorId(openDaySelectorId === test.id ? null : test.id)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[11px] font-extrabold cursor-pointer"
                      >
                        <Calendar size={12} /> Programa Ekle
                      </button>

                      {openDaySelectorId === test.id && (
                        <div className="mt-2 p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xl flex flex-col gap-2 min-w-[230px]">
                          <div className="grid grid-cols-7 gap-1">
                            {DAYS_LIST.map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => onAddTestToProgram(test, d)}
                                className="py-1 rounded-md bg-[var(--color-surface-hover)] hover:bg-indigo-600 hover:text-white text-[10px] font-extrabold text-[var(--color-text)] cursor-pointer transition-colors"
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddSpacedPlan(test)}
                            className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-extrabold cursor-pointer"
                          >
                            <Sparkles size={11} /> 1, 3 ve 7 Günlük Plan Ekle
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isSolved ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  `/quiz/${test.id}?studentId=${currentStudentId}&retake=true&mode=solve`,
                                  { state: { from: '/student/wrong-answers', retake: true, mode: 'solve' } }
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-extrabold cursor-pointer"
                            >
                              <RotateCcw size={12} /> Tekrar Çöz
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  `/quiz-review/${test.id}?studentId=${currentStudentId}&submissionId=${sub.id}`,
                                  { state: { from: '/student/wrong-answers' } }
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] font-extrabold cursor-pointer"
                            >
                              <Eye size={12} /> İncele
                            </button>
                            {(wrongCount > 0 || blankCount > 0) && (
                              <button
                                type="button"
                                onClick={() => onPracticeMistakes(test, sub)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white font-extrabold cursor-pointer"
                              >
                                <Zap size={12} fill="currentColor" /> Yanlışlar ({wrongCount + blankCount})
                              </button>
                            )}
                          </>
                        ) : lockStatus.isLocked ? (
                          <button
                            type="button"
                            onClick={() => alert(lockStatus.lockMessage)}
                            title={lockStatus.lockMessage}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-[var(--color-text-muted)] font-extrabold cursor-pointer"
                          >
                            <Lock size={12} className="text-amber-500" />
                            {lockStatus.daysLeft === 1 ? 'Yarın Açılacak' : lockStatus.formattedDate}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate(
                                `/quiz/${test.id}?studentId=${currentStudentId}&mode=solve`,
                                { state: { from: '/student/wrong-answers', mode: 'solve' } }
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold cursor-pointer"
                          >
                            <Play size={12} fill="currentColor" /> Testi Çöz
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) =>
                              onDeleteRemedialTest(test.id, test.title || test.name, e)
                            }
                            title="Bu Telafi Testini Sil"
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {remedialTests.map((test, idx) => {
            const {
              sub,
              isSolved,
              totalQ,
              correctCount,
              wrongCount,
              blankCount,
              scorePct,
              isTeacherAssigned
            } = computeTestRowMeta({ test, submissions, currentStudentId });
            const badge = getSubjectBadge(test.subject);
            const lockStatus = !isSolved
              ? getRemedialLockStatus(test, null, submissions, currentStudentId)
              : { isLocked: false };

            return (
              <div
                key={test.id || idx}
                className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${badge.pillClass}`}
                  >
                    {test.subject || 'Genel'} · {totalQ} Soru
                  </span>
                  <span className="text-[11px] font-extrabold text-[var(--color-text-muted)]">
                    {isTeacherAssigned ? '👨‍🏫 Öğretmen' : '👤 Bireysel'}
                  </span>
                </div>

                <div>
                  <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)]">
                    {test.title || test.name || 'Özel Telafi Testi'}
                  </h4>
                  {test.bookTitle && (
                    <p className="m-0 text-xs text-[var(--color-text-muted)] mt-0.5">
                      📚 {test.bookTitle}
                    </p>
                  )}
                </div>

                {isSolved ? (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-extrabold">
                    <span className="text-emerald-600 dark:text-emerald-400">%{scorePct} Başarı</span>
                    <span>
                      ✓{correctCount} ✗{wrongCount} —{blankCount}
                    </span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                    ⏳ Henüz çözülmedi
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-2 border-t border-[var(--color-border)]">
                  {isSolved ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            `/quiz/${test.id}?studentId=${currentStudentId}&retake=true&mode=solve`,
                            { state: { from: '/student/wrong-answers', retake: true, mode: 'solve' } }
                          )
                        }
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <RotateCcw size={12} /> Tekrar Çöz
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            `/quiz-review/${test.id}?studentId=${currentStudentId}&submissionId=${sub.id}`,
                            { state: { from: '/student/wrong-answers' } }
                          )
                        }
                        className="inline-flex items-center gap-1 py-2 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                      >
                        <Eye size={12} /> İncele
                      </button>
                    </>
                  ) : lockStatus.isLocked ? (
                    <button
                      type="button"
                      onClick={() => alert(lockStatus.lockMessage)}
                      className="w-full inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] text-xs font-extrabold cursor-pointer"
                    >
                      <Lock size={12} className="text-amber-500" />
                      {lockStatus.daysLeft === 1 ? 'Yarın Açılacak' : lockStatus.formattedDate}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/quiz/${test.id}?studentId=${currentStudentId}&mode=solve`, {
                          state: { from: '/student/wrong-answers', mode: 'solve' }
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Play size={12} fill="currentColor" /> Testi Çöz
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

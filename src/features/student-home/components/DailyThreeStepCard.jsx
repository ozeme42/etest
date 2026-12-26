import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Map as MapIcon,
  Repeat,
  Sparkles
} from 'lucide-react';
import { useCoaching } from '../../../context/CoachingContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useUser } from '../../../context/UserContext';
import { toUUID, dbGetTopicMatrixConfig } from '../../../services/supabaseService';
import { buildTopicMatrix, loadTopicMatrixConfigLocal, saveTopicMatrixConfigLocal } from '../../topic-matrix/domain/topicMatrixSelectors';

/**
 * Öğrencinin Bugün ekranında sadece 3 net adım gösteren kompakt kart:
 * 1. Çalış (konu çalışması) -> 2. Çöz (sıradaki kaynak testi) -> 3. Eksik Kapat (zayıf tema / yanlışlar)
 * Veriler öğretmen tarafındaki /topic-matrix ekranıyla aynı kaynaktan gelir.
 */
export default function DailyThreeStepCard({
  student,
  todayItems = [],
  onNavigate
}) {
  const { coachingProfiles = [] } = useCoaching() || {};
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};
  const { users = [] } = useUser() || {};
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());

  useEffect(() => {
    let alive = true;
    dbGetTopicMatrixConfig().then((remote) => {
      if (alive && remote) {
        setMatrixConfig(saveTopicMatrixConfigLocal(remote));
      }
    });
    return () => { alive = false; };
  }, []);

  const activeProfile = useMemo(() => {
    if (!student) return null;
    const sId = String(student.id);
    const sUuid = toUUID(sId);
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.student_id || '');
        return pSid === sId || (sUuid && toUUID(pSid) === sUuid);
      }) || null
    );
  }, [coachingProfiles, student]);

  const matrix = useMemo(() => {
    if (!student) return null;
    return buildTopicMatrix({
      student,
      coachingProfile: activeProfile,
      books,
      bookTests,
      submissions,
      users,
      matrixConfig
    });
  }, [student, activeProfile, books, bookTests, submissions, users, matrixConfig]);

  const steps = useMemo(() => {
    const items = Array.isArray(todayItems) ? todayItems : [];
    const studyTask = items.find((it) => it && (it.type === 'study' || /konu çalış/i.test(it.title || '')));
    const testTask = items.find(
      (it) =>
        it &&
        (it.type === 'test' || it.bookTestId || it.testId) &&
        !/telafi|tekrar/i.test(it.title || '')
    );
    const remedialTask = items.find(
      (it) => it && (it.type === 'remedial' || it.type === 'review' || /telafi|tekrar|yanlış/i.test(it.title || ''))
    );

    const allThemes = matrix ? matrix.subjects.flatMap((s) => s.themes) : [];
    const firstUnstudiedTheme = allThemes.find((t) => t.studyStatus !== 'completed' && t.nextTopicToStudy) || null;
    const firstThemeWithTest = allThemes.find((t) => t.nextUnsolvedTest) || null;
    const weakestTheme = allThemes
      .filter((t) => t.level.key === 'weak')
      .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))[0] || null;

    // 1. Çalış
    const studyDone = Boolean(studyTask?.done);
    const studyTitle = studyTask
      ? studyTask.title
      : firstUnstudiedTheme
        ? firstUnstudiedTheme.nextTopicToStudy.title
        : 'Tüm konular çalışıldı!';
    const studySub = studyTask
      ? studyTask.subject || 'Bugünkü çalışma'
      : firstUnstudiedTheme
        ? `${firstUnstudiedTheme.subjectEmoji} ${firstUnstudiedTheme.name}`
        : 'İstersen kısa tekrar yapabilirsin';

    // 2. Çöz
    const solveDone = Boolean(testTask?.done);
    const solveBookId = testTask?.bookId || firstThemeWithTest?.nextUnsolvedTest?.bookId || null;
    const solveTitle = testTask
      ? testTask.title
      : firstThemeWithTest
        ? firstThemeWithTest.nextUnsolvedTest.name
        : 'Bekleyen kaynak testi yok';
    const solveSub = testTask
      ? testTask.bookTitle || testTask.subject || 'Bugünkü test'
      : firstThemeWithTest
        ? `${firstThemeWithTest.subjectEmoji} ${firstThemeWithTest.nextUnsolvedTest.bookTitle}`
        : 'Harika ilerliyorsun!';

    // 3. Eksik Kapat
    const remedialDone = Boolean(remedialTask?.done) || (!remedialTask && !weakestTheme);
    const remedialBookId = remedialTask?.bookId || weakestTheme?.nextUnsolvedTest?.bookId || null;
    const remedialTitle = remedialTask
      ? remedialTask.title
      : weakestTheme
        ? `${weakestTheme.name} (%${weakestTheme.accuracyPct})`
        : 'Zayıf tema yok ✓';
    const remedialSub = remedialTask
      ? remedialTask.subject || 'Bugünkü telafi görevi'
      : weakestTheme
        ? `${weakestTheme.subjectEmoji} ${weakestTheme.subjectName} · Tekrar + ek test`
        : 'Yanlış havuzundan kısa gözden geçirme';

    return [
      {
        key: 'study',
        number: 1,
        label: 'Çalış',
        icon: BookOpen,
        done: studyDone,
        title: studyTitle,
        sub: studySub,
        tone: 'indigo',
        onClick: () => onNavigate?.('/student/konu-takibi')
      },
      {
        key: 'solve',
        number: 2,
        label: 'Çöz',
        icon: ClipboardCheck,
        done: solveDone,
        title: solveTitle,
        sub: solveSub,
        tone: 'emerald',
        onClick: () => onNavigate?.(solveBookId ? `/student/books/${solveBookId}` : '/student/books')
      },
      {
        key: 'close',
        number: 3,
        label: 'Eksik Kapat',
        icon: Repeat,
        done: remedialDone,
        hasAlert: Boolean(weakestTheme && !remedialDone),
        title: remedialTitle,
        sub: remedialSub,
        tone: weakestTheme && !remedialDone ? 'rose' : 'amber',
        onClick: () =>
          onNavigate?.(
            remedialBookId ? `/student/books/${remedialBookId}` : '/student/wrong-answers'
          )
      }
    ];
  }, [todayItems, matrix, onNavigate]);

  if (!student) return null;

  const doneCount = steps.filter((s) => s.done).length;

  const toneStyles = {
    indigo: 'border-indigo-500/20 bg-indigo-500/[0.06] hover:border-indigo-500/45',
    emerald: 'border-emerald-500/20 bg-emerald-500/[0.06] hover:border-emerald-500/45',
    rose: 'border-rose-500/25 bg-rose-500/[0.07] hover:border-rose-500/50',
    amber: 'border-amber-500/20 bg-amber-500/[0.06] hover:border-amber-500/45'
  };

  const iconTone = {
    indigo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
  };

  return (
    <section
      aria-label="Bugünkü 3 adım"
      className="sh-card mb-4 overflow-hidden p-3.5 sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
            <Sparkles size={15} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-black leading-tight text-[var(--color-text-primary)]">
              Bugünkü 3 Adım
            </h2>
            <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              Sırayla çalış → test çöz → eksiğini kapat
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate?.('/student/macera')}
            className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-black text-amber-700 transition hover:bg-amber-500 hover:text-white dark:text-amber-300"
          >
            <MapIcon size={12} aria-hidden="true" />
            Harita
          </button>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
              doneCount === 3
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
            }`}
          >
            {doneCount}/3 Tamam
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.key}
              type="button"
              onClick={step.onClick}
              className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                step.done
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06] opacity-90'
                  : toneStyles[step.tone]
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${
                      step.done
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : iconTone[step.tone]
                    }`}
                  >
                    {step.done ? <CheckCircle2 size={14} /> : <Icon size={14} />}
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    {step.number}. {step.label}
                  </span>
                </div>
                <ArrowRight
                  size={13}
                  className="shrink-0 text-[var(--color-text-secondary)] transition-transform group-hover:translate-x-0.5"
                />
              </div>

              <div className="line-clamp-2 text-xs font-bold leading-snug text-[var(--color-text-primary)]">
                {step.title}
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
                {step.sub}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

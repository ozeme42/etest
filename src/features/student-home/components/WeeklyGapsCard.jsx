import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Map as MapIcon,
  Target
} from 'lucide-react';
import { useCoaching } from '../../../context/CoachingContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useUser } from '../../../context/UserContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { toUUID, dbGetTopicMatrixConfig } from '../../../services/supabaseService';
import {
  buildTopicMatrix,
  loadTopicMatrixConfigLocal,
  saveTopicMatrixConfigLocal
} from '../../topic-matrix/domain/topicMatrixSelectors';
import { computeMebPaceSummary } from '../../../utils/mebPaceHelper';

/**
 * Sade Eksik Radar kartı:
 * 1) Öncelikli zayıf temaları (<%60 başarı, min 20 soru) gösterir -> tek tık Haritada Aç
 * 2) Zayıf tema yoksa MEB'de geride kalan dersleri öne çıkarır
 * 3) Her şey yolundaysa gelişen/sıradaki temayı sakin şekilde önerir
 */
export default function WeeklyGapsCard({
  student,
  gradeLevel = 5,
  onNavigate
}) {
  const { coachingProfiles = [] } = useCoaching() || {};
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};
  const { users = [] } = useUser() || {};
  const { data: curData } = useCurriculum() || {};
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());

  useEffect(() => {
    let alive = true;
    dbGetTopicMatrixConfig().then((remote) => {
      if (alive && remote) setMatrixConfig(saveTopicMatrixConfigLocal(remote));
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

  const weakThemes = useMemo(() => {
    if (!student) return [];
    const matrix = buildTopicMatrix({
      student,
      coachingProfile: activeProfile,
      books,
      bookTests,
      submissions,
      users,
      matrixConfig
    });
    return matrix.subjects
      .flatMap((s) => s.themes)
      .filter((t) => t.level?.key === 'weak')
      .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))
      .slice(0, 3);
  }, [student, activeProfile, books, bookTests, submissions, users, matrixConfig]);

  const behindSubjects = useMemo(() => {
    if (!student) return [];
    const pace = computeMebPaceSummary({
      studentId: student.id,
      coachingProfile: activeProfile,
      gradeLevel,
      curData
    });
    return pace.subjects.filter((s) => s.behindCount > 0).sort((a, b) => b.behindCount - a.behindCount).slice(0, 3);
  }, [student, activeProfile, gradeLevel, curData]);

  if (!student) return null;

  const hasWeak = weakThemes.length > 0;
  const hasBehind = behindSubjects.length > 0;

  return (
    <section aria-label="Eksik radar" className="sh-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${
              hasWeak || hasBehind
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-300'
                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
            }`}
          >
            {hasWeak || hasBehind ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          </span>
          <div>
            <h3 className="m-0 text-sm font-black text-[var(--color-text)]">Eksik Radarı</h3>
            <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
              {hasWeak
                ? 'Önce bu temaları güçlendir'
                : hasBehind
                  ? 'MEB planında geride kalanlar'
                  : 'Şu an kritik eksik yok'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate?.('/student/wrong-answers')}
          className="text-[11px] font-black text-indigo-600 hover:underline dark:text-indigo-300"
        >
          Yanlışlar
        </button>
      </div>

      {hasWeak ? (
        <ul className="m-0 list-none space-y-2 p-0">
          {weakThemes.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onNavigate?.(`/student/macera?island=${encodeURIComponent(t.subjectCanon)}`)}
                className="group flex w-full items-center justify-between gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3 py-2 text-left transition hover:border-rose-500/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-black text-[var(--color-text)]">
                    {t.subjectEmoji} {t.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                    %{t.accuracyPct ?? 0} başarı · {t.correct}D {t.wrong}Y
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : hasBehind ? (
        <ul className="m-0 list-none space-y-2 p-0">
          {behindSubjects.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onNavigate?.('/student/meb-curriculum')}
                className="group flex w-full items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2 text-left transition hover:border-amber-500/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-black text-[var(--color-text)]">
                    {s.emoji} {s.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    MEB planından {s.behindCount} konu geride
                  </div>
                </div>
                <CalendarDays size={14} className="shrink-0 text-amber-600 dark:text-amber-300" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
            <Target size={14} /> Harika gidiyorsun!
          </div>
          <p className="m-0 mt-1 text-[11px] font-medium text-[var(--color-text-muted)]">
            Zayıf tema veya MEB eksiğin görünmüyor. Sıradaki adıma geçebilirsin.
          </p>
          <button
            type="button"
            onClick={() => onNavigate?.('/student/macera')}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-black text-white transition hover:bg-emerald-700"
          >
            <MapIcon size={12} /> Haritada İlerle
          </button>
        </div>
      )}
    </section>
  );
}
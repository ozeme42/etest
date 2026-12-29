import React, { useMemo } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Map as MapIcon,
  TrendingDown,
  TrendingUp,
  Zap
} from 'lucide-react';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useCoaching } from '../../../context/CoachingContext';
import { toUUID } from '../../../services/supabaseService';
import { computeMebPaceSummary } from '../../../utils/mebPaceHelper';
import { formatStudyMinutes } from '../../../utils/studySessionStats';
import { buildTodayFocusSummary } from '../domain/todayFocus';

/**
 * Sade öğrenci komuta kartı:
 * 1) MEB haftalık senkron durumu (+6 ders mini şeridi)
 * 2) Tek satır bugün özeti (Soru · Süre · Haftalık %)
 * 3) Ana eylemler (Öğrenme Haritası · MEB Takvimi · Hızlı Ekle · Soru Gir)
 */
export default function MebSyncFocusCard({
  student,
  gradeLevel = 5,
  summary = null,
  onNavigate,
  onOpenQuickAdd,
  onOpenManualTest
}) {
  const { data: curData } = useCurriculum() || {};
  const { coachingProfiles = [] } = useCoaching() || {};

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

  const pace = useMemo(
    () =>
      computeMebPaceSummary({
        studentId: student?.id,
        coachingProfile: activeProfile,
        gradeLevel,
        curData
      }),
    [student?.id, activeProfile, gradeLevel, curData]
  );

  const s = summary || buildTodayFocusSummary();
  const todayMinutesLabel = formatStudyMinutes(s.todayMinutes);

  const weekLabel = pace.activeWeekRow
    ? pace.activeWeekRow.isBreak
      ? pace.activeWeekRow.title || 'Tatil Haftası'
      : `${pace.activeWeekRow.weekNo}. Hafta · ${pace.activeWeekRow.dateRange || ''}`
    : `${gradeLevel}. Sınıf MEB Takvimi`;

  const statusMeta =
    pace.syncStatus === 'behind'
      ? {
          label: `${pace.behindCount} konu geride`,
          cls: 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300',
          icon: TrendingDown
        }
      : pace.syncStatus === 'ahead'
        ? {
            label: `${pace.aheadCount} konu ileride`,
            cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
            icon: TrendingUp
          }
        : {
            label: "MEB'le senkron",
            cls: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
            icon: CheckCircle2
          };
  const StatusIcon = statusMeta.icon;

  return (
    <section
      aria-label="MEB senkron ve bugün özeti"
      className="sh-card mb-4 overflow-hidden p-4 sm:p-5"
    >
      {/* Top Row: MEB Week + Status + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
            <CalendarDays size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-sm font-black tracking-tight text-[var(--color-text)] sm:text-base">
                {weekLabel}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-black ${statusMeta.cls}`}
              >
                <StatusIcon size={12} aria-hidden="true" />
                {statusMeta.label}
              </span>
            </div>
            <p className="m-0 mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
              MEB ilerleme: {pace.expectedDoneCount}/{pace.expectedCount} planlanan konu (%{pace.expectedPct})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate?.('/student/macera')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95"
          >
            <MapIcon size={14} aria-hidden="true" />
            Öğrenme Haritam
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('/student/meb-curriculum')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] transition hover:border-indigo-400"
          >
            MEB Planı
          </button>
          {onOpenManualTest && (
            <button
              type="button"
              onClick={onOpenManualTest}
              aria-label="Soru gir"
              title="Soru gir"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-[var(--color-text)]"
            >
              <ClipboardCheck size={14} aria-hidden="true" />
            </button>
          )}
          {onOpenQuickAdd && (
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-2 text-xs font-black text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Zap size={13} strokeWidth={2.5} aria-hidden="true" />
              Ekle
            </button>
          )}
        </div>
      </div>

      {/* Middle Row: 6-Subject MEB Sync Mini Pills */}
      <div className="mt-3.5 flex gap-1.5 overflow-x-auto pb-0.5">
        {pace.subjects.map((subj) => {
          const toneCls =
            subj.behindCount > 0
              ? 'border-rose-500/30 bg-rose-500/[0.08] text-rose-700 dark:text-rose-300'
              : subj.aheadCount > 0
                ? 'border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300'
                : 'border-[var(--color-border)] bg-[var(--color-bg)]/70 text-[var(--color-text-muted)]';
          const badge =
            subj.behindCount > 0
              ? `−${subj.behindCount}`
              : subj.aheadCount > 0
                ? `+${subj.aheadCount}`
                : '✓';

          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => onNavigate?.('/student/meb-curriculum')}
              title={subj.currentTopic ? `${subj.name}: ${subj.currentTopic}` : subj.name}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition hover:border-indigo-400 ${toneCls}`}
            >
              <span>{subj.emoji}</span>
              <span>{subj.shortName}</span>
              <span className="rounded-md bg-[var(--color-surface)]/80 px-1 py-0.5 text-[10px] font-black">
                {badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Compact KPI Strip (replaces bulky TodayFocusSummary) */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
            Bugün Soru
          </span>
          <strong className="text-base font-black leading-tight text-[var(--color-text)] sm:text-lg">
            {s.todayQuestions.toLocaleString('tr-TR')}
          </strong>
        </div>
        <div className="flex flex-col border-l border-[var(--color-border)] pl-3">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
            Bugün Süre
          </span>
          <strong className="text-base font-black leading-tight text-[var(--color-text)] sm:text-lg">
            {todayMinutesLabel}
          </strong>
        </div>
        <div className="flex flex-col border-l border-[var(--color-border)] pl-3">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
              Haftalık
            </span>
            <span className="text-xs font-black text-indigo-600 dark:text-indigo-300">
              %{s.weeklyPct}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${Math.max(4, s.weeklyPct)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
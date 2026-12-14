import React from 'react';
import { Eye, MessageSquare, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Glassmorphic teacher/admin student preview switcher and compact coaching alert bar.
 */
export default function StudentPreviewBar({
  isTeacherPreview,
  studentMembers = [],
  selectedStudent,
  onSelectStudent,
  coachSummary
}) {
  const navigate = useNavigate();

  if (!isTeacherPreview && !coachSummary?.hasNote && !(coachSummary?.meetingCount > 0)) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      {isTeacherPreview && studentMembers.length > 1 && (
        <div className="flex flex-1 items-center gap-2.5 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-3.5 py-2 shadow-2xs backdrop-blur-xl">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-500/12 px-2 py-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
            <Eye size={13} />
            <span>Önizlenen Öğrenci</span>
          </span>
          <select
            value={selectedStudent?.id || ''}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            {studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.className ? `(${s.className})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {(coachSummary?.hasNote || coachSummary?.meetingCount > 0) && (
        <button
          type="button"
          onClick={() => navigate('/my-coaching')}
          className="inline-flex items-center justify-between gap-2 rounded-[20px] border border-amber-500/30 bg-gradient-to-r from-amber-500/12 via-orange-500/8 to-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-amber-700 shadow-2xs backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-amber-400/60 dark:text-amber-300"
        >
          <span className="inline-flex items-center gap-2">
            <MessageSquare size={14} className="shrink-0" />
            <span>
              {coachSummary.meetingCount > 0
                ? `${coachSummary.meetingCount} koçluk görüşmesi`
                : 'Koçundan yeni not var'}
            </span>
          </span>
          <ChevronRight size={14} className="shrink-0 opacity-75" />
        </button>
      )}
    </div>
  );
}
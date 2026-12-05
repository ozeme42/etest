import React from 'react';
import { Eye, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Teacher/admin preview switcher and compact coaching alert bar.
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
        <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-[var(--color-primary)]">
            <Eye size={14} />
            Önizlenen Öğrenci:
          </span>
          <select
            value={selectedStudent?.id || ''}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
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
          className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-500/15 dark:text-amber-300"
        >
          <MessageSquare size={14} />
          <span>
            {coachSummary.meetingCount > 0
              ? `${coachSummary.meetingCount} koçluk görüşmesi`
              : 'Koçundan yeni not var'}
          </span>
        </button>
      )}
    </div>
  );
}

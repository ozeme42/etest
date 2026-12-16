import React from 'react';
import { Eye, MessageSquare, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Öğretmen/admin önizleme öğrenci seçicisi ve koçluk bildirim satırı.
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
    <div className="overflow-hidden rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.04] divide-y divide-[var(--color-border)] sm:flex sm:items-center sm:justify-between sm:divide-y-0 sm:divide-x">
      {isTeacherPreview && studentMembers.length > 1 && (
        <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 sm:px-4">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-500/15 px-2 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Öğrenci:</span>
          </span>
          <select
            aria-label="Önizlenen öğrenci seçimi"
            value={selectedStudent?.id || ''}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-[36px] sm:text-sm"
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
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 bg-amber-500/[0.08] px-3 py-2.5 text-sm font-medium text-amber-800 transition hover:bg-amber-500/15 dark:text-amber-300 sm:w-auto sm:px-4"
        >
          <span className="inline-flex min-w-0 items-center gap-2">
            <MessageSquare className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="truncate">
              {coachSummary.meetingCount > 0
                ? `Durum: ${coachSummary.meetingCount} koçluk görüşmesi`
                : 'Durum: Koçundan yeni not var'}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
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
    <div className="sh-preview">
      {isTeacherPreview && studentMembers.length > 1 && (
        <div className="sh-preview-select">
          <span className="sh-preview-label">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Öğrenci:</span>
          </span>
          <select
            aria-label="Önizlenen öğrenci seçimi"
            value={selectedStudent?.id || ''}
            onChange={(e) => onSelectStudent(e.target.value)}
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
          className="sh-preview-coach"
        >
          <span>
            <MessageSquare className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              {coachSummary.meetingCount > 0
                ? `${coachSummary.meetingCount} koçluk görüşmesi`
                : 'Koçundan yeni not var'}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

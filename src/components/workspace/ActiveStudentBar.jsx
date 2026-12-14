import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Calendar, BookOpen, Map, Users, Sparkles } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import { getAvatarBg } from '../../config/subjectThemes';

/**
 * Unified student-context switcher ribbon shared across Teacher & Admin management modules.
 * Selecting a student updates WorkspaceContext everywhere so navigation never drops target context.
 */
export default function ActiveStudentBar({ onStudentChange = null, compact = false, className = '' }) {
  const { currentUser } = useAuth();
  const {
    availableStudents,
    selectedStudent,
    selectedStudentId,
    selectStudent,
    openStudentWorkspace,
    openStudentPreview
  } = useWorkspace();
  const navigate = useNavigate();

  if (!currentUser || currentUser.role === 'student' || availableStudents.length === 0) {
    return null;
  }

  const handleChange = (e) => {
    const nextId = e.target.value;
    selectStudent(nextId);
    if (typeof onStudentChange === 'function') {
      onStudentChange(nextId);
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-3.5 py-2.5 shadow-sm backdrop-blur-xl ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white shadow-sm"
          style={{ background: getAvatarBg((selectedStudent?.name || 'Ö').charCodeAt(0)) }}
        >
          {(selectedStudent?.name || 'Ö').charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
            <Users size={11} className="text-indigo-500" />
            <span>Aktif Öğrenci Çalışma Bağlamı</span>
            {selectedStudent?.grade && (
              <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                {selectedStudent.grade}. Sınıf
              </span>
            )}
          </div>
          <select
            value={selectedStudentId}
            onChange={handleChange}
            aria-label="Aktif Öğrenci Seçimi"
            className="mt-0.5 w-full max-w-xs cursor-pointer truncate rounded-lg border border-transparent bg-transparent text-sm font-black text-[var(--color-text)] outline-none hover:border-[var(--color-border)] focus:border-indigo-500"
          >
            {availableStudents.map((s) => (
              <option key={s.id} value={String(s.id)} className="bg-[var(--color-surface)] text-[var(--color-text)]">
                {s.name} ({s.grade || 5}. Sınıf)
              </option>
            ))}
          </select>
        </div>
      </div>

      {!compact && selectedStudent && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => openStudentWorkspace(selectedStudent.id, 'overview')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/20 dark:text-indigo-300"
          >
            <Sparkles size={13} /> Çalışma Alanı
          </button>
          <button
            type="button"
            onClick={() => openStudentPreview(selectedStudent.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/12 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
          >
            <Eye size={13} /> Kokpit (v2)
          </button>
          <button
            type="button"
            onClick={() => navigate(`/meb-curriculum?studentId=${selectedStudent.id}`)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 text-xs font-extrabold text-violet-600 transition hover:bg-violet-500/20 dark:text-violet-300"
          >
            <Calendar size={13} /> MEB
          </button>
          <button
            type="button"
            onClick={() => navigate(`/konu-takibi?studentId=${selectedStudent.id}`)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-extrabold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <BookOpen size={13} /> Kaynak
          </button>
          <button
            type="button"
            onClick={() => navigate(`/coaching/${selectedStudent.id}`)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-extrabold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Map size={13} /> Program
          </button>
        </div>
      )}
    </div>
  );
}

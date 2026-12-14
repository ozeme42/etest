import React, { useMemo, useState } from 'react';
import { Compass, Key, Search, Users } from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { useEvaluation } from '../../context/EvaluationContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { dbAddUser } from '../../services/supabaseService';
import { showToast } from '../../components/ui/Toast';

export default function AdminTeacherMatrix() {
  const { users, updateUser } = useUser();
  const { data: curData } = useCurriculum();
  const { submissions = [] } = useEvaluation();
  const { openStudentWorkspace } = useWorkspace();
  const [searchQ, setSearchQ] = useState('');

  const teachers = useMemo(() => (users || []).filter((u) => u.role === 'teacher'), [users]);
  const students = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);

  const handleAssignTeacher = async (studentId, teacherId) => {
    const student = (users || []).find((u) => u.id === studentId);
    if (!student) return;
    const updated = { ...student, teacherId: teacherId || null };
    await updateUser(studentId, updated);
    await dbAddUser(updated);
    showToast(`${student.name} öğretmeni güncellendi`, 'success');
  };

  const getGradeName = (gradeId, fallbackGrade) => {
    const grade = (curData?.grades || []).find((g) => String(g.id) === String(gradeId) || g.name === gradeId);
    return grade ? grade.name : fallbackGrade ? `${fallbackGrade}. Sınıf` : '—';
  };

  const unassignedStudents = useMemo(
    () => students.filter((s) => !s.teacherId || !teachers.some((t) => t.id === s.teacherId)),
    [students, teachers]
  );

  const visibleTeachers = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) => {
      const matchTeacher = t.name?.toLowerCase().includes(q);
      const matchStudent = students.some(
        (s) => s.teacherId === t.id && (s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q))
      );
      return matchTeacher || matchStudent;
    });
  }, [teachers, students, searchQ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-5 py-4 shadow-sm backdrop-blur-xl">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-[var(--color-text)]">
            <Users size={20} className="text-indigo-500" />
            Öğretmen &amp; Öğrenci Eşleşme Matrisi
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-[var(--color-text-muted)]">
            Öğretmen kadrolarını görün, tek tıkla öğrenci aktarın veya öğrenci çalışma alanına geçin.
          </p>
        </div>
        <div className="relative min-w-[230px]">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Öğretmen veya öğrenci ara..."
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pr-3 pl-8 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {unassignedStudents.length > 0 && (
        <div className="rounded-[24px] border border-amber-500/35 bg-amber-500/10 p-4 shadow-sm backdrop-blur-xl">
          <div className="mb-3 text-sm font-black text-amber-600 dark:text-amber-300">
            ⚠️ Öğretmeni Atanmamış Öğrenciler ({unassignedStudents.length})
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {unassignedStudents.map((std) => (
              <div
                key={std.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-[var(--color-surface)] p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-[var(--color-text)]">{std.name}</div>
                  <div className="text-xs font-semibold text-[var(--color-text-muted)]">
                    {getGradeName(std.gradeId, std.grade)} · {std.email}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openStudentWorkspace(std.id)}
                    className="cursor-pointer rounded-xl bg-indigo-500/12 px-2.5 py-1.5 text-xs font-black text-indigo-600 dark:text-indigo-300"
                  >
                    <Compass size={12} className="mr-1 inline" /> Çalışma Alanı
                  </button>
                  <select
                    value=""
                    onChange={(e) => handleAssignTeacher(std.id, e.target.value)}
                    className="cursor-pointer rounded-xl border border-amber-500/35 bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-amber-600 outline-none dark:text-amber-300"
                  >
                    <option value="">Öğretmen Ata...</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {visibleTeachers.map((teacher) => {
          const teacherStudents = students.filter((s) => s.teacherId === teacher.id);
          return (
            <div
              key={teacher.id}
              className="overflow-hidden rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 shadow-sm backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/60 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-black text-white shadow-sm">
                    {teacher.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-black text-[var(--color-text)]">{teacher.name}</div>
                    <div className="text-xs font-semibold text-[var(--color-text-muted)]">{teacher.email}</div>
                  </div>
                </div>
                <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-black text-indigo-600 dark:text-indigo-300">
                  {teacherStudents.length} Öğrenci
                </span>
              </div>

              {teacherStudents.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs font-semibold text-[var(--color-text-muted)]">
                  Bu öğretmene henüz öğrenci atanmamış.
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-border)]">
                  {teacherStudents.map((std) => {
                    const solvedCount = submissions.filter((sub) => String(sub.studentId) === String(std.id)).length;
                    return (
                      <div key={std.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-[var(--color-text)]">{std.name}</span>
                            <span className="rounded-full bg-sky-500/12 px-2 py-0.5 text-[11px] font-black text-sky-600 dark:text-sky-300">
                              {getGradeName(std.gradeId, std.grade)}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-500">{solvedCount} Çözüm</span>
                          </div>
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {std.email} · <Key size={10} className="inline" /> {std.password || '123456'}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openStudentWorkspace(std.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
                          >
                            <Compass size={12} /> Çalışma Alanı
                          </button>
                          <select
                            value={std.teacherId || ''}
                            onChange={(e) => handleAssignTeacher(std.id, e.target.value)}
                            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                          >
                            {teachers.map((t) => (
                              <option key={t.id} value={t.id}>
                                👨‍🏫 {t.name}
                              </option>
                            ))}
                            <option value="">Atanmamış Yap</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

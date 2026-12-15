import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Layers,
  Search,
  Table2,
  LayoutGrid,
  Users,
  Printer
} from 'lucide-react';
import StudentMebSourcePrintModal from '../components/reports/StudentMebSourcePrintModal';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useCoaching } from '../context/CoachingContext';
import { toUUID } from '../services/supabaseService';
import { detectStudentGradeLevel, normalizeTr } from '../utils/dersligPoolHelpers';
import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { MEB_6_WEEKLY_HOURS, buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import {
  MEB_5_WEEKLY_HOURS,
  MEB_2026_2027_CALENDAR_META,
  getMebWeeklyScheduleForSubjects,
  findActiveMebWeek
} from '../data/meb5WeeklyPlan';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import { useIsEmbeddedHub } from '../components/v2/PageShell';
import { useWorkspace } from '../context/WorkspaceContext';

function mebStorageKey(studentId) {
  return `etest_meb_studied_${studentId || 'guest'}`;
}

function loadLocalMebMap(studentId) {
  if (!studentId) return {};
  try {
    const raw = localStorage.getItem(mebStorageKey(studentId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalMebMap(studentId, mapObj) {
  if (!studentId) return;
  try {
    localStorage.setItem(mebStorageKey(studentId), JSON.stringify(mapObj || {}));
  } catch {}
}

export default function MebWeeklyCurriculumPage() {
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const {
    coachingProfile,
    coachingProfiles = [],
    getCoachingProfileForStudent,
    saveCoachingProfile
  } = useCoaching();

  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'annual'
  const [termFilter, setTermFilter] = useState('all'); // 'all' | '1' | '2'
  const [progressFilter, setProgressFilter] = useState('all'); // 'all' | 'pending' | 'done'
  const [subjectFilter, setSubjectFilter] = useState('all'); // 'all' | subjectId
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUnitsMap, setExpandedUnitsMap] = useState({});
  const [showChartModal, setShowChartModal] = useState(false);
  const isEmbedded = useIsEmbeddedHub();
  const workspace = useWorkspace();

  const isStudentRole = currentUser?.role === 'student';
  const isTeacherOrAdmin = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const urlStudentId = searchParams.get('studentId');

  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    if (currentUser?.role === 'student') return currentUser.id;
    if (urlStudentId) return urlStudentId;
    try {
      return localStorage.getItem('etest_selected_student_id') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!isTeacherOrAdmin) return;
    const nextId = urlStudentId || workspace.selectedStudentId;
    if (nextId && String(nextId) !== String(selectedStudentId)) {
      setSelectedStudentId(nextId);
      try {
        localStorage.setItem('etest_selected_student_id', nextId);
      } catch {}
    }
  }, [isTeacherOrAdmin, urlStudentId, workspace.selectedStudentId]);

  const activeStudent = useMemo(() => {
    if (isStudentRole && currentUser) return currentUser;
    if (selectedStudentId) {
      const found = studentMembers.find((s) => String(s.id) === String(selectedStudentId));
      if (found) return found;
    }
    const grade5Student = studentMembers.find((s) => String(s.grade || s.className || '').includes('5'));
    return grade5Student || studentMembers[0] || currentUser || null;
  }, [isStudentRole, currentUser, studentMembers, selectedStudentId]);

  const targetStudentId = activeStudent?.id || '';
  const autoGrade = useMemo(
    () => detectStudentGradeLevel(activeStudent, curData?.grades),
    [activeStudent, curData?.grades]
  );
  const [manualGrade, setManualGrade] = useState(null);
  useEffect(() => {
    setManualGrade(null);
  }, [targetStudentId]);

  // Students always see ONLY their own grade level; teachers/admins can switch freely
  const activeGrade = isStudentRole ? autoGrade : manualGrade || autoGrade;

  const gradeSubjects = useMemo(
    () => (activeGrade === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS),
    [activeGrade, curData]
  );
  const activeWeeklyHours = activeGrade === 6 ? MEB_6_WEEKLY_HOURS : MEB_5_WEEKLY_HOURS;

  const schedule = useMemo(
    () => getMebWeeklyScheduleForSubjects(gradeSubjects, activeWeeklyHours),
    [gradeSubjects, activeWeeklyHours]
  );
  const activeWeekRow = useMemo(() => findActiveMebWeek(schedule.rows, new Date()), [schedule]);
  const [selectedWeekId, setSelectedWeekId] = useState(() => activeWeekRow?.id || schedule.rows[0]?.id);

  // Keep selectedWeekId valid when schedule switches between grades
  useEffect(() => {
    if (!schedule.rows.some((r) => r.id === selectedWeekId)) {
      setSelectedWeekId(activeWeekRow?.id || schedule.rows[0]?.id);
    }
  }, [schedule.rows, selectedWeekId, activeWeekRow]);

  // Resolve target student's coachingProfile for Supabase sync of mebStudiedMap
  const targetCoachingProfile = useMemo(() => {
    if (!targetStudentId) return null;
    const sidStr = String(targetStudentId);
    const sidUuid = String(toUUID(sidStr) || '');
    if (
      coachingProfile &&
      (String(coachingProfile.studentId || coachingProfile.userId || '') === sidStr ||
        (sidUuid && toUUID(coachingProfile.studentId || coachingProfile.userId) === sidUuid))
    ) {
      return coachingProfile;
    }
    const found = (coachingProfiles || []).find((p) => {
      if (!p) return false;
      const pSid = String(p.studentId || p.userId || p.id || '');
      return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
    });
    return found || getCoachingProfileForStudent?.(targetStudentId) || null;
  }, [targetStudentId, coachingProfile, coachingProfiles, getCoachingProfileForStudent]);

  const [mebStudiedMap, setMebStudiedMap] = useState(() => loadLocalMebMap(targetStudentId));

  // Hydrate & merge localStorage + Supabase profile map when student changes
  useEffect(() => {
    if (!targetStudentId) {
      setMebStudiedMap({});
      return;
    }
    const localMap = loadLocalMebMap(targetStudentId);
    const remoteMap =
      targetCoachingProfile?.mebStudiedMap && typeof targetCoachingProfile.mebStudiedMap === 'object'
        ? targetCoachingProfile.mebStudiedMap
        : {};
    const merged = { ...remoteMap, ...localMap };
    setMebStudiedMap(merged);
  }, [targetStudentId, targetCoachingProfile?.mebStudiedMap]);

  const persistMebMap = useCallback(
    (nextMap) => {
      if (!targetStudentId) return;
      saveLocalMebMap(targetStudentId, nextMap);
      if (saveCoachingProfile) {
        const baseProfile = targetCoachingProfile || { studentId: targetStudentId, weeklyProgram: [], topicPool: [] };
        Promise.resolve(
          saveCoachingProfile({
            ...baseProfile,
            studentId: targetStudentId,
            mebStudiedMap: nextMap
          })
        ).catch(() => {});
      }
    },
    [targetStudentId, targetCoachingProfile, saveCoachingProfile]
  );

  const toggleTopicStudied = useCallback(
    (topicKey) => {
      if (!topicKey || !targetStudentId) return;
      const next = { ...mebStudiedMap };
      if (next[topicKey] === true || next[topicKey] === 'studied') {
        delete next[topicKey];
      } else {
        next[topicKey] = true;
      }
      setMebStudiedMap(next);
      persistMebMap(next);
    },
    [targetStudentId, mebStudiedMap, persistMebMap]
  );

  const toggleWeekUnitStudied = useCallback(
    (keys = [], markAllStudied = true) => {
      const validKeys = keys.filter(Boolean);
      if (validKeys.length === 0 || !targetStudentId) return;
      const next = { ...mebStudiedMap };
      validKeys.forEach((k) => {
        if (markAllStudied) next[k] = true;
        else delete next[k];
      });
      setMebStudiedMap(next);
      persistMebMap(next);
    },
    [targetStudentId, mebStudiedMap, persistMebMap]
  );

  const isTopicStudied = useCallback(
    (topicKey) => {
      if (!topicKey) return false;
      const val = mebStudiedMap[topicKey];
      return val === true || val === 'studied';
    },
    [mebStudiedMap]
  );

  // Build lookup of unitId -> unit topic keys so expanded unit topics can also be toggled individually
  const unitTopicKeysMap = useMemo(() => {
    const map = new Map();
    gradeSubjects.forEach((s) => {
      (s.themes || []).forEach((th) => {
        (th.units || []).forEach((u) => {
          const entries = (u.topics || []).map((name, idx) => ({
            name,
            key: `${u.id}__${idx}`
          }));
          map.set(u.id, entries);
        });
      });
    });
    return map;
  }, [gradeSubjects]);

  const curriculumCounts = useMemo(() => {
    let unitCnt = 0;
    let topicCnt = 0;
    let studiedTotal = 0;
    gradeSubjects.forEach((s) => {
      (s.themes || []).forEach((th) => {
        (th.units || []).forEach((u) => {
          unitCnt += 1;
          (u.topics || []).forEach((_, idx) => {
            topicCnt += 1;
            if (isTopicStudied(`${u.id}__${idx}`)) studiedTotal += 1;
          });
        });
      });
    });
    const overallPct = topicCnt > 0 ? Math.round((studiedTotal / topicCnt) * 100) : 0;
    return { unitCnt, topicCnt, studiedTotal, overallPct };
  }, [gradeSubjects, isTopicStudied]);

  const selectedWeekIdx = useMemo(() => {
    const idx = schedule.rows.findIndex((r) => r.id === selectedWeekId);
    return idx >= 0 ? idx : 0;
  }, [schedule.rows, selectedWeekId]);

  const selectedWeek = schedule.rows[selectedWeekIdx] || schedule.rows[0];

  const selectedWeekProgress = useMemo(() => {
    if (!selectedWeek || selectedWeek.isBreak) {
      return { total: 0, studied: 0, pct: 0 };
    }
    let total = 0;
    let studied = 0;
    gradeSubjects.forEach((subj) => {
      const assign = selectedWeek.subjects?.[subj.id];
      if (!assign) return;
      const entries = assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }));
      entries.forEach((entry) => {
        total += 1;
        if (isTopicStudied(entry.key)) studied += 1;
      });
    });
    return {
      total,
      studied,
      pct: total > 0 ? Math.round((studied / total) * 100) : 0
    };
  }, [selectedWeek, gradeSubjects, isTopicStudied]);

  const toggleUnitExpand = (key) => {
    setExpandedUnitsMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const visibleTableSubjects = useMemo(() => {
    if (subjectFilter === 'all') return gradeSubjects;
    return gradeSubjects.filter((s) => s.id === subjectFilter);
  }, [subjectFilter, gradeSubjects]);

  const searchNorm = useMemo(() => normalizeTr(searchQuery), [searchQuery]);

  const filteredAnnualRows = useMemo(() => {
    return schedule.rows.filter((row) => {
      if (termFilter !== 'all' && String(row.term) !== termFilter) return false;
      if (row.isBreak && progressFilter !== 'all') return false;

      if (!row.isBreak && progressFilter !== 'all') {
        const hasAnyStudied = visibleTableSubjects.some((subj) => {
          const assign = row.subjects?.[subj.id];
          if (!assign) return false;
          const entries = assign.topicEntriesThisWeek || [];
          return entries.some((e) => isTopicStudied(e.key));
        });
        const allStudied = visibleTableSubjects.every((subj) => {
          const assign = row.subjects?.[subj.id];
          if (!assign) return true;
          const entries = assign.topicEntriesThisWeek || [];
          return entries.length > 0 && entries.every((e) => isTopicStudied(e.key));
        });
        if (progressFilter === 'done' && !hasAnyStudied) return false;
        if (progressFilter === 'pending' && allStudied) return false;
      }

      if (!searchNorm) return true;
      if (row.isBreak) {
        return normalizeTr(`${row.breakTitle} ${row.dateRangeLabel}`).includes(searchNorm);
      }
      return visibleTableSubjects.some((subj) => {
        const assign = row.subjects[subj.id];
        if (!assign) return false;
        const blob = normalizeTr(
          `${row.weekNo} hafta ${row.dateRangeLabel} ${subj.name} ${assign.themeName} ${assign.unitName} ${assign.topicsThisWeek.join(' ')}`
        );
        return blob.includes(searchNorm);
      });
    });
  }, [schedule.rows, termFilter, progressFilter, searchNorm, visibleTableSubjects, isTopicStudied]);

  const backTarget = isStudentRole ? '/student-v2' : currentUser?.role === 'admin' ? '/admin' : '/teacher';
  const backLabel = isStudentRole ? 'Ana Sayfa' : currentUser?.role === 'admin' ? 'Admin Paneli' : 'Öğretmen Paneli';

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex flex-col gap-5 pb-12">
        <PageHeader
          title={`MEB 2026–2027 · ${activeGrade}. Sınıf Konu Takibi`}
          subtitle="MEB haftalık konu dağılımı üzerinden hangi konuların çalışıldığını adım adım işaretleyin ve takip edin"
          icon={CalendarDays}
          iconGradient="from-indigo-500 via-violet-500 to-emerald-500"
          backTo={backTarget}
          backLabel={backLabel}
          actions={
            <button
              type="button"
              onClick={() => setShowChartModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:opacity-95"
            >
              <Printer size={14} /> Çizelge Yazdır (MEB · Kaynak · Başarı)
            </button>
          }
        />

        {!isStudentRole && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-4 py-2.5 shadow-2xs backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-[var(--color-text-muted)] shrink-0">Sınıf Düzeyi:</span>
              <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-0.5 rounded-xl">
                {[5, 6].map((gNum) => (
                  <button
                    key={gNum}
                    type="button"
                    onClick={() => setManualGrade(gNum)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                      activeGrade === gNum
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {gNum}. Sınıf
                  </button>
                ))}
              </div>
            </div>
            {!isEmbedded && studentMembers.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1 justify-end">
                <Users size={15} className="text-indigo-500 shrink-0" />
                <span className="text-xs font-extrabold text-[var(--color-text-muted)] shrink-0">Öğrenci Takibi:</span>
                <select
                  value={targetStudentId}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    workspace.selectStudent(e.target.value);
                  }}
                  className="min-w-[170px] max-w-xs flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {studentMembers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({detectStudentGradeLevel(s, curData?.grades)}. Sınıf{s.className ? ` · ${s.className}` : ''})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* 3 Sade İlerleme Kartı */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <StatCard
            label="Bugünkü MEB Haftası"
            value={activeWeekRow?.isBreak ? activeWeekRow.breakTitle : `${activeWeekRow?.weekNo || 1}. Hafta`}
            subtext={`${activeWeekRow?.dateRangeLabel || ''} · ${activeWeekRow?.term || 1}. Dönem`}
            icon={<Calendar size={18} />}
            tone="indigo"
          />
          <StatCard
            label="Seçili Hafta Konuları"
            value={`${selectedWeekProgress.studied} / ${selectedWeekProgress.total}`}
            subtext={`Haftalık tamamlanma %${selectedWeekProgress.pct}`}
            icon={<Check size={18} />}
            tone="sky"
            progressPct={selectedWeekProgress.pct}
          />
          <StatCard
            label="Genel Yıllık İlerleme"
            value={`${curriculumCounts.studiedTotal} / ${curriculumCounts.topicCnt}`}
            subtext={`${gradeSubjects.length} Ders · %${curriculumCounts.overallPct} Çalışıldı`}
            icon={<Layers size={18} />}
            tone="emerald"
            progressPct={curriculumCounts.overallPct}
          />
        </div>

        {/* Main Toolbar */}
        <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-3.5 shadow-sm backdrop-blur-xl sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  viewMode === 'weekly' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <LayoutGrid size={14} /> Seçili Hafta ({gradeSubjects.length} Ders)
              </button>
              <button
                type="button"
                onClick={() => setViewMode('annual')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  viewMode === 'annual' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <Table2 size={14} /> Tüm Yıllık Plan ({schedule.totalInstructionalWeeks} Hafta)
              </button>
            </div>

            {viewMode === 'weekly' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedWeekIdx <= 0}
                  onClick={() => setSelectedWeekId(schedule.rows[Math.max(0, selectedWeekIdx - 1)].id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Önceki
                </button>

                <select
                  value={selectedWeek?.id || ''}
                  onChange={(e) => setSelectedWeekId(e.target.value)}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {schedule.rows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.isBreak
                        ? `🌴 ${r.breakTitle} (${r.dateRangeLabel})`
                        : `${r.weekNo}. Hafta (${r.dateRangeLabel}) · ${r.term}. Dönem`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={selectedWeekIdx >= schedule.rows.length - 1}
                  onClick={() =>
                    setSelectedWeekId(schedule.rows[Math.min(schedule.rows.length - 1, selectedWeekIdx + 1)].id)
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)] disabled:opacity-40"
                >
                  Sonraki <ChevronRight size={14} />
                </button>

                {activeWeekRow && (
                  <button
                    type="button"
                    onClick={() => setSelectedWeekId(activeWeekRow.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      selectedWeek?.id === activeWeekRow.id
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-indigo-600 text-white shadow-xs hover:brightness-110'
                    }`}
                  >
                    📍 Bugünkü Hafta
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                <div className="relative min-w-[200px] flex-1 max-w-sm">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Konu, ünite veya hafta ara..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                  {[
                    { id: 'all', label: 'Tümü' },
                    { id: '1', label: '1. Dönem' },
                    { id: '2', label: '2. Dönem' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTermFilter(t.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                        termFilter === t.id ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                  {[
                    { id: 'all', label: 'Tümü' },
                    { id: 'pending', label: 'Bekleyen' },
                    { id: 'done', label: 'Çalışılan' }
                  ].map((pf) => (
                    <button
                      key={pf.id}
                      type="button"
                      onClick={() => setProgressFilter(pf.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                        progressFilter === pf.id ? 'bg-emerald-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {pf.label}
                    </button>
                  ))}
                </div>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)]"
                >
                  <option value="all">Tüm Dersler</option>
                  {gradeSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.emoji} {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>


        </div>

        {/* WEEKLY VIEW */}
        {viewMode === 'weekly' ? (
          selectedWeek?.isBreak ? (
            <div className="rounded-3xl border border-amber-500/35 bg-gradient-to-br from-amber-500/12 via-orange-500/8 to-transparent p-8 text-center flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Coffee size={28} />
              </div>
              <h2 className="m-0 text-lg sm:text-xl font-black text-[var(--color-text)]">
                {selectedWeek.breakTitle}
              </h2>
              <p className="m-0 text-xs sm:text-sm font-bold text-[var(--color-text-muted)]">
                {selectedWeek.dateRangeLabel} tarihleri MEB {MEB_2026_2027_CALENDAR_META.academicYear} takvimine göre tatil haftasıdır.
              </p>
              <button
                type="button"
                onClick={() => {
                  const nextInst = schedule.rows.slice(selectedWeekIdx + 1).find((r) => !r.isBreak);
                  if (nextInst) setSelectedWeekId(nextInst.id);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-110"
              >
                Sonraki Eğitim Haftasına Geç <ChevronRight size={14} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-black text-white">
                    {selectedWeek.weekNo}. Hafta
                  </span>
                  <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
                    {selectedWeek.dateRangeLabel} · {selectedWeek.term}. Dönem Konuları
                  </h2>
                  {activeWeekRow?.id === selectedWeek.id && (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-black text-emerald-600 dark:text-emerald-300">
                      📍 Bu Hafta
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                  Çalıştığınız konunun üzerine dokunarak işaretleyebilirsiniz
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {gradeSubjects.map((subj) => {
                  const assign = selectedWeek.subjects?.[subj.id];
                  const unitKey = `${selectedWeek.id}_${subj.id}`;
                  const isExpanded = Boolean(expandedUnitsMap[unitKey]);
                  const topicEntries = assign ? assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null })) : [];
                  const allUnitEntries = (assign?.unitId && unitTopicKeysMap.get(assign.unitId)) || [];
                  const weekKeys = topicEntries.map((e) => e.key).filter(Boolean);
                  const studiedInWeekCount = topicEntries.filter((e) => isTopicStudied(e.key)).length;
                  const isAllWeekStudied = topicEntries.length > 0 && studiedInWeekCount === topicEntries.length;

                  return (
                    <article
                      key={subj.id}
                      className={`rounded-3xl border bg-[var(--color-surface)] overflow-hidden shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                        isAllWeekStudied ? 'border-emerald-500/45' : 'border-[var(--color-border)]'
                      }`}
                    >
                      <div>
                        <div className={`bg-gradient-to-r ${subj.gradient} px-4 py-3 flex items-center justify-between gap-2`}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl leading-none shrink-0">{subj.emoji}</span>
                            <h3 className="m-0 truncate text-sm sm:text-base font-black text-white">{subj.name}</h3>
                          </div>
                          {assign && (
                            <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-xs font-black text-white shrink-0">
                              {isAllWeekStudied ? `✓ ${studiedInWeekCount}/${topicEntries.length}` : `${studiedInWeekCount}/${topicEntries.length}`}
                            </span>
                          )}
                        </div>

                        {assign ? (
                          <div className="p-4 flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-300 truncate">
                                  {assign.themeName} · {assign.weekInUnit}/{assign.unitSpanWeeks}. Hafta
                                </div>
                                <h4 className="m-0 mt-0.5 text-sm sm:text-base font-black text-[var(--color-text)] leading-snug">
                                  {assign.unitName}
                                </h4>
                              </div>
                              {weekKeys.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => toggleWeekUnitStudied(weekKeys, !isAllWeekStudied)}
                                  className={`shrink-0 inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                                    isAllWeekStudied
                                      ? 'bg-emerald-500 text-white shadow-xs'
                                      : 'border border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                                  }`}
                                >
                                  <CheckCheck size={13} />
                                  {isAllWeekStudied ? 'Tamam' : 'Tümünü Çalıştım'}
                                </button>
                              )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                              {topicEntries.map((entry, tIdx) => {
                                const isStudied = isTopicStudied(entry.key);
                                return (
                                  <button
                                    key={`${entry.name}_${tIdx}`}
                                    type="button"
                                    onClick={() => entry.key && toggleTopicStudied(entry.key)}
                                    className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                                      isStudied
                                        ? 'border-emerald-500/45 bg-emerald-500/10'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg)]/60 hover:border-indigo-400'
                                    }`}
                                  >
                                    <span
                                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${
                                        isStudied
                                          ? 'border-emerald-500 bg-emerald-500 text-white'
                                          : 'border-slate-300 dark:border-slate-600 bg-[var(--color-surface)] text-transparent'
                                      }`}
                                    >
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                    <span className={`text-xs sm:text-sm font-bold leading-snug ${isStudied ? 'text-emerald-700 dark:text-emerald-200' : 'text-[var(--color-text)]'}`}>
                                      {entry.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {allUnitEntries.length > topicEntries.length && (
                              <div className="pt-1 border-t border-[var(--color-border)]/70">
                                <button
                                  type="button"
                                  onClick={() => toggleUnitExpand(unitKey)}
                                  className="cursor-pointer text-xs font-extrabold text-indigo-600 dark:text-indigo-300 hover:underline"
                                >
                                  {isExpanded ? 'Ünitenin diğer konularını gizle ▲' : `Ünitenin tüm konularını gör (${allUnitEntries.length}) ▼`}
                                </button>
                                {isExpanded && (
                                  <div className="mt-2 flex flex-col gap-1">
                                    {allUnitEntries.map((uItem, uIdx) => {
                                      const uStudied = isTopicStudied(uItem.key);
                                      return (
                                        <button
                                          key={`${uItem.key}_${uIdx}`}
                                          type="button"
                                          onClick={() => toggleTopicStudied(uItem.key)}
                                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition cursor-pointer ${
                                            uStudied
                                              ? 'border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-200'
                                              : 'border-[var(--color-border)] bg-[var(--color-bg)]/40 text-[var(--color-text-muted)] hover:border-indigo-400'
                                          }`}
                                        >
                                          <span className={uStudied ? 'text-emerald-500 font-black' : ''}>{uStudied ? '✓' : '○'}</span>
                                          <span className="truncate">{uItem.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 text-xs font-bold text-[var(--color-text-muted)]">
                            Bu hafta için plan kaydı bulunamadı.
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* ANNUAL 37-WEEK TABLE VIEW */
          filteredAnnualRows.length === 0 ? (
            <EmptyState
              icon="📅"
              title="Aramaya Uygun Hafta Bulunamadı"
              description="Arama kelimesini veya dönem/ders filtresini sıfırlayarak tüm haftalık planı görebilirsiniz."
              actionLabel="Filtreleri Temizle"
              onAction={() => {
                setSearchQuery('');
                setTermFilter('all');
                setProgressFilter('all');
                setSubjectFilter('all');
              }}
            />
          ) : (
            <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/60 text-xs font-bold text-[var(--color-text-muted)]">
                <span>
                  {subjectFilter === 'all' && !searchNorm
                    ? 'Her hücrede o haftanın ünitesi ve hızlı tamamla tiki yer alır. Detaylı konular için haftaya tıklayın veya üstten tek ders seçin.'
                    : 'Seçili filtreye göre haftalık konu detayları listeleniyor — doğrudan tik atabilirsiniz.'}
                </span>
                <span className="font-black text-[var(--color-text)]">{filteredAnnualRows.length} Hafta</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] lg:min-w-0 lg:table-fixed border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/85 text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)] divide-x divide-[var(--color-border)]/60">
                      <th className="py-2.5 px-2 w-[124px] whitespace-nowrap">Hafta</th>
                      {visibleTableSubjects.map((s) => (
                        <th key={s.id} className="py-2.5 px-2">
                          <span className="inline-flex items-center gap-1">
                            <span>{s.emoji}</span>
                            <span className="truncate">{s.name.replace(' ve Ahlak Bilgisi', '')}</span>
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredAnnualRows.map((row) => {
                      const isCurrent = activeWeekRow?.id === row.id;
                      const showInlineTopics = subjectFilter !== 'all' || Boolean(searchNorm);

                      if (row.isBreak) {
                        return (
                          <tr
                            key={row.id}
                            className="bg-amber-500/10 text-amber-800 dark:text-amber-200 font-black divide-x divide-amber-500/20"
                          >
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div>🌴 Tatil</div>
                              <div className="text-[11px] font-bold opacity-80">{row.dateRangeLabel}</div>
                            </td>
                            <td colSpan={visibleTableSubjects.length} className="py-2.5 px-3 text-xs sm:text-sm">
                              {row.breakTitle}
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setSelectedWeekId(row.id);
                            setViewMode('weekly');
                          }}
                          className={`cursor-pointer transition-colors divide-x divide-[var(--color-border)]/50 hover:bg-indigo-500/[0.04] ${
                            isCurrent ? 'bg-indigo-500/[0.08]' : 'even:bg-[var(--color-bg)]/35'
                          }`}
                        >
                          <td className="py-2.5 px-3 align-top whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-xs font-black ${
                                  isCurrent ? 'bg-indigo-600 text-white' : 'bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                                }`}
                              >
                                {row.weekNo}. Hafta
                              </span>
                              {isCurrent && (
                                <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-300">● Aktif</span>
                              )}
                            </div>
                            <div className="mt-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                              {row.dateRangeLabel} · {row.term}.D
                            </div>
                          </td>

                          {visibleTableSubjects.map((s) => {
                            const assign = row.subjects?.[s.id];
                            if (!assign) {
                              return (
                                <td key={s.id} className="py-2.5 px-3 text-[var(--color-text-muted)]">
                                  —
                                </td>
                              );
                            }
                            const entries = assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }));
                            const weekKeys = entries.map((e) => e.key).filter(Boolean);
                            const studiedCnt = entries.filter((e) => isTopicStudied(e.key)).length;
                            const isAllDone = entries.length > 0 && studiedCnt === entries.length;

                            return (
                              <td key={s.id} className="py-2 px-2 align-top">
                                <div className="flex flex-col gap-1.5">
                                  <div className="min-w-0">
                                    <div className="text-[11px] sm:text-xs font-extrabold text-[var(--color-text)] leading-snug line-clamp-2">
                                      {assign.unitName}
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] font-bold text-[var(--color-text-muted)]">
                                      {assign.weekInUnit}/{assign.unitSpanWeeks}.H
                                    </span>

                                    <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (weekKeys.length > 0) toggleWeekUnitStudied(weekKeys, !isAllDone);
                                    }}
                                    title={isAllDone ? 'Bu haftanın tiklerini kaldır' : 'Bu haftanın konularına tik at'}
                                    className={`shrink-0 inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-black transition ${
                                      isAllDone
                                        ? 'border-emerald-500 bg-emerald-500 text-white'
                                        : studiedCnt > 0
                                        ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-emerald-500'
                                    }`}
                                  >
                                    <Check size={10} strokeWidth={3} />
                                    <span>{studiedCnt}/{entries.length}</span>
                                  </button>
                                  </div>
                                </div>

                                {showInlineTopics && (
                                  <ul className="m-0 mt-2 pl-0 list-none flex flex-col gap-1 border-t border-[var(--color-border)]/60 pt-1.5">
                                    {entries.map((entry, i) => {
                                      const isSt = isTopicStudied(entry.key);
                                      return (
                                        <li key={`${entry.name}_${i}`} className="flex items-start gap-1.5 text-xs font-bold leading-snug">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (entry.key) toggleTopicStudied(entry.key);
                                            }}
                                            className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
                                              isSt
                                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                                : 'border-slate-300 dark:border-slate-600 bg-[var(--color-surface)] text-transparent hover:border-emerald-500'
                                            }`}
                                          >
                                            <Check size={10} strokeWidth={3} />
                                          </button>
                                          <span className={isSt ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--color-text)]'}>
                                            {entry.name}
                                          </span>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>

      <StudentMebSourcePrintModal
        isOpen={showChartModal}
        onClose={() => setShowChartModal(false)}
        initialStudentId={activeStudent?.id || null}
      />
    </PageShell>
  );
}

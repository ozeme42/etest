import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Layers,
  Search,
  Table2,
  LayoutGrid,
  TrendingDown,
  TrendingUp,
  Users,
  Printer,
  MapPin
} from 'lucide-react';
import StudentMebSourcePrintModal from '../components/reports/StudentMebSourcePrintModal';
import MebAddToProgramModal from '../components/meb/MebAddToProgramModal';
import { showToast } from '../components/ui/Toast';
import { normalizeWeeklyProgram } from '../utils/programHelpers';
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

function Ring({ pct = 0, size = 88, stroke = 8, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--color-border)' }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, pct) / 100)}
          className={pct >= 100 ? 'stroke-emerald-500' : 'stroke-indigo-500'}
          style={{ transition: 'stroke-dashoffset .5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums text-[var(--color-text)]">
        {children}
      </div>
    </div>
  );
}

function Bar({ pct = 0, className = '', fill }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]/70 ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${fill || (pct >= 100 ? 'bg-emerald-500' : 'bg-indigo-500')}`}
        style={{ width: `${Math.min(100, pct)}%` }}
      />
    </div>
  );
}

const shortName = (n = '') => n.replace(' ve Ahlak Bilgisi', '');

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
  const [programModal, setProgramModal] = useState({ isOpen: false, subjectId: null });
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

  const handleAddMebPlanToProgram = useCallback(
    async (planRows = []) => {
      if (!targetStudentId || !saveCoachingProfile || planRows.length === 0) {
        showToast('Programa eklenecek öğrenci veya konu bulunamadı.', 'warning');
        return;
      }
      const now = Date.now();
      const itemsByDayKey = new Map();
      const distinctDates = new Set();

      planRows.forEach((row, idx) => {
        const it = row.item;
        const sDate = row.scheduledDate;
        const dk = row.dayKey || 'Pzt';
        distinctDates.add(sDate);

        const taskItem = {
          id: `meb_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          title: `${it.title}`,
          subject: it.subjectName || 'Genel',
          topic: it.unitName || it.themeName || '',
          duration: Number(row.duration) || 25,
          type: 'study',
          source: 'meb-curriculum',
          done: false,
          repeatType: 'none',
          isRecurring: false,
          scheduledDate: sDate,
          specificDate: sDate,
          singleDate: sDate,
          targetDate: sDate,
          date: sDate,
          dueDate: sDate,
          mebWeekNo: it.weekNo,
          mebTopicKey: it.topicKey || undefined,
          createdAt: new Date().toISOString()
        };

        if (!itemsByDayKey.has(dk)) itemsByDayKey.set(dk, []);
        itemsByDayKey.get(dk).push(taskItem);
      });

      const baseProfile = targetCoachingProfile || { studentId: targetStudentId, weeklyProgram: [], topicPool: [] };
      const rawWeekly = normalizeWeeklyProgram(baseProfile.weeklyProgram);
      const updatedWeekly = rawWeekly.map((dayRow) => {
        const toAdd = itemsByDayKey.get(dayRow.day);
        return toAdd && toAdd.length > 0
          ? { ...dayRow, items: [...(dayRow.items || []), ...toAdd] }
          : dayRow;
      });

      await saveCoachingProfile({
        ...baseProfile,
        studentId: targetStudentId,
        weeklyProgram: updatedWeekly
      });

      showToast(
        distinctDates.size === 1
          ? `${planRows.length} konu ${Array.from(distinctDates)[0]} tarihine programa eklendi!`
          : `${planRows.length} konu ${distinctDates.size} güne dağıtılarak programa eklendi!`,
        'success'
      );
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

  // ───────── Yeni arayüz için ek hesaplamalar ─────────
  const [onlyPending, setOnlyPending] = useState(false);
  const stripRef = useRef(null);

  const rowProgress = useCallback(
    (row) => {
      if (!row || row.isBreak) return { total: 0, studied: 0 };
      let total = 0;
      let studied = 0;
      gradeSubjects.forEach((s) => {
        (row.subjects?.[s.id]?.topicEntriesThisWeek || []).forEach((e) => {
          total += 1;
          if (isTopicStudied(e.key)) studied += 1;
        });
      });
      return { total, studied };
    },
    [gradeSubjects, isTopicStudied]
  );

  const weekProgressMap = useMemo(() => {
    const m = {};
    schedule.rows.forEach((r) => {
      m[r.id] = rowProgress(r);
    });
    return m;
  }, [schedule.rows, rowProgress]);

  const subjectProgress = useMemo(() => {
    const m = {};
    gradeSubjects.forEach((s) => {
      let t = 0;
      let d = 0;
      (s.themes || []).forEach((th) =>
        (th.units || []).forEach((u) =>
          (u.topics || []).forEach((_, i) => {
            t += 1;
            if (isTopicStudied(`${u.id}__${i}`)) d += 1;
          })
        )
      );
      m[s.id] = { total: t, studied: d, pct: t ? Math.round((d / t) * 100) : 0 };
    });
    return m;
  }, [gradeSubjects, isTopicStudied]);

  // ───────── MEB Takvimiyle Karşılaştırma (geride / ileride) ─────────
  const paceComparison = useMemo(() => {
    const [sy, sm, sd] = String(MEB_2026_2027_CALENDAR_META.term1Start).split('-').map(Number);
    const [ey, em, ed] = String(MEB_2026_2027_CALENDAR_META.academicEnd).split('-').map(Number);
    const startDate = new Date(sy, (sm || 1) - 1, sd || 1);
    const endDate = new Date(ey, (em || 1) - 1, ed || 1, 23, 59, 59);
    const today = new Date();
    const beforeStart = today < startDate;
    const afterEnd = today > endDate;

    // Bugün itibarıyla MEB planında gelinmiş olması gereken hafta
    let throughWeekNo = 0;
    if (beforeStart) {
      throughWeekNo = 0;
    } else if (afterEnd) {
      throughWeekNo = schedule.totalInstructionalWeeks;
    } else if (activeWeekRow) {
      if (activeWeekRow.isBreak) {
        const activeIdx = schedule.rows.findIndex((r) => r.id === activeWeekRow.id);
        for (let i = activeIdx - 1; i >= 0; i -= 1) {
          const r = schedule.rows[i];
          if (!r.isBreak && r.weekNo) {
            throughWeekNo = r.weekNo;
            break;
          }
        }
      } else {
        throughWeekNo = activeWeekRow.weekNo || 0;
      }
    }

    // Ders bazında planlanan benzersiz konu anahtarları ve ilk planlandığı hafta
    const subjectKeys = {};
    gradeSubjects.forEach((subj) => {
      subjectKeys[subj.id] = new Set();
    });
    const keyFirstWeek = new Map();
    schedule.rows.forEach((row) => {
      if (row.isBreak || row.weekNo == null) return;
      gradeSubjects.forEach((subj) => {
        const entries = row.subjects?.[subj.id]?.topicEntriesThisWeek || [];
        entries.forEach((entry) => {
          const k = entry?.key;
          if (!k || !subjectKeys[subj.id]) return;
          subjectKeys[subj.id].add(k);
          if (!keyFirstWeek.has(k)) keyFirstWeek.set(k, row.weekNo);
        });
      });
    });

    const readStudied = (key) => {
      const val = mebStudiedMap[key];
      return val === true || val === 'studied';
    };

    let expectedCount = 0;
    let expectedDoneCount = 0;
    let aheadCount = 0;
    let behindCount = 0;
    let totalScheduledCount = 0;
    let studiedScheduledCount = 0;

    const subjects = gradeSubjects.map((subj) => {
      let expectedTotal = 0;
      let expectedDone = 0;
      let ahead = 0;
      let total = 0;
      subjectKeys[subj.id].forEach((k) => {
        total += 1;
        const firstWeek = keyFirstWeek.get(k) || 1;
        const done = readStudied(k);
        if (firstWeek <= throughWeekNo) {
          expectedTotal += 1;
          if (done) expectedDone += 1;
        } else if (done) {
          ahead += 1;
        }
      });
      const behind = expectedTotal - expectedDone;
      const studiedTotal = expectedDone + ahead;

      expectedCount += expectedTotal;
      expectedDoneCount += expectedDone;
      aheadCount += ahead;
      behindCount += behind;
      totalScheduledCount += total;
      studiedScheduledCount += studiedTotal;

      return {
        id: subj.id,
        name: subj.name,
        emoji: subj.emoji,
        expectedCount: expectedTotal,
        expectedDone,
        aheadCount: ahead,
        behindCount: behind,
        studiedTotal,
        totalCount: total,
        net: ahead - behind,
        expectedPct: expectedTotal > 0 ? Math.round((expectedDone / expectedTotal) * 100) : 0,
        overallPct: total > 0 ? Math.round((studiedTotal / total) * 100) : 0
      };
    });

    // Bu haftaya kadar planlanan konularda ilk eksik hafta
    let firstBehindWeek = null;
    if (behindCount > 0) {
      for (const row of schedule.rows) {
        if (row.isBreak || row.weekNo == null || row.weekNo > throughWeekNo) continue;
        const hasMissing = gradeSubjects.some((subj) =>
          (row.subjects?.[subj.id]?.topicEntriesThisWeek || []).some(
            (e) => e.key && !readStudied(e.key)
          )
        );
        if (hasMissing) {
          firstBehindWeek = row;
          break;
        }
      }
    }

    return {
      beforeStart,
      afterEnd,
      throughWeekNo,
      expectedCount,
      expectedDoneCount,
      aheadCount,
      behindCount,
      net: aheadCount - behindCount,
      expectedPct: expectedCount > 0 ? Math.round((expectedDoneCount / expectedCount) * 100) : 0,
      totalScheduledCount,
      studiedScheduledCount,
      overallPct:
        totalScheduledCount > 0
          ? Math.round((studiedScheduledCount / totalScheduledCount) * 100)
          : 0,
      subjects,
      firstBehindWeek
    };
  }, [schedule, gradeSubjects, activeWeekRow, mebStudiedMap]);

  let paceHeadline = 'Tam takvimdesin 🎯';
  let paceStatusLabel = 'Tam takvimde';
  if (paceComparison.beforeStart) {
    paceHeadline = 'MEB takvimi henüz başlamadı';
    paceStatusLabel = 'Sezon öncesi';
  } else if (paceComparison.behindCount === 0 && paceComparison.aheadCount === 0) {
    paceHeadline = paceComparison.afterEnd ? 'MEB planını tamamladın! 🎉' : 'Tam takvimdesin 🎯';
    paceStatusLabel = paceComparison.afterEnd ? 'Plan tamamlandı' : 'Tam takvimde';
  } else if (paceComparison.behindCount === 0) {
    paceHeadline = `${paceComparison.aheadCount} konu ileridesin 🚀`;
    paceStatusLabel = `${paceComparison.aheadCount} konu önde`;
  } else if (paceComparison.aheadCount === 0) {
    paceHeadline = `${paceComparison.behindCount} konu geridesin`;
    paceStatusLabel = `${paceComparison.behindCount} konu geride`;
  } else if (paceComparison.net > 0) {
    paceHeadline = `${paceComparison.net} konu öndesin`;
    paceStatusLabel = `${paceComparison.net} konu önde · ${paceComparison.behindCount} eksik`;
  } else if (paceComparison.net < 0) {
    paceHeadline = `${Math.abs(paceComparison.net)} konu geridesin`;
    paceStatusLabel = `${Math.abs(paceComparison.net)} konu geride · ${paceComparison.aheadCount} ileri`;
  } else {
    paceHeadline = `${paceComparison.behindCount} eksik, ${paceComparison.aheadCount} ileri konun var`;
    paceStatusLabel = 'Karma ilerleme';
  }
  const paceDetail = paceComparison.beforeStart
    ? `2026-2027 MEB planı ${String(MEB_2026_2027_CALENDAR_META.term1Start)
        .split('-')
        .reverse()
        .join('.')} tarihinde başlıyor. Şimdiden ${paceComparison.aheadCount} konu çalıştın.`
    : paceComparison.afterEnd
      ? `MEB 2026-2027 takvimi tamamlandı. ${paceComparison.expectedCount} konudan ${paceComparison.expectedDoneCount} tanesi çalışılmış${
          paceComparison.behindCount > 0 ? `, ${paceComparison.behindCount} konu eksik` : ''
        }.`
      : `MEB planına göre ${
          activeWeekRow?.isBreak
            ? `${activeWeekRow.breakTitle} dönemindesin; tatil öncesine kadar`
            : `bu hafta ${paceComparison.throughWeekNo}. hafta; bu haftaya kadar`
        } ${paceComparison.expectedCount} konu planlanmış. Bunlardan ${
          paceComparison.expectedDoneCount
        } tanesi çalışılmış${
          paceComparison.aheadCount > 0
            ? `, ${paceComparison.aheadCount} konu sonraki haftalardan şimdiden tamamlanmış`
            : ''
        }${paceComparison.behindCount > 0 ? `, ${paceComparison.behindCount} konu eksik` : ''}.`;

  const weeklySubjects = useMemo(() => {
    let list = subjectFilter === 'all' ? gradeSubjects : gradeSubjects.filter((s) => s.id === subjectFilter);
    if (onlyPending && selectedWeek && !selectedWeek.isBreak) {
      list = list.filter((s) => {
        const en = selectedWeek.subjects?.[s.id]?.topicEntriesThisWeek || [];
        return !(en.length > 0 && en.every((e) => isTopicStudied(e.key)));
      });
    }
    return list;
  }, [gradeSubjects, subjectFilter, onlyPending, selectedWeek, isTopicStudied]);

  const weekKeysAll = useMemo(() => {
    if (!selectedWeek || selectedWeek.isBreak) return [];
    return gradeSubjects.flatMap((s) =>
      (selectedWeek.subjects?.[s.id]?.topicEntriesThisWeek || []).map((e) => e.key).filter(Boolean)
    );
  }, [selectedWeek, gradeSubjects]);

  const goWeek = (i) => {
    const r = schedule.rows[i];
    if (r) setSelectedWeekId(r.id);
  };

  useEffect(() => {
    if (viewMode !== 'weekly') return;
    stripRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [selectedWeekId, viewMode]);

  useEffect(() => {
    if (viewMode !== 'weekly') return;
    const onKey = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) return;
      if (e.key === 'ArrowLeft') goWeek(selectedWeekIdx - 1);
      if (e.key === 'ArrowRight') goWeek(selectedWeekIdx + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, selectedWeekIdx, schedule.rows]);

  const isCurrentSel = activeWeekRow?.id === selectedWeek?.id;
  const allWeekDone = weekKeysAll.length > 0 && weekKeysAll.every((k) => isTopicStudied(k));

  const segBtn = (active, tone = 'indigo') =>
    `inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
      active
        ? tone === 'emerald'
          ? 'bg-emerald-600 text-white shadow-sm'
          : 'bg-indigo-600 text-white shadow-sm'
        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
    }`;
  const segWrap = 'flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-0.5';
  const navBtn =
    'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] transition hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-35';

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex flex-col gap-4 pb-12">
        <PageHeader
          title={`${activeGrade}. Sınıf Konu Takibi`}
          subtitle={`MEB ${MEB_2026_2027_CALENDAR_META.academicYear} haftalık planı · çalıştığın konuları işaretle, ilerlemeni gör`}
          icon={CalendarDays}
          iconGradient="from-indigo-500 via-violet-500 to-emerald-500"
          backTo={backTarget}
          backLabel={backLabel}
          actions={
            <button
              type="button"
              onClick={() => setShowChartModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text)] shadow-sm transition hover:border-emerald-500"
            >
              <Printer size={14} /> Çizelgeyi yazdır
            </button>
          }
        />

        {!isStudentRole && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5">
            <div className={segWrap}>
              {[5, 6].map((g) => (
                <button key={g} type="button" onClick={() => setManualGrade(g)} className={segBtn(activeGrade === g)}>
                  {g}. sınıf
                </button>
              ))}
            </div>
            {!isEmbedded && studentMembers.length > 0 && (
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                <Users size={15} className="shrink-0 text-indigo-500" />
                <select
                  value={targetStudentId}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    workspace.selectStudent(e.target.value);
                  }}
                  aria-label="Öğrenci seç"
                  className="min-w-[170px] max-w-xs flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {studentMembers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({detectStudentGradeLevel(s, curData?.grades)}. sınıf{s.className ? ` · ${s.className}` : ''})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* ───────── MEB TAKVİMİ KARŞILAŞTIRMASI ───────── */}
        <section className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-4 py-4 text-white sm:px-5">
            <div className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-32 rounded-full bg-fuchsia-300/20 blur-2xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                  <TrendingUp size={12} /> MEB Takvimi Karşılaştırması
                </span>
                <h2 className="m-0 mt-2 text-lg font-bold tracking-tight text-white sm:text-xl">
                  {paceHeadline}
                </h2>
                <p className="m-0 mt-1 max-w-3xl text-xs font-medium leading-snug text-white/85">
                  {paceDetail}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                  {paceComparison.net > 0 ? (
                    <TrendingUp size={14} />
                  ) : paceComparison.net < 0 ? (
                    <TrendingDown size={14} />
                  ) : (
                    <CheckCheck size={14} />
                  )}
                  {paceStatusLabel}
                </span>
                {activeWeekRow && !paceComparison.beforeStart && (
                  <span className="text-[11px] font-semibold text-white/80">
                    {activeWeekRow.isBreak
                      ? `🌴 ${activeWeekRow.breakTitle}`
                      : `📍 ${activeWeekRow.weekNo}. hafta · ${activeWeekRow.dateRangeLabel}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3 p-4 sm:p-5">
            {paceComparison.expectedCount > 0 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
                  <span>
                    Bu haftaya kadar planlanan konuların{' '}
                    <strong className="text-[var(--color-text)]">
                      %{paceComparison.expectedPct}
                    </strong>{' '}
                    kadarı çalışıldı
                  </span>
                  <span className="tabular-nums">
                    Plan içi {paceComparison.expectedDoneCount}/{paceComparison.expectedCount} · Genel{' '}
                    {paceComparison.studiedScheduledCount}/{paceComparison.totalScheduledCount} (%
                    {paceComparison.overallPct})
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--color-border)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      paceComparison.behindCount > 0
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    }`}
                    style={{ width: `${paceComparison.expectedPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  <Layers size={12} /> Planlanan
                </div>
                <div className="mt-1 text-lg font-bold leading-none tabular-nums text-[var(--color-text)]">
                  {paceComparison.expectedCount}
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
                  {paceComparison.throughWeekNo}. haftaya kadar konu
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                  <Check size={12} /> Plan İçi Çalışılan
                </div>
                <div className="mt-1 flex items-baseline gap-1 text-lg font-bold leading-none tabular-nums text-[var(--color-text)]">
                  {paceComparison.expectedDoneCount}
                  <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                    / {paceComparison.expectedCount}
                  </span>
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
                  %{paceComparison.expectedPct} tamamlandı
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                  <TrendingUp size={12} /> İleride
                </div>
                <div className="mt-1 text-lg font-bold leading-none tabular-nums text-[var(--color-text)]">
                  +{paceComparison.aheadCount}
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
                  sonraki haftalardan
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <TrendingDown size={12} /> Geride
                </div>
                <div className="mt-1 text-lg font-bold leading-none tabular-nums text-[var(--color-text)]">
                  {paceComparison.behindCount}
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
                  bu haftaya kadar eksik
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {paceComparison.subjects.map((sc) => {
                const isExact = sc.expectedCount > 0 && sc.expectedDone === sc.expectedCount;
                const statusLabel =
                  sc.net > 0
                    ? `+${sc.net} ileri`
                    : sc.net < 0
                      ? `${-sc.net} geride`
                      : sc.expectedCount === 0
                        ? 'Sezon öncesi'
                        : isExact
                          ? 'Tamam'
                          : 'Takvimde';
                const statusTone =
                  sc.net > 0
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : sc.net < 0
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : sc.expectedCount === 0
                        ? 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                        : isExact
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-sky-500/12 text-sky-700 dark:text-sky-300';
                const barFill =
                  sc.behindCount > 0
                    ? 'bg-amber-500'
                    : sc.aheadCount > 0 || isExact
                      ? 'bg-emerald-500'
                      : 'bg-indigo-500';

                return (
                  <div
                    key={sc.id}
                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[var(--color-text)]">
                        <span>{sc.emoji}</span>
                        <span className="truncate">{shortName(sc.name)}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${statusTone}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Bar pct={sc.expectedPct} className="flex-1" fill={barFill} />
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[var(--color-text-muted)]">
                        {sc.expectedDone}/{sc.expectedCount}
                      </span>
                    </div>
                    <div className="mt-1 text-[10px] font-medium leading-snug text-[var(--color-text-muted)]">
                      Plan içi %{sc.expectedPct} · Genel {sc.studiedTotal}/{sc.totalCount} (%
                      {sc.overallPct})
                      {sc.aheadCount > 0 ? ` · +${sc.aheadCount} ileri` : ''}
                      {sc.behindCount > 0 ? ` · ${sc.behindCount} eksik` : ''}
                    </div>
                  </div>
                );
              })}
            </div>

            {paceComparison.behindCount > 0 && paceComparison.firstBehindWeek && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 py-2.5">
                <p className="m-0 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                  İlk eksik {paceComparison.firstBehindWeek.weekNo}. haftada (
                  {paceComparison.firstBehindWeek.dateRangeLabel}). O haftayı açıp eksikleri
                  kapatabilirsin.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('weekly');
                    setSelectedWeekId(paceComparison.firstBehindWeek.id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
                >
                  {paceComparison.firstBehindWeek.weekNo}. haftaya git <ArrowRight size={13} />
                </button>
              </div>
            )}

            {paceComparison.behindCount === 0 &&
              paceComparison.aheadCount === 0 &&
              paceComparison.expectedCount > 0 && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 py-2.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                  🎯 MEB planıyla tam aynı hızda ilerliyorsun — bu haftaya kadar planlanan tüm konular
                  tamam.
                </div>
              )}

            {paceComparison.aheadCount > 0 && paceComparison.behindCount === 0 && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 py-2.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                🚀 MEB planının önündesin — bu haftaya kadarki tüm konuları bitirip{' '}
                {paceComparison.aheadCount} konu daha çalışmışsın.
              </div>
            )}
          </div>
        </section>

        {/* Görünüm seçimi + hafta şeridi / filtreler */}
        <div className="flex flex-col gap-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-sm sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className={segWrap}>
              <button type="button" onClick={() => setViewMode('weekly')} className={segBtn(viewMode === 'weekly')}>
                <LayoutGrid size={14} /> Hafta hafta
              </button>
              <button type="button" onClick={() => setViewMode('annual')} className={segBtn(viewMode === 'annual')}>
                <Table2 size={14} /> Yıllık plan ({schedule.totalInstructionalWeeks} hafta)
              </button>
            </div>

            {viewMode === 'weekly' ? (
              <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)]">
                  <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} className="accent-indigo-600" />
                  Sadece bekleyenler
                </label>
                {activeWeekRow && (
                  <button
                    type="button"
                    disabled={isCurrentSel}
                    onClick={() => setSelectedWeekId(activeWeekRow.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-default disabled:bg-emerald-500/15 disabled:text-emerald-700 disabled:shadow-none dark:disabled:text-emerald-300"
                  >
                    <MapPin size={13} /> {isCurrentSel ? 'Bu haftadasın' : 'Bu haftaya dön'}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                <div className="relative min-w-[200px] max-w-sm flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Konu, ünite veya hafta ara"
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pl-8 pr-3 text-xs font-medium text-[var(--color-text)] outline-none focus:border-indigo-500"
                  />
                </div>
                <div className={segWrap}>
                  {[['all', 'Tümü'], ['1', '1. dönem'], ['2', '2. dönem']].map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setTermFilter(id)} className={segBtn(termFilter === id)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className={segWrap}>
                  {[['all', 'Tümü'], ['pending', 'Bekleyen'], ['done', 'Çalışılan']].map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setProgressFilter(id)} className={segBtn(progressFilter === id, 'emerald')}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {viewMode === 'weekly' && (
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Önceki hafta" disabled={selectedWeekIdx <= 0} onClick={() => goWeek(selectedWeekIdx - 1)} className={navBtn}>
                <ChevronLeft size={16} />
              </button>
              <div ref={stripRef} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:thin]">
                {schedule.rows.map((r) => {
                  const sel = r.id === selectedWeek?.id;
                  const isNow = r.id === activeWeekRow?.id;
                  const p = weekProgressMap[r.id] || { total: 0, studied: 0 };
                  const pct = p.total ? Math.round((p.studied / p.total) * 100) : 0;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      data-active={sel}
                      onClick={() => setSelectedWeekId(r.id)}
                      title={r.isBreak ? `${r.breakTitle} · ${r.dateRangeLabel}` : `${r.weekNo}. hafta · ${r.dateRangeLabel}`}
                      className={`relative w-[74px] shrink-0 cursor-pointer rounded-2xl border px-2 py-2 text-center transition ${
                        sel
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                          : r.isBreak
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-indigo-400'
                      }`}
                    >
                      {isNow && (
                        <span className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${sel ? 'bg-white' : 'bg-emerald-500'}`} />
                      )}
                      <div className="text-base font-bold leading-none tabular-nums">{r.isBreak ? '🌴' : r.weekNo}</div>
                      <div className={`mt-1 truncate text-[10px] leading-tight ${sel ? 'text-white/80' : 'text-[var(--color-text-muted)]'}`}>
                        {r.dateRangeLabel}
                      </div>
                      {!r.isBreak && <Bar pct={pct} className="mt-1.5 !h-1" fill={sel ? 'bg-white' : undefined} />}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                aria-label="Sonraki hafta"
                disabled={selectedWeekIdx >= schedule.rows.length - 1}
                onClick={() => goWeek(selectedWeekIdx + 1)}
                className={navBtn}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Ders filtresi: yıllık ilerleme ile birlikte */}
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`shrink-0 cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                subjectFilter === 'all' ? 'border-indigo-500 bg-indigo-500/10' : 'border-[var(--color-border)] hover:border-indigo-400'
              }`}
            >
              <div className="text-xs font-semibold text-[var(--color-text)]">Tüm dersler</div>
              <div className="mt-1 flex items-center gap-2">
                <Bar pct={curriculumCounts.overallPct} className="w-16" />
                <span className="text-[11px] font-semibold tabular-nums text-[var(--color-text-muted)]">%{curriculumCounts.overallPct}</span>
              </div>
            </button>
            {gradeSubjects.map((s) => {
              const sp = subjectProgress[s.id] || { pct: 0 };
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubjectFilter(subjectFilter === s.id ? 'all' : s.id)}
                  className={`shrink-0 cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                    subjectFilter === s.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-[var(--color-border)] hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                    <span>{s.emoji}</span>
                    {shortName(s.name)}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Bar pct={sp.pct} className="w-16" />
                    <span className="text-[11px] font-semibold tabular-nums text-[var(--color-text-muted)]">%{sp.pct}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ───────── HAFTALIK GÖRÜNÜM ───────── */}
        {viewMode === 'weekly' ? (
          selectedWeek?.isBreak ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-amber-500/35 bg-amber-500/10 p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Coffee size={28} />
              </div>
              <h2 className="m-0 text-xl font-bold text-[var(--color-text)]">{selectedWeek.breakTitle}</h2>
              <p className="m-0 text-sm text-[var(--color-text-muted)]">{selectedWeek.dateRangeLabel} · bu hafta ders konusu yok</p>
              <button
                type="button"
                onClick={() => {
                  const next = schedule.rows.slice(selectedWeekIdx + 1).find((r) => !r.isBreak);
                  if (next) setSelectedWeekId(next.id);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110"
              >
                Sonraki ders haftasına geç <ChevronRight size={14} />
              </button>
            </div>
          ) : (
            <>
              <section className="flex flex-wrap items-center gap-5 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm">
                <Ring pct={selectedWeekProgress.pct}>{selectedWeekProgress.pct}%</Ring>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-text-muted)]">
                    {selectedWeek.dateRangeLabel} · {selectedWeek.term}. dönem
                    {isCurrentSel && (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Bu hafta
                      </span>
                    )}
                    {selectedWeek.weekNote && (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        {selectedWeek.weekNote}
                      </span>
                    )}
                  </div>
                  <h2 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text)]">{selectedWeek.weekNo}. hafta</h2>
                  <p className="m-0 mt-0.5 text-sm text-[var(--color-text-muted)]">
                    {selectedWeekProgress.total} konunun {selectedWeekProgress.studied} tanesi tamamlandı
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={weekKeysAll.length === 0}
                      onClick={() => setProgramModal({ isOpen: true, subjectId: null })}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-40"
                    >
                      <CalendarPlus size={14} /> Programa Ekle
                    </button>
                    <button
                      type="button"
                      disabled={weekKeysAll.length === 0}
                      onClick={() => toggleWeekUnitStudied(weekKeysAll, !allWeekDone)}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-40 ${
                        allWeekDone
                          ? 'border border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-rose-400'
                          : 'bg-emerald-600 text-white shadow-sm hover:brightness-110'
                      }`}
                    >
                      <CheckCheck size={14} /> {allWeekDone ? 'Haftanın işaretlerini kaldır' : 'Haftanın hepsini işaretle'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
                    <Layers size={12} /> Yıllık ilerleme
                    <span className="font-semibold tabular-nums text-[var(--color-text)]">
                      {curriculumCounts.studiedTotal}/{curriculumCounts.topicCnt}
                    </span>
                    <Bar pct={curriculumCounts.overallPct} className="w-20" />
                  </div>
                </div>
              </section>

              {weeklySubjects.length === 0 ? (
                <EmptyState
                  icon="🎉"
                  title="Bu hafta bekleyen konu yok"
                  description="Seçili filtrelerde işaretlenmemiş konu kalmadı."
                  actionLabel="Filtreleri temizle"
                  onAction={() => {
                    setOnlyPending(false);
                    setSubjectFilter('all');
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {weeklySubjects.map((subj) => {
                    const assign = selectedWeek.subjects?.[subj.id];
                    const unitKey = `${selectedWeek.id}_${subj.id}`;
                    const isExpanded = Boolean(expandedUnitsMap[unitKey]);
                    const topicEntries = assign
                      ? assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }))
                      : [];
                    const allUnitEntries = (assign?.unitId && unitTopicKeysMap.get(assign.unitId)) || [];
                    const weekKeys = topicEntries.map((e) => e.key).filter(Boolean);
                    const done = topicEntries.filter((e) => isTopicStudied(e.key)).length;
                    const allDone = topicEntries.length > 0 && done === topicEntries.length;
                    const pct = topicEntries.length ? Math.round((done / topicEntries.length) * 100) : 0;

                    return (
                      <article
                        key={subj.id}
                        className={`flex flex-col overflow-hidden rounded-3xl border bg-[var(--color-surface)] shadow-sm ${
                          allDone ? 'border-emerald-500/50' : 'border-[var(--color-border)]'
                        }`}
                      >
                        <div className={`h-1.5 bg-gradient-to-r ${subj.gradient}`} />
                        <div className="flex items-center gap-3 px-4 pt-3.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-surface-hover)] text-xl">
                            {subj.emoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="m-0 truncate text-sm font-bold text-[var(--color-text)]">{subj.name}</h3>
                            {assign && <Bar pct={pct} className="mt-1.5" />}
                          </div>
                          {assign && (
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setProgramModal({ isOpen: true, subjectId: subj.id })}
                                title={`${subj.name} konularını çalışma programına ekle`}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                              >
                                <CalendarPlus size={12} />
                                <span className="hidden sm:inline">Programa</span>
                              </button>
                              <span
                                className={`rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                  allDone ? 'bg-emerald-500 text-white' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                }`}
                              >
                                {done}/{topicEntries.length}
                              </span>
                            </div>
                          )}
                        </div>

                        {assign ? (
                          <div className="flex flex-1 flex-col gap-3 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-xs text-[var(--color-text-muted)]">
                                  {assign.themeName} · ünitenin {assign.weekInUnit}/{assign.unitSpanWeeks}. haftası
                                </div>
                                <h4 className="m-0 mt-0.5 text-sm font-semibold leading-snug text-[var(--color-text)]">{assign.unitName}</h4>
                              </div>
                              {weekKeys.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => toggleWeekUnitStudied(weekKeys, !allDone)}
                                  title={allDone ? 'İşaretleri kaldır' : 'Hepsini işaretle'}
                                  className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition ${
                                    allDone
                                      ? 'bg-emerald-500 text-white'
                                      : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                                  }`}
                                >
                                  <CheckCheck size={15} />
                                </button>
                              )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                              {topicEntries.map((entry, i) => {
                                const on = isTopicStudied(entry.key);
                                return (
                                  <button
                                    key={`${entry.name}_${i}`}
                                    type="button"
                                    onClick={() => entry.key && toggleTopicStudied(entry.key)}
                                    aria-pressed={on}
                                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                                      on
                                        ? 'border-emerald-500/40 bg-emerald-500/10'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg)]/60 hover:border-indigo-400'
                                    }`}
                                  >
                                    <span
                                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                                        on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent dark:border-slate-600'
                                      }`}
                                    >
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                    <span className={`text-sm leading-snug ${on ? 'text-[var(--color-text-muted)] line-through decoration-emerald-500/50' : 'font-medium text-[var(--color-text)]'}`}>
                                      {entry.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {allUnitEntries.length > topicEntries.length && (
                              <div className="border-t border-[var(--color-border)]/70 pt-2">
                                <button
                                  type="button"
                                  onClick={() => toggleUnitExpand(unitKey)}
                                  aria-expanded={isExpanded}
                                  className="cursor-pointer text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                                >
                                  {isExpanded ? 'Ünitenin diğer konularını gizle' : `Ünitenin tüm konuları (${allUnitEntries.length})`}
                                </button>
                                {isExpanded && (
                                  <div className="mt-2 flex flex-col gap-1">
                                    {allUnitEntries.map((u, i) => {
                                      const on = isTopicStudied(u.key);
                                      return (
                                        <button
                                          key={`${u.key}_${i}`}
                                          type="button"
                                          onClick={() => toggleTopicStudied(u.key)}
                                          className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-[var(--color-surface-hover)] ${
                                            on ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--color-text-muted)]'
                                          }`}
                                        >
                                          <span className={on ? 'font-bold text-emerald-500' : ''}>{on ? '✓' : '○'}</span>
                                          <span className="truncate">{u.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 text-xs text-[var(--color-text-muted)]">Bu hafta için plan kaydı yok.</div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )
        ) : filteredAnnualRows.length === 0 ? (
          /* ───────── YILLIK PLAN ───────── */
          <EmptyState
            icon="📅"
            title="Uygun hafta bulunamadı"
            description="Arama kelimesini veya dönem ve ders filtrelerini sıfırlayarak tüm planı görebilirsin."
            actionLabel="Filtreleri temizle"
            onAction={() => {
              setSearchQuery('');
              setTermFilter('all');
              setProgressFilter('all');
              setSubjectFilter('all');
            }}
          />
        ) : (
          <div className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-2.5 text-xs text-[var(--color-text-muted)]">
              <span>
                {subjectFilter === 'all' && !searchNorm
                  ? 'Bir haftaya tıklayarak ayrıntısına geç. Hücredeki rozetle o dersin haftalık konularını işaretle.'
                  : 'Filtreye göre konu ayrıntıları listeleniyor. Doğrudan işaretleyebilirsin.'}
              </span>
              <span className="font-semibold text-[var(--color-text)]">{filteredAnnualRows.length} hafta</span>
            </div>
            <div className="max-h-[72vh] overflow-auto">
              <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 top-0 z-30 w-[132px] border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-2.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                      Hafta
                    </th>
                    {visibleTableSubjects.map((s) => (
                      <th key={s.id} className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-2.5 text-[11px] font-semibold text-[var(--color-text)]">
                        <span className="inline-flex items-center gap-1.5">
                          {s.emoji} {shortName(s.name)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredAnnualRows.map((row) => {
                    const isCurrent = activeWeekRow?.id === row.id;
                    const showTopics = subjectFilter !== 'all' || Boolean(searchNorm);
                    const cellBorder = 'border-b border-[var(--color-border)]/70';

                    if (row.isBreak) {
                      return (
                        <tr key={row.id}>
                          <td className={`sticky left-0 z-10 bg-amber-500/10 px-3 py-2.5 font-semibold text-amber-800 dark:text-amber-200 ${cellBorder}`}>
                            🌴 Tatil
                            <div className="text-[11px] font-medium opacity-80">{row.dateRangeLabel}</div>
                          </td>
                          <td colSpan={visibleTableSubjects.length} className={`bg-amber-500/10 px-3 py-2.5 font-semibold text-amber-800 dark:text-amber-200 ${cellBorder}`}>
                            {row.breakTitle}
                          </td>
                        </tr>
                      );
                    }

                    const rowBg = isCurrent
                      ? 'bg-indigo-500/[0.07]'
                      : row.rowType === 'exam'
                      ? 'bg-amber-500/[0.06]'
                      : row.rowType === 'social'
                      ? 'bg-emerald-500/[0.06]'
                      : '';
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          setSelectedWeekId(row.id);
                          setViewMode('weekly');
                        }}
                        className={`cursor-pointer transition-colors hover:bg-indigo-500/[0.05] ${rowBg}`}
                      >
                        <td className={`sticky left-0 z-10 bg-[var(--color-surface)] px-3 py-2.5 align-top ${cellBorder} ${isCurrent ? 'shadow-[inset_3px_0_0_0_theme(colors.indigo.500)]' : ''}`}>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold tabular-nums text-[var(--color-text)]">{row.weekNo}. hafta</span>
                            {isCurrent && <span className="h-2 w-2 rounded-full bg-emerald-500" title="Bu hafta" />}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                            {row.dateRangeLabel} · {row.term}. dönem
                          </div>
                          {row.weekNote && (
                            <span className="mt-1 inline-block rounded bg-indigo-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                              {row.weekNote}
                            </span>
                          )}
                          <Bar
                            pct={(() => {
                              const p = weekProgressMap[row.id];
                              return p?.total ? Math.round((p.studied / p.total) * 100) : 0;
                            })()}
                            className="mt-1.5 !h-1"
                          />
                        </td>

                        {visibleTableSubjects.map((s) => {
                          const assign = row.subjects?.[s.id];
                          if (!assign) {
                            return (
                              <td key={s.id} className={`px-3 py-2.5 text-[var(--color-text-muted)] ${cellBorder}`}>
                                —
                              </td>
                            );
                          }
                          const entries = assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }));
                          const keys = entries.map((e) => e.key).filter(Boolean);
                          const done = entries.filter((e) => isTopicStudied(e.key)).length;
                          const allDone = entries.length > 0 && done === entries.length;

                          return (
                            <td key={s.id} className={`px-3 py-2.5 align-top ${cellBorder}`}>
                              <div className="line-clamp-1 text-xs font-bold leading-snug text-[var(--color-text)]">{assign.themeName || assign.unitName}</div>
                              {entries[0]?.name && (
                                <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-text-muted)]">{entries[0].name}</div>
                              )}
                              <div className="mt-1.5 flex items-center justify-between gap-1">
                                <span className="text-[10px] text-[var(--color-text-muted)]">
                                  {assign.weekInUnit}/{assign.unitSpanWeeks}. hafta
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (keys.length > 0) toggleWeekUnitStudied(keys, !allDone);
                                  }}
                                  title={allDone ? 'İşaretleri kaldır' : 'Bu haftanın konularını işaretle'}
                                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition ${
                                    allDone
                                      ? 'border-emerald-500 bg-emerald-500 text-white'
                                      : done > 0
                                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-emerald-500'
                                  }`}
                                >
                                  <Check size={10} strokeWidth={3} />
                                  {done}/{entries.length}
                                </button>
                              </div>

                              {showTopics && (
                                <ul className="m-0 mt-2 flex list-none flex-col gap-1 border-t border-[var(--color-border)]/60 pl-0 pt-1.5">
                                  {entries.map((entry, i) => {
                                    const on = isTopicStudied(entry.key);
                                    return (
                                      <li key={`${entry.name}_${i}`}>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (entry.key) toggleTopicStudied(entry.key);
                                          }}
                                          className="flex w-full cursor-pointer items-start gap-1.5 text-left text-xs leading-snug"
                                        >
                                          <span
                                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                              on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent dark:border-slate-600'
                                            }`}
                                          >
                                            <Check size={10} strokeWidth={3} />
                                          </span>
                                          <span className={on ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text)]'}>{entry.name}</span>
                                        </button>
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
        )}
      </div>

      <StudentMebSourcePrintModal
        isOpen={showChartModal}
        onClose={() => setShowChartModal(false)}
        initialStudentId={activeStudent?.id || null}
      />

      <MebAddToProgramModal
        isOpen={programModal.isOpen}
        onClose={() => setProgramModal({ isOpen: false, subjectId: null })}
        weekRow={selectedWeek}
        subjects={gradeSubjects}
        initialSubjectId={programModal.subjectId}
        isTopicStudied={isTopicStudied}
        onConfirmAdd={handleAddMebPlanToProgram}
      />
    </PageShell>
  );
}
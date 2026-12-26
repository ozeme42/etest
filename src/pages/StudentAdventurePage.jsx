import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  BookMarked,
  BookOpen,
  Check,
  ClipboardCheck,
  Crown,
  FolderPlus,
  Map as MapIcon,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserCheck
} from 'lucide-react';
import { PageShell, EmptyState } from '../components/v2';
import { showToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCoaching } from '../context/CoachingContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { normalizeWeeklyProgram } from '../utils/programHelpers';
import { getTurkeyToday } from '../utils/dateHelpers';
import { toUUID, dbGetTopicMatrixConfig, dbSaveTopicMatrixConfig } from '../services/supabaseService';
import {
  getTodayDayKey,
  loadTopicMatrixConfigLocal,
  saveTopicMatrixConfigLocal
} from '../features/topic-matrix/domain/topicMatrixSelectors';
import AssignSourceModal from '../features/topic-matrix/components/AssignSourceModal';
import EditMappingsModal from '../features/topic-matrix/components/EditMappingsModal';
import { buildAdventureWorld, computeAdventureBadges } from '../features/student-adventure/domain/adventureSelectors';
import StageLauncherModal from '../features/student-adventure/components/StageLauncherModal';
import AdventureBadgesModal from '../features/student-adventure/components/AdventureBadgesModal';
import AdventureSideCockpit from '../features/student-adventure/components/AdventureSideCockpit';
import StudySourceModal from '../features/student-adventure/components/StudySourceModal';
import { getStudySourceTypeMeta } from '../features/student-adventure/domain/studySourceTypes';
import ProgressRing from '../features/student-adventure/components/ProgressRing';
import './StudentAdventurePage.css';

function topicStorageKey(studentId) {
  return `etest_derslig5_progress_${studentId || 'guest'}`;
}

const LEVEL_BADGE_CLASS = {
  mastered: 'bg-emerald-500/14 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  developing: 'bg-amber-500/14 text-amber-700 border-amber-500/30 dark:text-amber-300',
  weak: 'bg-rose-500/14 text-rose-600 border-rose-500/30 dark:text-rose-300',
  starting: 'bg-sky-500/12 text-sky-700 border-sky-500/25 dark:text-sky-300'
};

export default function StudentAdventurePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth() || {};
  const { users = [] } = useUser() || {};
  const { coachingProfiles = [], saveCoachingProfile, refreshCoaching } = useCoaching() || {};
  const { books = [], bookTests = [], refreshTrackedBooks } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};

  const isTeacherOrAdmin = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
  const todayKey = useMemo(() => getTodayDayKey(), []);

  const students = useMemo(
    () =>
      (users || [])
        .filter((u) => u && u.role === 'student')
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr')),
    [users]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    if (!isTeacherOrAdmin) return currentUser?.id ? String(currentUser.id) : '';
    return searchParams.get('studentId') || localStorage.getItem('etest_selected_student_id') || '';
  });

  const [activeIslandCanon, setActiveIslandCanon] = useState(() => searchParams.get('island') || '');
  const [selectedStageId, setSelectedStageId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [topicVersion, setTopicVersion] = useState(0);
  const [savingTopicKey, setSavingTopicKey] = useState(null);
  const [assignModal, setAssignModal] = useState({ isOpen: false, theme: null });
  const [editModal, setEditModal] = useState({ isOpen: false, theme: null, tab: 'theme' });
  const [studySourceModal, setStudySourceModal] = useState({ isOpen: false, stage: null });
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());

  const didRefreshRef = useRef(false);
  const nodeRefs = useRef({});

  useEffect(() => {
    if (!didRefreshRef.current) {
      didRefreshRef.current = true;
      refreshTrackedBooks?.(false);
    }
  }, [refreshTrackedBooks]);

  useEffect(() => {
    let alive = true;
    dbGetTopicMatrixConfig().then((remote) => {
      if (alive && remote) {
        setMatrixConfig(saveTopicMatrixConfigLocal(remote));
      }
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!isTeacherOrAdmin) {
      if (currentUser?.id && String(currentUser.id) !== selectedStudentId) {
        setSelectedStudentId(String(currentUser.id));
      }
      return;
    }
    if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(String(students[0].id));
    }
  }, [isTeacherOrAdmin, currentUser?.id, selectedStudentId, students]);

  const activeStudent = useMemo(() => {
    if (!isTeacherOrAdmin) return currentUser || null;
    if (!selectedStudentId) return students[0] || null;
    return students.find((s) => String(s.id) === String(selectedStudentId)) || students[0] || null;
  }, [isTeacherOrAdmin, currentUser, selectedStudentId, students]);

  const activeProfile = useMemo(() => {
    if (!activeStudent) return null;
    const sId = String(activeStudent.id);
    const sUuid = toUUID(sId);
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.student_id || '');
        return pSid === sId || (sUuid && toUUID(pSid) === sUuid);
      }) || null
    );
  }, [coachingProfiles, activeStudent]);

  const world = useMemo(() => {
    if (!activeStudent) return { islands: [], availableBooksCatalog: [], allBookTopics: [], summary: null };
    void topicVersion;
    return buildAdventureWorld({
      student: activeStudent,
      coachingProfile: activeProfile,
      books,
      bookTests,
      submissions,
      users,
      matrixConfig
    });
  }, [activeStudent, activeProfile, books, bookTests, submissions, users, matrixConfig, topicVersion]);

  const activeIsland = useMemo(() => {
    if (!world.islands.length) return null;
    if (activeIslandCanon) {
      const found = world.islands.find((i) => i.canon === activeIslandCanon);
      if (found) return found;
    }
    return world.islands[0];
  }, [world.islands, activeIslandCanon]);

  const selectedStage = useMemo(() => {
    if (!activeIsland || !selectedStageId) return null;
    return activeIsland.stages.find((s) => s.id === selectedStageId) || null;
  }, [activeIsland, selectedStageId]);

  const handleSaveConfig = useCallback(async (nextConfig) => {
    const savedLocal = saveTopicMatrixConfigLocal(nextConfig);
    setMatrixConfig(savedLocal);
    const ok = await dbSaveTopicMatrixConfig(savedLocal);
    showToast(
      ok
        ? 'Değişiklikler kaydedildi ve tüm öğrencilerde güncellendi!'
        : 'Yerel olarak kaydedildi (sunucu eşitlemesi başarısız).',
      ok ? 'success' : 'warning'
    );
  }, []);

  const handleMoveStage = useCallback(
    async (island, index, direction) => {
      if (!island) return;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= island.stages.length) return;
      const orderedIds = island.stages.map((s) => String(s.id));
      const [moved] = orderedIds.splice(index, 1);
      orderedIds.splice(targetIndex, 0, moved);
      await handleSaveConfig({
        ...matrixConfig,
        stageOrderBySubject: { ...(matrixConfig.stageOrderBySubject || {}), [island.canon]: orderedIds }
      });
    },
    [matrixConfig, handleSaveConfig]
  );

  const handleResetIslandOrder = useCallback(
    async (island) => {
      if (!island) return;
      const nextOrders = { ...(matrixConfig.stageOrderBySubject || {}) };
      delete nextOrders[island.canon];
      await handleSaveConfig({ ...matrixConfig, stageOrderBySubject: nextOrders });
    },
    [matrixConfig, handleSaveConfig]
  );

  const handleAssignMultipleTests = useCallback(
    async ({ book, tests, assignments, targetDayKey, theme, alsoPinToTheme }) => {
      if (!activeStudent || typeof saveCoachingProfile !== 'function') {
        showToast('Önce bir öğrenci seçin.', 'warning');
        return;
      }
      const todayYMD = getTurkeyToday();
      const effectiveAssignments =
        Array.isArray(assignments) && assignments.length > 0
          ? assignments
          : (tests || []).map((tt) => ({ test: tt, scheduledDate: todayYMD, dayKey: targetDayKey || todayKey, dueDate: todayYMD }));
      const now = Date.now();
      const itemsByDayKey = new Map();
      const distinctDates = new Set();

      effectiveAssignments.forEach((a, idx) => {
        const tt = a.test;
        const dk = a.dayKey || targetDayKey || todayKey;
        const sDate = a.scheduledDate || todayYMD;
        const dDate = a.dueDate || sDate;
        distinctDates.add(sDate);
        const item = {
          id: `tm_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          title: `${tt.name} (${book.title})`,
          subject: theme?.subjectName || book.subjectNames?.[0] || 'Genel',
          topic: tt.topicName || theme?.name || '',
          ...(theme?.id ? { themeId: theme.id } : {}),
          duration: Math.max(10, Math.round((tt.questionCount || 15) * 1.5)),
          type: 'test',
          source: 'topic-matrix',
          done: false,
          repeatType: 'none',
          isRecurring: false,
          scheduledDate: sDate,
          specificDate: sDate,
          singleDate: sDate,
          targetDate: sDate,
          date: sDate,
          dueDate: dDate,
          bookId: book.id,
          bookTitle: book.title,
          testId: tt.id,
          bookTestId: tt.id,
          createdAt: new Date().toISOString()
        };
        if (!itemsByDayKey.has(dk)) itemsByDayKey.set(dk, []);
        itemsByDayKey.get(dk).push(item);
      });

      const rawWeekly = normalizeWeeklyProgram(activeProfile?.weeklyProgram);
      const updatedWeeklyProgram = rawWeekly.map((dayRow) => {
        const toAdd = itemsByDayKey.get(dayRow.day);
        return toAdd && toAdd.length > 0 ? { ...dayRow, items: [...(dayRow.items || []), ...toAdd] } : dayRow;
      });
      await saveCoachingProfile({ ...(activeProfile || {}), studentId: activeStudent.id, weeklyProgram: updatedWeeklyProgram });
      if (typeof refreshCoaching === 'function') await refreshCoaching(true);

      if (alsoPinToTheme && theme?.id) {
        const prevPinned = Array.isArray(matrixConfig.pinnedTestsByTheme?.[theme.id]) ? matrixConfig.pinnedTestsByTheme[theme.id] : [];
        const mergedPinned = Array.from(new Set([...prevPinned, ...effectiveAssignments.map((a) => String(a.test.id))]));
        const nextCfg = {
          ...matrixConfig,
          pinnedTestsByTheme: { ...(matrixConfig.pinnedTestsByTheme || {}), [theme.id]: mergedPinned }
        };
        setMatrixConfig(saveTopicMatrixConfigLocal(nextCfg));
        await dbSaveTopicMatrixConfig(nextCfg);
      }

      const count = effectiveAssignments.length;
      showToast(
        distinctDates.size === 1
          ? `${count} test ${Array.from(distinctDates)[0]} tarihine planlandı!`
          : `${count} test ${distinctDates.size} farklı güne planlandı!`,
        'success'
      );
    },
    [activeStudent, activeProfile, saveCoachingProfile, refreshCoaching, todayKey, matrixConfig]
  );

  const handleToggleSubTopicStatus = useCallback(
    async (subTopic) => {
      if (!activeStudent || !subTopic) return;
      const stKey = `${subTopic.unitId}__${subTopic.index}`;
      const nextStatus = subTopic.status === 'studied' ? 'pending' : 'studied';
      setSavingTopicKey(stKey);
      try {
        const lsKey = topicStorageKey(activeStudent.id);
        let localMap = {};
        try {
          const rawMap = localStorage.getItem(lsKey);
          if (rawMap) localMap = JSON.parse(rawMap) || {};
        } catch {}
        const remoteMap =
          activeProfile?.dersligTopicStatusMap && typeof activeProfile.dersligTopicStatusMap === 'object'
            ? activeProfile.dersligTopicStatusMap
            : {};
        const merged = { ...remoteMap, ...localMap };
        if (nextStatus === 'pending') delete merged[stKey];
        else merged[stKey] = nextStatus;

        try { localStorage.setItem(lsKey, JSON.stringify(merged)); } catch {}
        setTopicVersion((v) => v + 1);

        if (typeof saveCoachingProfile === 'function') {
          await saveCoachingProfile({ ...(activeProfile || {}), studentId: activeStudent.id, dersligTopicStatusMap: merged });
        }
        showToast(
          nextStatus === 'studied' ? 'Konu çalışıldı olarak işaretlendi ✓' : 'Konu işareti kaldırıldı',
          nextStatus === 'studied' ? 'success' : 'info'
        );
      } catch {
        showToast('Konu durumu güncellenemedi.', 'error');
      } finally {
        setSavingTopicKey(null);
      }
    },
    [activeStudent, activeProfile, saveCoachingProfile]
  );

  const handleSelectIsland = (canon) => {
    setActiveIslandCanon(canon);
    setSelectedStageId(null);
    const next = new URLSearchParams(searchParams);
    next.set('island', canon);
    setSearchParams(next, { replace: true });
  };

  const handleSelectStudent = (newId) => {
    setSelectedStudentId(newId);
    setSelectedStageId(null);
    localStorage.setItem('etest_selected_student_id', newId);
    const next = new URLSearchParams(searchParams);
    next.set('studentId', newId);
    setSearchParams(next, { replace: true });
  };

  const handleOpenMatrix = () => {
    const qs = activeStudent?.id ? `?studentId=${encodeURIComponent(activeStudent.id)}` : '';
    navigate(`/topic-matrix${qs}`);
  };

  const handleScrollToStage = (stageId) => {
    const el = nodeRefs.current[stageId];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (!activeStudent || !world.summary) {
    return (
      <PageShell>
        <EmptyState
          icon={MapIcon}
          title="Macera haritası hazırlanamadı"
          description="Öğrenci bilgisi bulunamadı. Lütfen tekrar giriş yapın veya bir öğrenci seçin."
        />
      </PageShell>
    );
  }

  const { summary } = world;
  const rank = summary.rank;
  const overallStarPct = summary.maxStars > 0 ? Math.round((summary.totalStars / summary.maxStars) * 100) : 0;
  const badges = computeAdventureBadges(world);
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;
  const hasCustomOrder = Boolean(
    activeIsland &&
      Array.isArray(matrixConfig.stageOrderBySubject?.[activeIsland.canon]) &&
      matrixConfig.stageOrderBySubject[activeIsland.canon].length > 0
  );
  const rankProgressPct = rank.nextAt ? Math.min(100, Math.round((summary.totalStars / rank.nextAt) * 100)) : 100;
  return (
    <PageShell className="pb-16">
      {/* 1. HERO SHOWCASE (Glassmorphic + Aurora Mesh + Radial Progress Ring) */}
      <section className="relative mb-5 overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 p-5 text-white shadow-xl sm:p-7">
        <div className="adv-hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="adv-aurora-blob pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/35 blur-3xl" />
        <div className="adv-aurora-blob pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-fuchsia-500/25 blur-3xl" style={{ animationDelay: '-4s' }} />
        <div className="pointer-events-none absolute right-1/3 top-0 h-40 w-40 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <ProgressRing
              size={84}
              strokeWidth={7}
              percent={overallStarPct}
              color="#fbbf24"
              trackColor="rgba(255,255,255,0.14)"
            >
              <div className="flex flex-col items-center leading-none">
                <span className="text-2xl">{rank.icon}</span>
                <span className="mt-1 text-[10px] font-black text-amber-300">%{overallStarPct}</span>
              </div>
            </ProgressRing>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-100">
                  Öğrenme Rotam
                </span>
                <span className="rounded-full border border-amber-300/35 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                  {rank.title}
                </span>
                {editMode && isTeacherOrAdmin && (
                  <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-black text-slate-900">
                    Düzenleme Açık
                  </span>
                )}
              </div>

              <h1 className="m-0 mt-1.5 truncate text-xl font-black tracking-tight text-white sm:text-3xl">
                {isTeacherOrAdmin ? activeStudent.name : 'Bilgi Üssün'}
              </h1>

              <div className="mt-2 flex max-w-sm items-center gap-2.5">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 transition-all duration-700"
                    style={{ width: `${rankProgressPct}%` }}
                  />
                </div>
                <span className="shrink-0 text-[10px] font-black text-white/80">
                  {rank.nextAt ? `${summary.totalStars}/${rank.nextAt} ⭐` : 'Maks Rütbe'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBadgesOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3.5 py-2 text-xs font-black text-amber-100 backdrop-blur-md transition hover:bg-amber-400/25"
            >
              <Award size={14} />
              Rozetler ({unlockedBadgesCount}/{badges.length})
            </button>

            {isTeacherOrAdmin && (
              <>
                <div className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 backdrop-blur-md">
                  <UserCheck size={14} className="shrink-0 text-indigo-200" />
                  <select
                    value={String(activeStudent.id)}
                    onChange={(e) => handleSelectStudent(e.target.value)}
                    aria-label="Öğrenci seç"
                    className="max-w-[150px] bg-transparent text-xs font-bold text-white outline-none [&>option]:text-slate-900"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black shadow-sm transition ${
                    editMode
                      ? 'bg-amber-300 text-slate-900 hover:bg-amber-200'
                      : 'border border-white/25 bg-white/12 text-white hover:bg-white/22'
                  }`}
                >
                  <Pencil size={13} />
                  {editMode ? 'Bitir' : 'Düzenle'}
                </button>
                <button
                  type="button"
                  onClick={handleOpenMatrix}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-indigo-900 shadow-sm transition hover:bg-indigo-50"
                >
                  <SlidersHorizontal size={13} />
                  Matris
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4 Glass KPI Cards */}
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-3.5 py-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-200/85">
              <Star size={12} className="fill-amber-300 text-amber-300" />
              Toplam Yıldız
            </div>
            <div className="mt-1 flex items-baseline gap-1 text-xl font-black">
              {summary.totalStars}
              <span className="text-xs font-bold text-white/55">/ {summary.maxStars}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-3.5 py-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-fuchsia-200/85">
              <Sparkles size={12} className="text-fuchsia-300" />
              Toplam XP
            </div>
            <div className="mt-1 text-xl font-black">{summary.totalXp.toLocaleString('tr-TR')}</div>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-3.5 py-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-200/85">
              <Crown size={12} className="text-emerald-300" />
              Usta Adımlar
            </div>
            <div className="mt-1 flex items-baseline gap-1 text-xl font-black">
              {summary.completedStages}
              <span className="text-xs font-bold text-white/55">/ {summary.totalStages}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-3.5 py-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-200/85">
              <ClipboardCheck size={12} className="text-sky-300" />
              Genel Başarı
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 text-xl font-black">
              {summary.overallAccuracyPct !== null ? `%${summary.overallAccuracyPct}` : '—'}
              <span className="text-[11px] font-bold text-white/55">{summary.totalQuestions} soru</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SIX SUBJECT WORLD CARDS (with mini radial rings) */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {world.islands.map((island) => {
          const isActive = activeIsland?.canon === island.canon;
          const pct = island.maxStars > 0 ? Math.round((island.stars / island.maxStars) * 100) : 0;
          return (
            <button
              key={island.canon}
              type="button"
              onClick={() => handleSelectIsland(island.canon)}
              className={`adv-world-card relative overflow-hidden rounded-2xl border p-3 text-left ${
                isActive
                  ? `border-transparent bg-gradient-to-br ${island.theme.gradient} text-white shadow-lg ring-2 ring-white/40`
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xl leading-none">{island.emoji}</span>
                <ProgressRing
                  size={34}
                  strokeWidth={4}
                  percent={pct}
                  color={isActive ? '#fef08a' : island.theme.trailColor}
                  trackColor={isActive ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.22)'}
                >
                  <span className={`text-[8px] font-black ${isActive ? 'text-white' : 'text-[var(--color-text)]'}`}>
                    %{pct}
                  </span>
                </ProgressRing>
              </div>
              <div className="mt-2 truncate text-xs font-black">{island.name}</div>
              <div className={`mt-0.5 flex items-center justify-between text-[10px] font-bold ${isActive ? 'text-white/85' : 'text-[var(--color-text-muted)]'}`}>
                <span>⭐ {island.stars}/{island.maxStars}</span>
                {island.weakCount > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${isActive ? 'bg-white/25 text-white' : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'}`}>
                    {island.weakCount}!
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. TWO-COLUMN COMMAND LAYOUT (Main Route Stage + Sticky Cockpit) */}
      {activeIsland && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
          {/* LEFT: MODERN CONSTELLATION ROUTE */}
          <section className="adv-starfield relative overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-6">
            {/* Island Header */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl text-white shadow-md ${activeIsland.theme.gradient}`}>
                  {activeIsland.emoji}
                </div>
                <div>
                  <h2 className="m-0 text-lg font-black tracking-tight text-[var(--color-text)] sm:text-xl">
                    {activeIsland.name} Rotası
                  </h2>
                  <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
                    {activeIsland.completedStages}/{activeIsland.totalStages} adım ustalıkta · {activeIsland.totalQuestions} soru · {activeIsland.stars}/{activeIsland.maxStars} yıldız
                  </p>
                </div>
              </div>

              {editMode && isTeacherOrAdmin && hasCustomOrder && (
                <button
                  type="button"
                  onClick={() => handleResetIslandOrder(activeIsland)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-black text-amber-700 transition hover:bg-amber-500 hover:text-white dark:text-amber-300"
                >
                  <RotateCcw size={13} />
                  Sırayı Sıfırla
                </button>
              )}
            </div>

            {editMode && isTeacherOrAdmin && (
              <div className="mb-4 rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200">
                ✏️ <strong>Düzenleme Modu Aktif:</strong> Kart altındaki <strong>↑ ↓</strong> ile sırayı değiştir, <strong>Kaynak</strong> ile kitap/test bağla veya <strong>Eşleşme</strong> ile düzelt.
              </div>
            )}

            {/* Vertical Glowing Timeline + Rich Glass Stage Cards */}
            <div className="relative space-y-3.5 pl-14 sm:space-y-4 sm:pl-[76px]">
              {/* Flowing vertical track line */}
              <div className="pointer-events-none absolute bottom-6 left-[23px] top-6 w-1 rounded-full bg-[var(--color-border)]/80 sm:left-[29px]">
                <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 4 100">
                  <line
                    x1="2"
                    y1="0"
                    x2="2"
                    y2="100"
                    stroke={activeIsland.theme.trailColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="adv-trail-flow opacity-70"
                  />
                </svg>
              </div>

              {activeIsland.stages.map((stage, index) => {
                const isMastered = stage.stars === 3;
                const isWeak = stage.stageState === 'weak';
                const isRecommended = stage.isRecommended && !editMode;
                const levelKey = stage.level?.key || 'starting';
                const levelBadge = LEVEL_BADGE_CLASS[levelKey] || LEVEL_BADGE_CLASS.starting;
                const testPct = stage.totalTests > 0 ? Math.round((stage.solvedTests / stage.totalTests) * 100) : 0;

                const orbGrad = isMastered
                  ? 'from-amber-400 to-orange-500 shadow-[0_0_22px_rgba(251,191,36,0.45)]'
                  : isWeak
                    ? 'from-rose-500 to-red-600 shadow-[0_0_22px_rgba(244,63,94,0.45)]'
                    : isRecommended
                      ? `${activeIsland.theme.nodeBg} shadow-[0_0_22px_rgba(99,102,241,0.42)]`
                      : stage.stars > 0
                        ? `${activeIsland.theme.nodeBg}`
                        : 'from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-600';

                return (
                  <div
                    key={stage.id}
                    ref={(el) => { nodeRefs.current[stage.id] = el; }}
                    className="relative"
                  >
                    {/* Glowing Orb Node on Track */}
                    <div className="absolute -left-14 top-1/2 flex -translate-y-1/2 items-center justify-center sm:-left-[76px]">
                      {isRecommended && (
                        <span
                          className="adv-pulse-ring pointer-events-none absolute -inset-1.5 rounded-full border-2"
                          style={{ borderColor: activeIsland.theme.trailColor }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedStageId(stage.id)}
                        aria-label={`Adım ${stage.stepNumber}: ${stage.shortTitle}`}
                        className={`adv-orb-btn relative flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-white bg-gradient-to-br text-white dark:border-slate-900 sm:h-14 sm:w-14 ${orbGrad}`}
                      >
                        {isMastered ? (
                          <Crown size={22} className="fill-yellow-100 text-yellow-50" />
                        ) : isWeak ? (
                          <AlertTriangle size={20} />
                        ) : (
                          <span className="text-base font-black sm:text-lg">
                            {String(stage.stepNumber).padStart(2, '0')}
                          </span>
                        )}
                        {stage.learnDone && !isMastered && (
                          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white dark:border-slate-900">
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Rich Glass Stage Card */}
                    <div
                      className={`adv-stage-card overflow-hidden rounded-2xl border bg-[var(--color-bg)]/55 backdrop-blur-sm ${
                        isRecommended
                          ? `${activeIsland.theme.border} ring-2 ring-indigo-500/25 shadow-md`
                          : isWeak
                            ? 'border-rose-500/35 bg-rose-500/[0.03]'
                            : isMastered
                              ? 'border-amber-400/35 bg-amber-500/[0.03]'
                              : 'border-[var(--color-border)] hover:border-indigo-400/45'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedStageId(stage.id)}
                        className="block w-full p-3.5 text-left sm:p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-black text-[var(--color-text-muted)] border border-[var(--color-border)]">
                              ADIM {String(stage.stepNumber).padStart(2, '0')}
                            </span>
                            {isRecommended && (
                              <span className="adv-float-bob rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-black text-white dark:bg-white dark:text-slate-900">
                                {stage.solvedTests > 0 || stage.studiedCount > 0 ? 'DEVAM ET' : 'ÖNERİLEN'}
                              </span>
                            )}
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${levelBadge}`}>
                              {stage.level?.label || 'Başlangıç'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  size={14}
                                  className={n <= stage.stars ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-600'}
                                />
                              ))}
                            </div>
                            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                              +{stage.xp} XP
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h3 className="m-0 text-sm font-black leading-snug text-[var(--color-text)] sm:text-[15px]">
                              {stage.shortTitle}
                            </h3>
                            <p className="m-0 mt-0.5 truncate text-[11px] font-medium text-[var(--color-text-muted)]">
                              {stage.miniRounds.length > 0
                                ? `${stage.miniRounds.length} kaynak kitap · ${stage.totalQuestions} çözülen soru`
                                : 'Henüz kaynak testi bağlanmamış'}
                            </p>
                            {Array.isArray(stage.studySources) && stage.studySources.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {stage.studySources.slice(0, 3).map((src) => {
                                  const sm = getStudySourceTypeMeta(src.type);
                                  const SIcon = sm.icon;
                                  return (
                                    <span
                                      key={src.id}
                                      className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[9px] font-black ${sm.badgeClass}`}
                                    >
                                      <SIcon size={9} />
                                      {sm.shortLabel}
                                    </span>
                                  );
                                })}
                                {stage.studySources.length > 3 && (
                                  <span className="rounded-md bg-[var(--color-surface)] px-1.5 py-0.5 text-[9px] font-black text-[var(--color-text-muted)] border border-[var(--color-border)]">
                                    +{stage.studySources.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {stage.accuracyPct !== null && (
                              <div
                                className={`rounded-xl px-2.5 py-1 text-center text-xs font-black ${
                                  stage.accuracyPct >= 85
                                    ? 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                                    : stage.accuracyPct >= 60
                                      ? 'bg-amber-500/14 text-amber-700 dark:text-amber-300'
                                      : 'bg-rose-500/14 text-rose-600 dark:text-rose-300'
                                }`}
                              >
                                %{stage.accuracyPct}
                              </div>
                            )}
                            <span className={`hidden h-8 w-8 items-center justify-center rounded-xl transition sm:flex ${activeIsland.theme.softBg} ${activeIsland.theme.accentText}`}>
                              <ArrowRight size={15} />
                            </span>
                          </div>
                        </div>

                        {/* Dual Progress Bars: Konu & Test */}
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[var(--color-text-muted)]">
                              <span className="inline-flex items-center gap-1">
                                <BookOpen size={11} className="text-indigo-500" />
                                Konu
                              </span>
                              <span className="font-black text-[var(--color-text)]">
                                {stage.studiedCount}/{stage.totalSubTopics}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]/80">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                                style={{ width: `${stage.studyPct || 0}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[var(--color-text-muted)]">
                              <span className="inline-flex items-center gap-1">
                                <ClipboardCheck size={11} className="text-emerald-500" />
                                Test
                              </span>
                              <span className="font-black text-[var(--color-text)]">
                                {stage.solvedTests}/{stage.totalTests}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]/80">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isWeak ? 'bg-rose-500' : `bg-gradient-to-r ${activeIsland.theme.gradient}`
                                }`}
                                style={{ width: `${testPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Inline Teacher Edit Toolbar */}
                      {editMode && isTeacherOrAdmin && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveStage(activeIsland, index, -1)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[10px] font-black text-[var(--color-text)] hover:border-amber-400 disabled:opacity-35"
                            >
                              <ArrowUp size={11} /> Yukarı
                            </button>
                            <button
                              type="button"
                              disabled={index === activeIsland.stages.length - 1}
                              onClick={() => handleMoveStage(activeIsland, index, 1)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[10px] font-black text-[var(--color-text)] hover:border-amber-400 disabled:opacity-35"
                            >
                              <ArrowDown size={11} /> Aşağı
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setStudySourceModal({ isOpen: true, stage })}
                              className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[10px] font-black text-white hover:bg-violet-700"
                            >
                              <BookMarked size={11} /> Konu Kaynağı
                            </button>
                            <button
                              type="button"
                              onClick={() => setAssignModal({ isOpen: true, theme: stage })}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-black text-white hover:bg-indigo-700"
                            >
                              <FolderPlus size={11} /> Test Kaynağı
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditModal({ isOpen: true, theme: stage, tab: 'theme' })}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-[var(--color-surface)] px-2.5 py-1 text-[10px] font-black text-amber-700 hover:bg-amber-500 hover:text-white dark:text-amber-300"
                            >
                              <Pencil size={11} /> Eşleşme
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT: STICKY LEARNING COCKPIT */}
          <AdventureSideCockpit
            island={activeIsland}
            badges={badges}
            isTeacherOrAdmin={isTeacherOrAdmin}
            onOpenStage={(stageId) => setSelectedStageId(stageId)}
            onScrollToStage={handleScrollToStage}
            onOpenBadges={() => setBadgesOpen(true)}
            onAssignFirstEmpty={(st) => {
              handleScrollToStage(st.id);
              setAssignModal({ isOpen: true, theme: st });
            }}
          />
        </div>
      )}

      <StageLauncherModal
        stage={selectedStage}
        island={activeIsland}
        studentId={activeStudent.id}
        isTeacherPreview={isTeacherOrAdmin}
        savingTopicKey={savingTopicKey}
        onToggleSubTopicStatus={handleToggleSubTopicStatus}
        onOpenAssignSource={(st) => {
          setSelectedStageId(null);
          setAssignModal({ isOpen: true, theme: st });
        }}
        onOpenEditMappings={(st) => {
          setSelectedStageId(null);
          setEditModal({ isOpen: true, theme: st, tab: 'theme' });
        }}
        onOpenStudySources={(st) => {
          setSelectedStageId(null);
          setStudySourceModal({ isOpen: true, stage: st });
        }}
        onClose={() => setSelectedStageId(null)}
        onNavigate={(path) => navigate(path)}
      />

      <AdventureBadgesModal
        isOpen={badgesOpen}
        onClose={() => setBadgesOpen(false)}
        badges={badges}
        rank={rank}
      />

      {isTeacherOrAdmin && (
        <>
          <AssignSourceModal
            isOpen={assignModal.isOpen}
            onClose={() => setAssignModal({ isOpen: false, theme: null })}
            theme={assignModal.theme}
            availableBooks={world.availableBooksCatalog || []}
            todayKey={todayKey}
            onAssignTests={handleAssignMultipleTests}
          />
          <EditMappingsModal
            isOpen={editModal.isOpen}
            onClose={() => setEditModal({ isOpen: false, theme: null, tab: 'theme' })}
            initialTab={editModal.tab}
            theme={editModal.theme}
            availableBooks={world.availableBooksCatalog || []}
            allBookTopics={world.allBookTopics || []}
            config={matrixConfig}
            onSaveConfig={handleSaveConfig}
          />
          <StudySourceModal
            isOpen={studySourceModal.isOpen}
            onClose={() => setStudySourceModal({ isOpen: false, stage: null })}
            stage={studySourceModal.stage}
            config={matrixConfig}
            onSaveConfig={handleSaveConfig}
          />
        </>
      )}
    </PageShell>
  );
}
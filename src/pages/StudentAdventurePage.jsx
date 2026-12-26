import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Check,
  Crown,
  FolderPlus,
  Map as MapIcon,
  Navigation,
  Pencil,
  Play,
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
import './StudentAdventurePage.css';

const WINDING_OFFSETS_DESKTOP = [0, -56, -84, -56, 0, 56, 84, 56];
const WINDING_OFFSETS_MOBILE = [0, -26, -38, -26, 0, 26, 38, 26];

function buildSmoothTrailPath(points) {
  if (!points || points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midY = (p0.y + p1.y) / 2;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function topicStorageKey(studentId) {
  return `etest_derslig5_progress_${studentId || 'guest'}`;
}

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
    return (
      searchParams.get('studentId') ||
      localStorage.getItem('etest_selected_student_id') ||
      ''
    );
  });

  const [activeIslandCanon, setActiveIslandCanon] = useState(() => searchParams.get('island') || '');
  const [selectedStageId, setSelectedStageId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [topicVersion, setTopicVersion] = useState(0);
  const [savingTopicKey, setSavingTopicKey] = useState(null);
  const [assignModal, setAssignModal] = useState({ isOpen: false, theme: null });
  const [editModal, setEditModal] = useState({ isOpen: false, theme: null, tab: 'theme' });
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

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
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keep student id synced for teacher preview vs student self-view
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
    return (
      students.find((s) => String(s.id) === String(selectedStudentId)) ||
      students[0] ||
      null
    );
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
        stageOrderBySubject: {
          ...(matrixConfig.stageOrderBySubject || {}),
          [island.canon]: orderedIds
        }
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
          : (tests || []).map((tt) => ({
              test: tt,
              scheduledDate: todayYMD,
              dayKey: targetDayKey || todayKey,
              dueDate: todayYMD
            }));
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
        return toAdd && toAdd.length > 0
          ? { ...dayRow, items: [...(dayRow.items || []), ...toAdd] }
          : dayRow;
      });
      await saveCoachingProfile({
        ...(activeProfile || {}),
        studentId: activeStudent.id,
        weeklyProgram: updatedWeeklyProgram
      });
      if (typeof refreshCoaching === 'function') await refreshCoaching(true);

      if (alsoPinToTheme && theme?.id) {
        const prevPinned = Array.isArray(matrixConfig.pinnedTestsByTheme?.[theme.id])
          ? matrixConfig.pinnedTestsByTheme[theme.id]
          : [];
        const mergedPinned = Array.from(new Set([...prevPinned, ...effectiveAssignments.map((a) => String(a.test.id))]));
        const nextCfg = {
          ...matrixConfig,
          pinnedTestsByTheme: { ...(matrixConfig.pinnedTestsByTheme || {}), [theme.id]: mergedPinned }
        };
        setMatrixConfig(saveTopicMatrixConfigLocal(nextCfg));
        await dbSaveTopicMatrixConfig(nextCfg);
      }

      const count = effectiveAssignments.length;
      if (distinctDates.size === 1) {
        showToast(`${count} test ${Array.from(distinctDates)[0]} tarihine planlandı!`, 'success');
      } else {
        showToast(`${count} test ${distinctDates.size} farklı güne planlandı!`, 'success');
      }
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

        try {
          localStorage.setItem(lsKey, JSON.stringify(merged));
        } catch {}
        setTopicVersion((v) => v + 1);

        if (typeof saveCoachingProfile === 'function') {
          await saveCoachingProfile({
            ...(activeProfile || {}),
            studentId: activeStudent.id,
            dersligTopicStatusMap: merged
          });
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
  const badges = computeAdventureBadges(world);
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;
  const emptySourceStages = activeIsland ? activeIsland.stages.filter((s) => s.totalTests === 0) : [];
  const overallStarPct =
    summary.maxStars > 0 ? Math.round((summary.totalStars / summary.maxStars) * 100) : 0;

  // S-curve layout geometry
  const offsets = isMobile ? WINDING_OFFSETS_MOBILE : WINDING_OFFSETS_DESKTOP;
  const rowHeight = isMobile ? (editMode ? 162 : 132) : (editMode ? 174 : 148);
  const topPad = isMobile ? 68 : 78;
  const bottomPad = isMobile ? 84 : 96;
  const svgWidth = isMobile ? 332 : 420;
  const centerX = svgWidth / 2;

  const trailPoints = activeIsland
    ? activeIsland.stages.map((st, idx) => ({
        x: centerX + offsets[idx % offsets.length],
        y: topPad + idx * rowHeight,
        stage: st,
        index: idx
      }))
    : [];

  const totalMapHeight =
    trailPoints.length > 0
      ? topPad + (trailPoints.length - 1) * rowHeight + bottomPad
      : 260;

  const trailPath = buildSmoothTrailPath(trailPoints);

  // Completed trail prefix up to the last stage with stars > 0 or recommended
  const lastActiveIdx = trailPoints.reduce((acc, pt, idx) => {
    if (pt.stage.stars > 0 || pt.stage.isRecommended) return idx;
    return acc;
  }, 0);
  const activeTrailPath =
    lastActiveIdx > 0 ? buildSmoothTrailPath(trailPoints.slice(0, lastActiveIdx + 1)) : '';

  const mascotTarget = activeIsland?.weakestStage || activeIsland?.recommendedStage || null;
  const mascotIsWeak = Boolean(activeIsland?.weakestStage);
  const hasCustomOrder = Boolean(
    activeIsland &&
      Array.isArray(matrixConfig.stageOrderBySubject?.[activeIsland.canon]) &&
      matrixConfig.stageOrderBySubject[activeIsland.canon].length > 0
  );

  return (
    <PageShell className="pb-16">
      {/* Top Hero Banner */}
      <section className="relative mb-5 overflow-hidden rounded-3xl border border-[var(--color-border)] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-4 text-white shadow-lg sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-3xl shadow-inner backdrop-blur-sm">
              {rank.icon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  Macera Haritası
                </span>
                <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[10px] font-black text-amber-100">
                  {rank.title}
                </span>
                {editMode && isTeacherOrAdmin && (
                  <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-black text-slate-900">
                    Düzenleme Açık
                  </span>
                )}
              </div>
              <h1 className="m-0 mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">
                {isTeacherOrAdmin ? `${activeStudent.name} · Önizleme` : 'Bilgi Maceran'}
              </h1>
              <p className="m-0 mt-0.5 text-xs font-semibold text-white/80">
                {editMode && isTeacherOrAdmin
                  ? 'Adım sırasını ↑ ↓ ile değiştir, kaynak bağla veya eşleşmeleri doğrudan düzenle.'
                  : 'Yumuşak kilit açık · İstediğin adıma dokun, konu çalış ve yıldızları topla!'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBadgesOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/20 px-3 py-2 text-xs font-black text-amber-100 backdrop-blur-sm transition hover:bg-amber-400/30"
            >
              <Award size={13} />
              Rozetler ({unlockedBadgesCount}/{badges.length})
            </button>
            <AdventureBadgesModal
        isOpen={badgesOpen}
        onClose={() => setBadgesOpen(false)}
        badges={badges}
        rank={rank}
      />

      {isTeacherOrAdmin && (
              <>
                <div className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-2.5 py-1.5 backdrop-blur-sm">
                  <UserCheck size={14} className="shrink-0 text-white/90" />
                  <select
                    value={String(activeStudent.id)}
                    onChange={(e) => handleSelectStudent(e.target.value)}
                    aria-label="Öğrenci seç"
                    className="max-w-[160px] bg-transparent text-xs font-bold text-white outline-none [&>option]:text-slate-900"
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
                      : 'border border-white/30 bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <Pencil size={13} />
                  {editMode ? 'Düzenlemeyi Bitir' : 'Haritayı Düzenle'}
                </button>
                <button
                  type="button"
                  onClick={handleOpenMatrix}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  <SlidersHorizontal size={13} />
                  Matris
                </button>
              </>
            )}
          </div>
        </div>

        {/* Stat Chips */}
        <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white/75">
              <Star size={12} className="fill-amber-300 text-amber-300" />
              Toplam Yıldız
            </div>
            <div className="mt-0.5 text-lg font-black">
              {summary.totalStars}
              <span className="text-xs font-bold text-white/70"> / {summary.maxStars}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white/75">
              <Sparkles size={12} className="text-amber-200" />
              Toplam XP
            </div>
            <div className="mt-0.5 text-lg font-black">{summary.totalXp.toLocaleString('tr-TR')}</div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white/75">
              <Crown size={12} className="text-emerald-200" />
              Usta Adımlar
            </div>
            <div className="mt-0.5 text-lg font-black">
              {summary.completedStages}
              <span className="text-xs font-bold text-white/70"> / {summary.totalStages}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white/75">
              <AlertTriangle size={12} className="text-rose-200" />
              Genel Başarı
            </div>
            <div className="mt-0.5 text-lg font-black">
              {summary.overallAccuracyPct !== null ? `%${summary.overallAccuracyPct}` : '—'}
              <span className="ml-1 text-[11px] font-bold text-white/75">
                ({summary.totalQuestions} soru)
              </span>
            </div>
          </div>
        </div>

        <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 transition-all duration-500"
            style={{ width: `${overallStarPct}%` }}
          />
        </div>
      </section>

      {/* Island (Subject) Selector Tabs */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {world.islands.map((island) => {
          const isActive = activeIsland?.canon === island.canon;
          return (
            <button
              key={island.canon}
              type="button"
              onClick={() => handleSelectIsland(island.canon)}
              className={`relative flex shrink-0 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                isActive
                  ? `border-transparent bg-gradient-to-r ${island.theme.gradient} text-white shadow-md`
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400/50'
              }`}
            >
              <span className="text-xl leading-none">{island.emoji}</span>
              <div>
                <div className="whitespace-nowrap text-xs font-black">{island.name}</div>
                <div
                  className={`flex items-center gap-1.5 text-[10px] font-bold ${
                    isActive ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  <span>
                    ⭐ {island.stars}/{island.maxStars}
                  </span>
                  {island.weakCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {island.weakCount} zayıf
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Island Map Area */}
      {activeIsland && (
        <div className="adv-map-canvas overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-6">
          {editMode && isTeacherOrAdmin && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-200">
                ✏️ <strong>Düzenleme Modu:</strong> Adım sırasını ↑ ↓ ile kaydır, <strong>+</strong> ile kaynak bağla, <strong>kalem</strong> ile eşleşme düzelt.
              </div>
              {hasCustomOrder && (
                <button
                  type="button"
                  onClick={() => handleResetIslandOrder(activeIsland)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-black text-amber-700 hover:bg-amber-500 hover:text-white dark:text-amber-300"
                >
                  <RotateCcw size={12} />
                  Sırayı Sıfırla
                </button>
              )}
            </div>
          )}
          {/* Friendly Mascot / Guide Bubble */}
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
              mascotIsWeak
                ? 'border-rose-500/30 bg-rose-500/[0.07]'
                : `${activeIsland.theme.border} ${activeIsland.theme.softBg}`
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-surface)] text-2xl shadow-sm border border-[var(--color-border)]">
                {mascotIsWeak ? '🩹' : activeIsland.emoji}
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                  {mascotIsWeak ? 'Öncelikli Telafi Önerisi' : 'Sıradaki Önerilen Adım'}
                </div>
                <div className="text-sm font-black text-[var(--color-text)]">
                  {mascotTarget
                    ? `Adım ${mascotTarget.stepNumber}: ${mascotTarget.shortTitle}`
                    : `${activeIsland.name} Adası`}
                </div>
                <div className="text-xs font-medium text-[var(--color-text-muted)]">
                  {mascotIsWeak
                    ? `Başarı %${mascotTarget.accuracyPct ?? 0} — yanlışları gözden geçirip 1 ek testle güçlendir.`
                    : mascotTarget?.totalTests === 0
                      ? 'Bu adıma henüz kaynak testi bağlanmamış; konu çalışmasına başlayabilirsin.'
                      : mascotTarget
                        ? `${mascotTarget.studiedCount}/${mascotTarget.totalSubTopics} konu · ${mascotTarget.solvedTests}/${mascotTarget.totalTests} test tamamlandı.`
                        : 'Tüm adımları keşfet!'}
                </div>
              </div>
            </div>

            {mascotTarget && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleScrollToStage(mascotTarget.id)}
                  title="Haritada bu adıma odaklan"
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
                >
                  <Navigation size={13} />
                  <span className="hidden sm:inline">Odaklan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStageId(mascotTarget.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r px-4 text-xs font-black text-white shadow-sm transition hover:opacity-95 ${
                    mascotIsWeak ? 'from-rose-500 to-orange-500' : activeIsland.theme.gradient
                  }`}
                >
                  <Play size={13} fill="currentColor" />
                  {mascotIsWeak ? 'Telafiye Git' : 'Adımı Aç'}
                  <ArrowRight size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Missing source quick-fill alert for teacher / empty hint for student */}
          {isTeacherOrAdmin && emptySourceStages.length > 0 ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 py-2.5">
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                Bu adada <strong>{emptySourceStages.length} adımda</strong> henüz eşleşen kaynak testi yok.
              </div>
              <button
                type="button"
                onClick={() => {
                  const firstEmpty = emptySourceStages[0];
                  handleScrollToStage(firstEmpty.id);
                  setAssignModal({ isOpen: true, theme: firstEmpty });
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-black text-white shadow-xs transition hover:bg-amber-600"
              >
                <FolderPlus size={12} />
                İlk Eksik Adıma Bağla
              </button>
            </div>
          ) : (
            activeIsland.stages.every((s) => s.totalTests === 0) && (
              <div className="mb-4 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-3 text-center text-xs font-semibold text-[var(--color-text-muted)]">
                Bu derste henüz eşleşen kaynak testi yok. Konu çalışmalarını yine de takip edebilirsin!
              </div>
            )
          )}

          {/* Winding S-Curve Map */}
          <div className="flex justify-center overflow-x-auto py-2">
            <div
              className="relative shrink-0"
              style={{ width: `${svgWidth}px`, height: `${totalMapHeight}px` }}
            >
              {/* Connecting SVG Trail */}
              {trailPath && (
                <svg
                  width={svgWidth}
                  height={totalMapHeight}
                  viewBox={`0 0 ${svgWidth} ${totalMapHeight}`}
                  className="pointer-events-none absolute inset-0"
                  aria-hidden="true"
                >
                  <path
                    d={trailPath}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray="16 14"
                    className="text-slate-300/80 dark:text-slate-700/80"
                  />
                  {activeTrailPath && (
                    <path
                      d={activeTrailPath}
                      fill="none"
                      stroke={activeIsland.theme.trailColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeOpacity="0.88"
                    />
                  )}
                </svg>
              )}

              {/* Tactile Stage Nodes */}
              {trailPoints.map(({ x, y, stage, index }) => {
                const isMastered = stage.stars === 3;
                const isWeak = stage.stageState === 'weak';
                const isActive = stage.isRecommended && !editMode;
                const nodeGrad = isMastered
                  ? 'from-amber-400 to-orange-500'
                  : isWeak
                    ? 'from-rose-500 to-red-600'
                    : activeIsland.theme.nodeBg;
                const nodeShadow = isMastered
                  ? 'shadow-[0_6px_0_0_rgba(180,83,9,0.92)]'
                  : isWeak
                    ? 'shadow-[0_6px_0_0_rgba(159,18,57,0.92)]'
                    : activeIsland.theme.nodeShadow;

                return (
                  <div
                    key={stage.id}
                    ref={(el) => {
                      nodeRefs.current[stage.id] = el;
                    }}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                    style={{ left: `${x}px`, top: `${y}px`, width: isMobile ? '176px' : '210px' }}
                  >
                    {/* Recommended Floating Pill */}
                    {isActive && (
                      <div className="adv-float-bob mb-1.5 rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white shadow-md dark:bg-white dark:text-slate-900">
                        {stage.solvedTests > 0 || stage.studiedCount > 0 ? 'DEVAM ET' : 'BAŞLA'}
                      </div>
                    )}

                    {/* Node Circle Wrapper */}
                    <div className="relative flex items-center justify-center">
                      {isActive && (
                        <span
                          className="adv-pulse-ring pointer-events-none absolute -inset-2 rounded-full border-4"
                          style={{ borderColor: activeIsland.theme.trailColor }}
                        />
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedStageId(stage.id)}
                        className={`adv-node-btn relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br text-white dark:border-slate-900 sm:h-[72px] sm:w-[72px] ${nodeGrad} ${nodeShadow}`}
                        aria-label={`Adım ${stage.stepNumber}: ${stage.shortTitle}`}
                      >
                        {isMastered ? (
                          <Crown size={28} className="fill-yellow-200 text-yellow-100 drop-shadow-xs" />
                        ) : isWeak ? (
                          <AlertTriangle size={26} className="text-white" />
                        ) : stage.stars >= 1 ? (
                          <span className="text-2xl font-black drop-shadow-xs">
                            {stage.stepNumber}
                          </span>
                        ) : (
                          <span className="text-2xl font-black opacity-95">
                            {stage.stepNumber}
                          </span>
                        )}

                        {stage.learnDone && !isMastered && (
                          <span
                            title="Konu çalışması tamam"
                            className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow-sm dark:border-slate-900"
                          >
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    </div>

                    {/* 3 Mini Stars */}
                    <div className="mt-2.5 flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          size={14}
                          className={
                            n <= stage.stars
                              ? 'fill-amber-400 text-amber-500 drop-shadow-xs'
                              : 'text-slate-300 dark:text-slate-600'
                          }
                        />
                      ))}
                    </div>

                    {/* Stage Label & Compact Stats Pill */}
                    <button
                      type="button"
                      onClick={() => setSelectedStageId(stage.id)}
                      className="mt-1 max-w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2.5 py-1 text-center shadow-xs backdrop-blur-xs transition hover:border-indigo-400"
                    >
                      <div className="line-clamp-2 text-[11px] font-black leading-tight text-[var(--color-text)] sm:text-xs">
                        {stage.shortTitle}
                      </div>
                      <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] font-bold text-[var(--color-text-muted)]">
                        {stage.totalTests > 0 ? (
                          <span>
                            {stage.solvedTests}/{stage.totalTests} test
                          </span>
                        ) : (
                          <span>
                            {stage.studiedCount}/{stage.totalSubTopics} konu
                          </span>
                        )}
                        {stage.accuracyPct !== null && (
                          <span
                            className={
                              stage.accuracyPct >= 85
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : stage.accuracyPct >= 60
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            · %{stage.accuracyPct}
                          </span>
                        )}
                      </div>
                    </button>

                    {editMode && isTeacherOrAdmin && (
                      <div className="mt-1.5 flex items-center gap-1 rounded-xl border border-amber-500/35 bg-[var(--color-surface)] px-1.5 py-1 shadow-sm">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveStage(activeIsland, index, -1)}
                          title="Yukarı taşı"
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--color-text)] hover:bg-amber-500/15 disabled:opacity-30"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={index === activeIsland.stages.length - 1}
                          onClick={() => handleMoveStage(activeIsland, index, 1)}
                          title="Aşağı taşı"
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--color-text)] hover:bg-amber-500/15 disabled:opacity-30"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAssignModal({ isOpen: true, theme: stage })}
                          title="Bu adıma kitap/test bağla veya ata"
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-indigo-600 hover:bg-indigo-500/15 dark:text-indigo-300"
                        >
                          <FolderPlus size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditModal({ isOpen: true, theme: stage, tab: 'theme' })}
                          title="Eşleşmeleri düzenle"
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
                        >
                          <Pencil size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Island Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--color-border)] pt-3 text-[11px] font-bold text-[var(--color-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Star size={12} className="fill-amber-400 text-amber-500" />
              3 Yıldız = Ustalık (≥%85)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
              2 Yıldız = Gelişiyor (%60–84)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-500" />
              Telafi = Zayıf (&lt;%60)
            </span>
            <span className="inline-flex items-center gap-1">
              <Check size={12} className="text-emerald-500" />
              Konu çalışması bitti
            </span>
          </div>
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
        onClose={() => setSelectedStageId(null)}
        onNavigate={(path) => navigate(path)}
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
        </>
      )}
    </PageShell>
  );
}
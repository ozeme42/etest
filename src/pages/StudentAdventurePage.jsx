import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Crown,
  Map as MapIcon,
  Play,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserCheck
} from 'lucide-react';
import { PageShell, EmptyState } from '../components/v2';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCoaching } from '../context/CoachingContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { toUUID, dbGetTopicMatrixConfig } from '../services/supabaseService';
import {
  loadTopicMatrixConfigLocal,
  saveTopicMatrixConfigLocal
} from '../features/topic-matrix/domain/topicMatrixSelectors';
import { buildAdventureWorld } from '../features/student-adventure/domain/adventureSelectors';
import StageLauncherModal from '../features/student-adventure/components/StageLauncherModal';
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

export default function StudentAdventurePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth() || {};
  const { users = [] } = useUser() || {};
  const { coachingProfiles = [] } = useCoaching() || {};
  const { books = [], bookTests = [], refreshTrackedBooks } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};

  const isTeacherOrAdmin = currentUser?.role === 'teacher' || currentUser?.role === 'admin';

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
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const didRefreshRef = useRef(false);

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
    if (!activeStudent) return { islands: [], summary: null };
    return buildAdventureWorld({
      student: activeStudent,
      coachingProfile: activeProfile,
      books,
      bookTests,
      submissions,
      users,
      matrixConfig
    });
  }, [activeStudent, activeProfile, books, bookTests, submissions, users, matrixConfig]);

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

  const handleOpenMatrix = () => {
    const qs = activeStudent?.id ? `?studentId=${encodeURIComponent(activeStudent.id)}` : '';
    navigate(`/topic-matrix${qs}`);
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
  const overallStarPct =
    summary.maxStars > 0 ? Math.round((summary.totalStars / summary.maxStars) * 100) : 0;

  // S-curve layout geometry
  const offsets = isMobile ? WINDING_OFFSETS_MOBILE : WINDING_OFFSETS_DESKTOP;
  const rowHeight = isMobile ? 132 : 148;
  const topPad = isMobile ? 64 : 74;
  const bottomPad = isMobile ? 76 : 86;
  const svgWidth = isMobile ? 320 : 380;
  const centerX = svgWidth / 2;

  const trailPoints = activeIsland
    ? activeIsland.stages.map((st, idx) => ({
        x: centerX + offsets[idx % offsets.length],
        y: topPad + idx * rowHeight,
        stage: st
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
              </div>
              <h1 className="m-0 mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">
                {isTeacherOrAdmin ? `${activeStudent.name} · Önizleme` : 'Bilgi Maceran'}
              </h1>
              <p className="m-0 mt-0.5 text-xs font-semibold text-white/80">
                Yumuşak kilit açık · İstediğin adıma dokun, konu çalış ve yıldızları topla!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                  onClick={handleOpenMatrix}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  <SlidersHorizontal size={13} />
                  Eşleşmeleri Düzenle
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
              <button
                type="button"
                onClick={() => setSelectedStageId(mascotTarget.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95 ${
                  mascotIsWeak ? 'from-rose-500 to-orange-500' : activeIsland.theme.gradient
                }`}
              >
                <Play size={13} fill="currentColor" />
                {mascotIsWeak ? 'Telafiye Git' : 'Adımı Aç'}
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {/* Empty source hint */}
          {activeIsland.stages.every((s) => s.totalTests === 0) && (
            <div className="mb-4 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-3 text-center text-xs font-semibold text-[var(--color-text-muted)]">
              Bu derste henüz eşleşen kaynak testi yok. Konu çalışmalarını yine de takip edebilirsin!
              {isTeacherOrAdmin && (
                <button
                  type="button"
                  onClick={handleOpenMatrix}
                  className="ml-2 font-black text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-300"
                >
                  Matristen kaynak ekle
                </button>
              )}
            </div>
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
              {trailPoints.map(({ x, y, stage }) => {
                const isMastered = stage.stars === 3;
                const isWeak = stage.stageState === 'weak';
                const isActive = stage.isRecommended;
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
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                    style={{ left: `${x}px`, top: `${y}px`, width: isMobile ? '156px' : '188px' }}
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
        onClose={() => setSelectedStageId(null)}
        onNavigate={(path) => navigate(path)}
      />
    </PageShell>
  );
}
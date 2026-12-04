import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, UserPlus, BookOpen, Gift, Check, Plus, Trash2,
  Sparkles, Layers, BarChart3, Edit2, ShieldCheck,
  Send, Heart, LayoutGrid, FolderOpen
} from 'lucide-react';
import { getTurkeyToday } from '../../utils/dateHelpers';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { normalizeWeeklyProgram } from '../ProgramCenter';
import AddTaskModal, { getTodayKey } from '../program/AddTaskModal';
import ProgramTemplatesModal from '../program/ProgramTemplatesModal';
import BookDistributorWizardModal from '../program/BookDistributorWizardModal';
import {
  getTodayDayShortKey,
  KIDS_STARTER_HABITS,
  DEFAULT_REWARDS_CATALOG,
  getHabitDoneOnDate,
  calcKidsStarBalance,
  computeDailyRoutineStreak
} from '../../utils/kidsHabitDefaults';

const DAYS_SHORT = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];
const DAY_FULL = {
  Pzt: 'Pazartesi', Sal: 'Salı', Çrş: 'Çarşamba',
  Prş: 'Perşembe', Cum: 'Cuma', Cts: 'Cumartesi', Paz: 'Pazar',
};

const QUICK_ENCOURAGEMENTS = [
  'Bugün rutinlerini tamamladığında akşam film seçimi senin 🎬❤️',
  'Sadece 10 dakika başlaman bile harika, seninle gurur duyuyorum 🌟',
  'Bugün tüm görevler biterse +20 ekstra yıldız benden 🎁✨',
];

export default function CoachWorkspaceView({
  students = [],
  data = {},
  teacherHomeworks = [],
  teacherSubmissions = [],
  isDark = false,
  currentUser,
  getCoachingProfileForStudent,
  saveCoachingProfile,
  pendingApprovalsTotal = 0,
  onOpenAddStudent,
  onEditStudent,
  onOpenReport,
  onSwitchToClassic,
}) {
  const navigate = useNavigate();
  const isNarrow = useMediaQuery('(max-width: 900px)');
  const todayKey = useMemo(() => getTodayDayShortKey(), []);
  const todayProgramKey = useMemo(() => getTodayKey(), []);
  const todayYMD = useMemo(() => getTurkeyToday(), []);

  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(() => (students[0]?.id || null));
  const [stageTab, setStageTab] = useState('today'); // 'today' | 'rewards' | 'progress'
  const [selectedDay, setSelectedDay] = useState(todayProgramKey);

  // Modals
  const [showAddTask, setShowAddTask] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showBookDist, setShowBookDist] = useState(false);

  // Quick routine & reward inputs
  const [newRoutineLabel, setNewRoutineLabel] = useState('');
  const [newRoutineCat, setNewRoutineCat] = useState('yasam');
  const [encNoteDraft, setEncNoteDraft] = useState('');
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardCost, setNewRewardCost] = useState('150');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 2400);
  };

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(students[0].id);
    } else if (selectedStudentId && students.length > 0 && !students.some((s) => String(s.id) === String(selectedStudentId))) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      (s.name || '').toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === String(selectedStudentId)) || null,
    [students, selectedStudentId]
  );

  const selectedProfile = useMemo(
    () => (selectedStudent ? (getCoachingProfileForStudent(selectedStudent.id) || {}) : {}),
    [selectedStudent, getCoachingProfileForStudent]
  );

  useEffect(() => {
    setEncNoteDraft(selectedProfile?.dailyEncouragement?.text || '');
  }, [selectedStudentId, selectedProfile?.dailyEncouragement?.text]);

  const isSimpleKidsMode = selectedProfile?.simpleKidsMode !== false;

  const habits = useMemo(
    () => (Array.isArray(selectedProfile?.habits) ? selectedProfile.habits : []),
    [selectedProfile?.habits]
  );

  const weeklyProgram = useMemo(
    () => normalizeWeeklyProgram(selectedProfile?.weeklyProgram),
    [selectedProfile?.weeklyProgram]
  );

  const activeDayRow = weeklyProgram.find((d) => d.day === selectedDay) || weeklyProgram[0];

  const rewardsCatalog = useMemo(() => {
    const custom = selectedProfile?.rewardsCatalog;
    return Array.isArray(custom) && custom.length > 0 ? custom : DEFAULT_REWARDS_CATALOG;
  }, [selectedProfile?.rewardsCatalog]);

  const rewardRequests = useMemo(
    () => (Array.isArray(selectedProfile?.rewardRequests) ? selectedProfile.rewardRequests : []),
    [selectedProfile?.rewardRequests]
  );
  const pendingRewards = rewardRequests.filter((r) => r.status === 'pending');

  const starBalance = useMemo(
    () => calcKidsStarBalance({ gamificationXp: 0, profile: selectedProfile }),
    [selectedProfile]
  );

  const selectedStudentStats = useMemo(() => {
    if (!selectedStudent) return { subs: [], avg: 0, totalQ: 0, homeworksCount: 0 };
    const subs = teacherSubmissions.filter((s) => String(s.studentId) === String(selectedStudent.id));
    let totalQ = 0;
    let totalC = 0;
    subs.forEach((s) => {
      const c = Number(s.correctCount ?? s.correct ?? 0);
      const w = Number(s.wrongCount ?? s.wrong ?? 0);
      const b = Number(s.emptyCount ?? s.blankCount ?? 0);
      totalQ += Number(s.totalQuestions || (c + w + b) || 10);
      totalC += c;
    });
    const avg = totalQ > 0 ? Math.round((totalC / totalQ) * 100) : 0;
    return {
      subs,
      avg,
      totalQ,
      homeworksCount: teacherHomeworks.length,
    };
  }, [selectedStudent, teacherSubmissions, teacherHomeworks.length]);

  const persistProfilePatch = async (patch) => {
    if (!selectedStudent || !saveCoachingProfile) return;
    await saveCoachingProfile({
      ...selectedProfile,
      studentId: selectedStudent.id,
      ...patch,
    });
  };

  // Actions
  const handleToggleSimpleKidsMode = async () => {
    const next = !isSimpleKidsMode;
    await persistProfilePatch({ simpleKidsMode: next });
    showToast(next ? '✨ Öğrenci için Sade Görünüm açıldı!' : 'Klasik detaylı görünüm açıldı.');
  };

  const handleToggleHabitToday = async (habitId) => {
    const nextHabits = habits.map((h) => {
      if (h.id !== habitId) return h;
      const done = !getHabitDoneOnDate(h, todayKey, todayYMD);
      return {
        ...h,
        days: { ...(h.days || {}), [todayKey]: done },
        history: { ...(h.history || {}), [todayYMD]: done },
      };
    });
    await persistProfilePatch({ habits: nextHabits });
  };

  const handleLoadStarterHabits = async () => {
    const existingLabels = new Set(habits.map((h) => h.label.toLowerCase().trim()));
    const toAdd = KIDS_STARTER_HABITS
      .filter((item) => !existingLabels.has(item.label.toLowerCase().trim()))
      .map((item) => ({
        ...item,
        id: `${item.id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        days: DAYS_SHORT.reduce((a, d) => ({ ...a, [d]: false }), {}),
        history: {},
      }));
    if (toAdd.length === 0) {
      showToast('5. sınıf rutinleri zaten ekli.');
      return;
    }
    await persistProfilePatch({ habits: [...habits, ...toAdd] });
    showToast(`🎒 ${toAdd.length} yeni rutin eklendi!`);
  };

  const handleAddRoutine = async (e) => {
    e.preventDefault();
    const label = newRoutineLabel.trim();
    if (!label) return;
    const item = {
      id: `kid_${Date.now()}`,
      label,
      emoji: newRoutineCat === 'ders' ? '📚' : '🌟',
      category: newRoutineCat,
      xp: 10,
      days: DAYS_SHORT.reduce((a, d) => ({ ...a, [d]: false }), {}),
      history: {},
    };
    setNewRoutineLabel('');
    await persistProfilePatch({ habits: [...habits, item] });
    showToast('✅ Rutin eklendi!');
  };

  const handleDeleteRoutine = async (habitId) => {
    await persistProfilePatch({ habits: habits.filter((h) => h.id !== habitId) });
  };

  const handleAddProgramTask = async (dayKey, item) => {
    const nextProg = weeklyProgram.map((d) =>
      d.day === dayKey ? { ...d, items: [...(d.items || []), item] } : d
    );
    setSelectedDay(dayKey);
    await persistProfilePatch({ weeklyProgram: nextProg });
    showToast('✅ Görev programa eklendi!');
  };

  const handleToggleProgramTask = async (dayKey, itemId) => {
    const nextProg = weeklyProgram.map((d) =>
      d.day === dayKey
        ? { ...d, items: (d.items || []).map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)) }
        : d
    );
    await persistProfilePatch({ weeklyProgram: nextProg });
  };

  const handleDeleteProgramTask = async (dayKey, itemId) => {
    const nextProg = weeklyProgram.map((d) =>
      d.day === dayKey ? { ...d, items: (d.items || []).filter((it) => it.id !== itemId) } : d
    );
    await persistProfilePatch({ weeklyProgram: nextProg });
  };

  const handleResolveReward = async (reqId, approve) => {
    let refund = 0;
    const nextReqs = rewardRequests.map((r) => {
      if (r.id !== reqId) return r;
      if (!approve && r.status === 'pending') refund = Number(r.cost || 0);
      return { ...r, status: approve ? 'approved' : 'rejected', resolvedAt: new Date().toISOString() };
    });
    const prevKg = selectedProfile?.kidsGamification || {};
    const nextKg = refund > 0
      ? { ...prevKg, spentXp: Math.max(0, Number(prevKg.spentXp || 0) - refund) }
      : prevKg;
    await persistProfilePatch({ rewardRequests: nextReqs, kidsGamification: nextKg });
    showToast(approve ? '✅ Ödül onaylandı!' : '↩️ İade edildi.');
  };

  const handleGiveBonusStars = async (amt) => {
    const prevKg = selectedProfile?.kidsGamification || {};
    const nextKg = {
      ...prevKg,
      bonusXp: Number(prevKg.bonusXp || 0) + amt,
      spentXp: Number(prevKg.spentXp || 0),
    };
    await persistProfilePatch({ kidsGamification: nextKg });
    showToast(`🌟 +${amt} Bonus Yıldız gönderildi!`);
  };

  const handlePublishEncouragement = async () => {
    const clean = encNoteDraft.trim();
    const payload = clean ? { text: clean, updatedAt: new Date().toISOString(), seenAt: null } : null;
    await persistProfilePatch({ dailyEncouragement: payload });
    showToast(clean ? '💌 Destek notu öğrenci ekranına gönderildi!' : 'Not temizlendi.');
  };

  const handleAddRewardItem = async (e) => {
    e.preventDefault();
    const title = newRewardTitle.trim();
    if (!title) return;
    const nextCatalog = [
      ...rewardsCatalog,
      { id: `rew_${Date.now()}`, title, emoji: '🎁', cost: Math.max(10, Number(newRewardCost) || 100) },
    ];
    setNewRewardTitle('');
    await persistProfilePatch({ rewardsCatalog: nextCatalog });
    showToast('🎁 Ödül eklendi!');
  };

  const handleDeleteRewardItem = async (id) => {
    await persistProfilePatch({ rewardsCatalog: rewardsCatalog.filter((r) => r.id !== id) });
  };

  const totalPendingGlobalRewards = useMemo(() => {
    return students.reduce((acc, st) => {
      const prof = getCoachingProfileForStudent(st.id);
      const reqs = Array.isArray(prof?.rewardRequests) ? prof.rewardRequests : [];
      return acc + reqs.filter((r) => r.status === 'pending').length;
    }, 0);
  }, [students, getCoachingProfileForStudent]);

  // Design tokens
  const bgPage = isDark ? '#0b0f19' : '#f4f6fb';
  const surface = isDark ? '#141927' : '#ffffff';
  const subSurface = isDark ? '#1b2236' : '#f8fafc';
  const border = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  const selectedGradeName = selectedStudent
    ? (data?.grades?.find((g) => String(g.id) === String(selectedStudent.grade || selectedStudent.gradeId))?.name || 'Öğrenci')
    : '';

  const habitsDoneCount = habits.filter((h) => getHabitDoneOnDate(h, todayKey, todayYMD)).length;
  const routineStreak = computeDailyRoutineStreak(habits);

  return (
    <div style={{ minHeight: '100vh', background: bgPage, padding: 'clamp(0.75rem, 2vw, 1.5rem)', fontFamily: "'Outfit', system-ui, sans-serif", boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1420, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* ── SLIM TOP BAR ── */}
        <div
          style={{
            background: surface,
            border: `1.5px solid ${border}`,
            borderRadius: 18,
            padding: '0.85rem 1.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: textMain }}>
                Koçluk &amp; Takip Çalışma Alanı
              </h1>
              <div style={{ fontSize: '0.76rem', color: textMuted, fontWeight: 600 }}>
                Hoş geldiniz, {currentUser?.name || 'Koçum'} • Soldan öğrenciyi seçin, her şeyi tek ekrandan yönetin
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {(pendingApprovalsTotal > 0 || totalPendingGlobalRewards > 0) && (
              <button
                type="button"
                onClick={() => navigate('/approvals')}
                style={{
                  padding: '0.48rem 0.85rem',
                  borderRadius: 10,
                  border: '1.5px solid #f59e0b',
                  background: isDark ? 'rgba(245,158,11,0.16)' : '#fffbeb',
                  color: isDark ? '#fde68a' : '#b45309',
                  fontWeight: 900,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Gift size={14} /> Onay Bekleyen ({pendingApprovalsTotal + totalPendingGlobalRewards})
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/homeworks')}
              style={{
                padding: '0.48rem 0.85rem',
                borderRadius: 10,
                border: `1.5px solid ${border}`,
                background: subSurface,
                color: textMain,
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <BookOpen size={14} /> Ödev Ver
            </button>

            <button
              type="button"
              onClick={onOpenAddStudent}
              style={{
                padding: '0.48rem 0.9rem',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: 'white',
                fontWeight: 900,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <UserPlus size={14} /> + Öğrenci
            </button>

            <button
              type="button"
              onClick={onSwitchToClassic}
              style={{
                padding: '0.48rem 0.85rem',
                borderRadius: 10,
                border: `1.5px dashed ${border}`,
                background: 'transparent',
                color: textMuted,
                fontWeight: 800,
                fontSize: '0.75rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
              title="Yapay zeka soru üretici, PDF kırpıcı ve tüm tabloların olduğu klasik görünüme geç"
            >
              <LayoutGrid size={14} /> Klasik Panel
            </button>
          </div>
        </div>

        {/* ── 2-PANE MASTER-DETAIL WORKSPACE ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isNarrow ? '1fr' : '290px minmax(0, 1fr)',
            gap: '1rem',
            alignItems: 'start',
          }}
        >
          {/* LEFT RAIL: STUDENTS SELECTOR */}
          <div
            style={{
              background: surface,
              border: `1.5px solid ${border}`,
              borderRadius: 18,
              padding: '0.9rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              maxWidth: '100%',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={14} color={textMuted} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Öğrenci ara..."
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.52rem 0.75rem 0.52rem 2rem',
                  borderRadius: 10,
                  border: `1.5px solid ${border}`,
                  background: subSurface,
                  color: textMain,
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 540, overflowY: 'auto' }}>
              {filteredStudents.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem', fontSize: '0.8rem', color: textMuted }}>
                  Henüz öğrenci yok. Sağ üstten &quot;+ Öğrenci&quot; ekleyin.
                </div>
              ) : (
                filteredStudents.map((st) => {
                  const active = String(st.id) === String(selectedStudent?.id);
                  const prof = getCoachingProfileForStudent(st.id) || {};
                  const hList = Array.isArray(prof.habits) ? prof.habits : [];
                  const hDone = hList.filter((h) => getHabitDoneOnDate(h, todayKey, todayYMD)).length;
                  const reqCount = Array.isArray(prof.rewardRequests)
                    ? prof.rewardRequests.filter((r) => r.status === 'pending').length
                    : 0;
                  const gName = data?.grades?.find((g) => String(g.id) === String(st.grade || st.gradeId))?.name || '';

                  return (
                    <button
                      type="button"
                      key={st.id}
                      onClick={() => setSelectedStudentId(st.id)}
                      style={{
                        width: '100%',
                        padding: '0.68rem 0.78rem',
                        borderRadius: 13,
                        border: active
                          ? '1.5px solid #6366f1'
                          : `1px solid ${reqCount > 0 ? '#f59e0b' : border}`,
                        background: active
                          ? (isDark ? 'rgba(99,102,241,0.18)' : '#eef2ff')
                          : subSurface,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            background: active ? '#6366f1' : (isDark ? '#334155' : '#cbd5e1'),
                            color: 'white',
                            fontWeight: 900,
                            fontSize: '0.88rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {(st.name || 'Ö').charAt(0).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 900, fontSize: '0.86rem', color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {st.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: textMuted }}>
                            {gName ? `${gName} • ` : ''}Rutin: {hDone}/{hList.length}
                          </div>
                        </div>
                      </div>

                      {reqCount > 0 && (
                        <span
                          style={{
                            background: '#f59e0b',
                            color: '#0f172a',
                            fontSize: '0.66rem',
                            fontWeight: 900,
                            padding: '2px 7px',
                            borderRadius: 99,
                            flexShrink: 0,
                          }}
                        >
                          🎁 {reqCount}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT DETAIL STAGE */}
          <div
            style={{
              background: surface,
              border: `1.5px solid ${border}`,
              borderRadius: 18,
              padding: '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              minWidth: 0,
            }}
          >
            {!selectedStudent ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: textMuted, fontWeight: 700 }}>
                Yönetmek için soldan bir öğrenci seçin.
              </div>
            ) : (
              <>
                {/* Selected Student Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    paddingBottom: '0.85rem',
                    borderBottom: `1.5px solid ${border}`,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 900, color: textMain }}>
                        {selectedStudent.name}
                      </h2>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 9px', borderRadius: 99, background: isDark ? 'rgba(99,102,241,0.2)' : '#eef2ff', color: isDark ? '#a5b4fc' : '#4f46e5' }}>
                        {selectedGradeName}
                      </span>
                      <span style={{ fontSize: '0.74rem', fontWeight: 900, padding: '2px 9px', borderRadius: 99, background: isDark ? 'rgba(245,158,11,0.2)' : '#fef3c7', color: '#d97706' }}>
                        🌟 {starBalance.available} Puan
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: textMuted, fontWeight: 700, marginTop: 2 }}>
                      Bugünkü Rutinler: {habitsDoneCount}/{habits.length} • Seri: {routineStreak} gün • Test Başarısı: %{selectedStudentStats.avg}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleToggleSimpleKidsMode}
                      style={{
                        padding: '0.45rem 0.78rem',
                        borderRadius: 10,
                        border: `1.5px solid ${isSimpleKidsMode ? '#10b981' : border}`,
                        background: isSimpleKidsMode ? 'rgba(16,185,129,0.14)' : subSurface,
                        color: isSimpleKidsMode ? '#10b981' : textMuted,
                        fontWeight: 800,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ShieldCheck size={14} /> {isSimpleKidsMode ? 'Öğrenci Ekranı: Sade' : 'Öğrenci Ekranı: Klasik'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenReport(selectedStudent)}
                      style={{
                        padding: '0.45rem 0.78rem',
                        borderRadius: 10,
                        border: `1px solid ${border}`,
                        background: subSurface,
                        color: textMain,
                        fontWeight: 800,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <BarChart3 size={14} /> Karne
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/coaching/${selectedStudent.id}`)}
                      style={{
                        padding: '0.45rem 0.78rem',
                        borderRadius: 10,
                        border: `1px solid ${border}`,
                        background: subSurface,
                        color: '#6366f1',
                        fontWeight: 800,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <FolderOpen size={14} /> Tüm Dosya
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditStudent(selectedStudent)}
                      style={{
                        padding: '0.45rem 0.55rem',
                        borderRadius: 10,
                        border: `1px solid ${border}`,
                        background: subSurface,
                        color: textMuted,
                        cursor: 'pointer',
                      }}
                      title="Öğrenci Bilgilerini Düzenle"
                    >
                      <Edit2 size={14} />
                    </button>
                  </div>
                </div>

                {toast && (
                  <div style={{ padding: '0.5rem 0.85rem', borderRadius: 10, background: isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7', color: isDark ? '#6ee7b7' : '#047857', fontWeight: 800, fontSize: '0.8rem' }}>
                    {toast}
                  </div>
                )}

                {/* Pending Reward Alert Right Inside Stage */}
                {pendingRewards.length > 0 && (
                  <div
                    style={{
                      padding: '0.75rem 0.95rem',
                      borderRadius: 12,
                      background: isDark ? 'rgba(245,158,11,0.15)' : '#fffbeb',
                      border: '1.5px solid #f59e0b',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ fontSize: '0.76rem', fontWeight: 900, color: '#d97706' }}>
                      🎁 {selectedStudent.name} Ödül İstedi ({pendingRewards.length})
                    </div>
                    {pendingRewards.map((req) => (
                      <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem', fontWeight: 800, color: textMain }}>
                        <span>{req.emoji} {req.title} ({req.cost} 🌟)</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleResolveReward(req.id, true)}
                            style={{ padding: '0.35rem 0.8rem', borderRadius: 8, border: 'none', background: '#10b981', color: 'white', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}
                          >
                            ✓ Verdim / Onayla
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReward(req.id, false)}
                            style={{ padding: '0.35rem 0.7rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMuted, fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}
                          >
                            İade Et
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3 CLEAN STAGE TABS */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { id: 'today', label: '📋 Bugün, Rutinler & Haftalık Plan' },
                    { id: 'rewards', label: '💌 Anne Notu & Ödül Dükkanı' },
                    { id: 'progress', label: '📈 Sınav & Test Durumu' },
                  ].map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setStageTab(t.id)}
                      style={{
                        padding: '0.5rem 0.95rem',
                        borderRadius: 11,
                        border: stageTab === t.id ? 'none' : `1px solid ${border}`,
                        background: stageTab === t.id ? 'linear-gradient(135deg, #4f46e5, #6366f1)' : subSurface,
                        color: stageTab === t.id ? 'white' : textMain,
                        fontWeight: 800,
                        fontSize: '0.79rem',
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* TAB 1: TODAY ROUTINES + WEEKLY SCHEDULE */}
                {stageTab === 'today' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem', alignItems: 'start' }}>
                    {/* Left: Daily Routines */}
                    <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 14, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain }}>✨ Bugünkü Rutinler ({habitsDoneCount}/{habits.length})</span>
                        <button
                          type="button"
                          onClick={handleLoadStarterHabits}
                          style={{ padding: '0.28rem 0.6rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: '#6366f1', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}
                        >
                          🎒 5. Sınıf Paketi
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 310, overflowY: 'auto' }}>
                        {habits.length === 0 ? (
                          <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center', fontSize: '0.77rem', color: textMuted }}>
                            Henüz rutin eklenmemiş. &quot;🎒 5. Sınıf Paketi&quot; butonuna basarak hazır rutinleri yükleyebilirsiniz.
                          </div>
                        ) : (
                          habits.map((h) => {
                            const done = getHabitDoneOnDate(h, todayKey, todayYMD);
                            return (
                              <div
                                key={h.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 6,
                                  padding: '0.48rem 0.65rem',
                                  borderRadius: 10,
                                  background: surface,
                                  border: `1px solid ${done ? '#10b981' : border}`,
                                }}
                              >
                                <div
                                  onClick={() => handleToggleHabitToday(h.id)}
                                  style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1, minWidth: 0 }}
                                >
                                  <div
                                    style={{
                                      width: 20,
                                      height: 20,
                                      borderRadius: 6,
                                      background: done ? '#10b981' : 'transparent',
                                      border: done ? 'none' : `2px solid ${border}`,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {done && <Check size={12} color="white" strokeWidth={3} />}
                                  </div>
                                  <span>{h.emoji || '🌟'}</span>
                                  <span style={{ fontWeight: 800, fontSize: '0.79rem', color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {h.label}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoutine(h.id)}
                                  style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: 2 }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <form onSubmit={handleAddRoutine} style={{ display: 'flex', gap: 5 }}>
                        <select
                          value={newRoutineCat}
                          onChange={(e) => setNewRoutineCat(e.target.value)}
                          style={{ padding: '0.4rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMain, fontSize: '0.73rem', fontWeight: 800 }}
                        >
                          <option value="yasam">🏠</option>
                          <option value="ders">📚</option>
                        </select>
                        <input
                          type="text"
                          value={newRoutineLabel}
                          onChange={(e) => setNewRoutineLabel(e.target.value)}
                          placeholder="Yeni rutin ekle..."
                          style={{ flex: 1, minWidth: 0, padding: '0.4rem 0.6rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMain, fontSize: '0.77rem' }}
                        />
                        <button
                          type="submit"
                          style={{ padding: '0.4rem 0.7rem', borderRadius: 8, border: 'none', background: '#6366f1', color: 'white', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                        >
                          +
                        </button>
                      </form>
                    </div>

                    {/* Right: Weekly Program + Book Distributor */}
                    <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 14, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <span style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain }}>📅 Haftalık Ders Programı</span>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setShowAddTask(true)}
                            style={{ padding: '0.32rem 0.65rem', borderRadius: 8, border: 'none', background: '#6366f1', color: 'white', fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          >
                            <Plus size={12} /> Görev
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowTemplates(true)}
                            style={{ padding: '0.32rem 0.65rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMain, fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          >
                            <Layers size={12} /> Şablon
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowBookDist(true)}
                            style={{ padding: '0.32rem 0.65rem', borderRadius: 8, border: '1px solid #10b981', background: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5', color: '#059669', fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          >
                            <BookOpen size={12} /> Kitap Yay
                          </button>
                        </div>
                      </div>

                      {/* Day Selector */}
                      <div style={{ display: 'flex', gap: 4 }}>
                        {weeklyProgram.map((d) => {
                          const active = selectedDay === d.day;
                          const doneCnt = (d.items || []).filter((i) => i.done).length;
                          const totCnt = (d.items || []).length;
                          return (
                            <button
                              type="button"
                              key={d.day}
                              onClick={() => setSelectedDay(d.day)}
                              style={{
                                flex: 1,
                                padding: '0.38rem 0.2rem',
                                borderRadius: 9,
                                border: active ? '1.5px solid #6366f1' : `1px solid ${border}`,
                                background: active ? '#6366f1' : surface,
                                color: active ? 'white' : textMain,
                                cursor: 'pointer',
                                textAlign: 'center',
                              }}
                            >
                              <div style={{ fontSize: '0.7rem', fontWeight: 900 }}>{d.day}</div>
                              <div style={{ fontSize: '0.62rem', opacity: 0.8 }}>{doneCnt}/{totCnt}</div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Day Tasks */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 260, overflowY: 'auto' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textMuted }}>
                          {DAY_FULL[activeDayRow.day] || activeDayRow.day} Görevleri
                        </div>
                        {(activeDayRow.items || []).length === 0 ? (
                          <div style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '0.76rem', color: textMuted }}>
                            Bu günde görev yok. Yukarıdan &quot;+ Görev&quot; veya &quot;Kitap Yay&quot; ekleyebilirsiniz.
                          </div>
                        ) : (
                          activeDayRow.items.map((item) => (
                            <div
                              key={item.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 6,
                                padding: '0.48rem 0.65rem',
                                borderRadius: 10,
                                background: surface,
                                border: `1px solid ${item.done ? '#10b981' : border}`,
                              }}
                            >
                              <div
                                onClick={() => handleToggleProgramTask(activeDayRow.day, item.id)}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1, minWidth: 0 }}
                              >
                                <div
                                  style={{
                                    width: 19,
                                    height: 19,
                                    borderRadius: 6,
                                    background: item.done ? '#10b981' : 'transparent',
                                    border: item.done ? 'none' : `2px solid ${border}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  {item.done && <Check size={12} color="white" strokeWidth={3} />}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 800, fontSize: '0.78rem', color: textMain, textDecoration: item.done ? 'line-through' : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {item.subject || item.bookName || 'Görev'}{item.testName ? ` • ${item.testName}` : item.topic ? ` • ${item.topic}` : ''}
                                  </div>
                                  <div style={{ fontSize: '0.67rem', color: textMuted, fontWeight: 700 }}>
                                    {item.hours ? `⏱️ ${item.hours} ` : ''}{item.questionCount ? `• ${item.questionCount} soru` : ''}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteProgramTask(activeDayRow.day, item.id)}
                                style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: 2 }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: ENCOURAGEMENT + REWARDS SHOP */}
                {stageTab === 'rewards' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
                    <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 14, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Heart size={16} color="#ec4899" /> Öğrenci Ekranına Destek Notu
                        </span>
                        {selectedProfile?.dailyEncouragement?.seenAt && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#ec4899' }}>❤️ Gördü</span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {QUICK_ENCOURAGEMENTS.map((txt, idx) => (
                          <button
                            type="button"
                            key={idx}
                            onClick={() => setEncNoteDraft(txt)}
                            style={{ padding: '3px 8px', borderRadius: 99, border: `1px solid ${border}`, background: surface, color: textMain, fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                          >
                            Hazır Not {idx + 1}
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={3}
                        value={encNoteDraft}
                        onChange={(e) => setEncNoteDraft(e.target.value)}
                        placeholder="Bugün kızınızın ekranının en üstünde göreceği mesaj..."
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          padding: '0.55rem 0.7rem',
                          borderRadius: 10,
                          border: `1.5px solid ${border}`,
                          background: surface,
                          color: textMain,
                          fontSize: '0.8rem',
                          fontFamily: 'inherit',
                          resize: 'vertical',
                        }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button type="button" onClick={() => handleGiveBonusStars(10)} style={{ padding: '0.4rem 0.7rem', borderRadius: 9, border: `1px solid ${border}`, background: surface, color: '#f59e0b', fontWeight: 900, fontSize: '0.74rem', cursor: 'pointer' }}>
                            +10 🌟 Bonus Ver
                          </button>
                          <button type="button" onClick={() => handleGiveBonusStars(25)} style={{ padding: '0.4rem 0.7rem', borderRadius: 9, border: `1px solid ${border}`, background: surface, color: '#f59e0b', fontWeight: 900, fontSize: '0.74rem', cursor: 'pointer' }}>
                            +25 🌟 Bonus Ver
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handlePublishEncouragement}
                          style={{ padding: '0.45rem 0.9rem', borderRadius: 9, border: 'none', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: 'white', fontWeight: 900, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <Send size={13} /> Notu Yayınla
                        </button>
                      </div>
                    </div>

                    <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 14, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                      <span style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Gift size={16} color="#f59e0b" /> Ödül Dükkanı Kataloğu
                      </span>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 210, overflowY: 'auto' }}>
                        {rewardsCatalog.map((rew) => (
                          <div key={rew.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.45rem 0.65rem', borderRadius: 9, background: surface, border: `1px solid ${border}`, fontSize: '0.78rem', fontWeight: 800, color: textMain }}>
                            <span>{rew.emoji} {rew.title}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ color: '#f59e0b' }}>{rew.cost} 🌟</span>
                              <button type="button" onClick={() => handleDeleteRewardItem(rew.id)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleAddRewardItem} style={{ display: 'flex', gap: 5 }}>
                        <input
                          type="text"
                          value={newRewardTitle}
                          onChange={(e) => setNewRewardTitle(e.target.value)}
                          placeholder="Yeni ödül..."
                          style={{ flex: 1, minWidth: 0, padding: '0.42rem 0.6rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMain, fontSize: '0.77rem' }}
                        />
                        <input
                          type="number"
                          min="10"
                          step="10"
                          value={newRewardCost}
                          onChange={(e) => setNewRewardCost(e.target.value)}
                          style={{ width: 65, padding: '0.42rem', borderRadius: 8, border: `1px solid ${border}`, background: surface, color: textMain, fontSize: '0.77rem', fontWeight: 800 }}
                        />
                        <button type="submit" style={{ padding: '0.42rem 0.75rem', borderRadius: 8, border: 'none', background: '#f59e0b', color: 'white', fontWeight: 900, fontSize: '0.75rem', cursor: 'pointer' }}>
                          + Ekle
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* TAB 3: PERFORMANCE SUMMARY */}
                {stageTab === 'progress' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.65rem' }}>
                      <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 12, padding: '0.75rem' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>ÇÖZÜLEN TEST</div>
                        <div style={{ fontWeight: 900, fontSize: '1.25rem', color: textMain }}>{selectedStudentStats.subs.length}</div>
                      </div>
                      <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 12, padding: '0.75rem' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>BAŞARI ORANI</div>
                        <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#10b981' }}>%{selectedStudentStats.avg}</div>
                      </div>
                      <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 12, padding: '0.75rem' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>TOPLAM SORU</div>
                        <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#6366f1' }}>{selectedStudentStats.totalQ}</div>
                      </div>
                      <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 12, padding: '0.75rem' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>RUTİN SERİSİ</div>
                        <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#f59e0b' }}>{routineStreak} Gün</div>
                      </div>
                    </div>

                    <div style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 12, padding: '0.85rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 900, color: textMain, marginBottom: 8 }}>Son Çözülen Testler</div>
                      {selectedStudentStats.subs.length === 0 ? (
                        <div style={{ fontSize: '0.78rem', color: textMuted }}>Henüz test çözümü yok.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {selectedStudentStats.subs.slice(0, 6).map((s) => {
                            const c = Number(s.correctCount ?? s.correct ?? 0);
                            const w = Number(s.wrongCount ?? s.wrong ?? 0);
                            const b = Number(s.emptyCount ?? s.blankCount ?? 0);
                            const tot = Number(s.totalQuestions || (c + w + b) || 1);
                            const pct = Math.round((c / tot) * 100);
                            return (
                              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.48rem 0.7rem', borderRadius: 9, background: surface, border: `1px solid ${border}`, fontSize: '0.79rem', fontWeight: 800, color: textMain }}>
                                <span>{s.testTitle || s.bookTitle || s.subject || 'Test'}</span>
                                <span style={{ color: pct >= 70 ? '#10b981' : '#f59e0b' }}>{c}D / {w}Y (%{pct})</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Inline Modals */}
      {showAddTask && selectedStudent && (
        <AddTaskModal
          dayKey={selectedDay}
          onAdd={handleAddProgramTask}
          onClose={() => setShowAddTask(false)}
          topicPool={selectedProfile?.topicPool || []}
          isDark={isDark}
        />
      )}

      {selectedStudent && (
        <>
          <ProgramTemplatesModal
            isOpen={showTemplates}
            onClose={() => setShowTemplates(false)}
            currentWeeklyProgram={weeklyProgram}
            studentId={selectedStudent.id}
            studentName={selectedStudent.name}
            onApplyProgram={(nextWeekly) => persistProfilePatch({ weeklyProgram: nextWeekly })}
            isDark={isDark}
          />
          <BookDistributorWizardModal
            isOpen={showBookDist}
            onClose={() => setShowBookDist(false)}
            studentId={selectedStudent.id}
            studentName={selectedStudent.name}
            currentWeeklyProgram={weeklyProgram}
            weekOffset={0}
            onApplyProgram={(nextWeekly) => persistProfilePatch({ weeklyProgram: nextWeekly })}
            isDark={isDark}
          />
        </>
      )}
    </div>
  );
}

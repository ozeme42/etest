import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check, Gift, Play, Pause, RotateCcw,
  Star, Flame, Heart, X, Plus, Clock, BookOpen,
  Headphones, Trophy, LayoutGrid, PlayCircle
} from 'lucide-react';
import { getTurkeyToday } from '../../utils/dateHelpers';
import {
  getTodayDayShortKey,
  createStarterHabitList,
  DEFAULT_REWARDS_CATALOG,
  getHabitDoneOnDate,
  calcKidsStarBalance,
  computeDailyRoutineStreak
} from '../../utils/kidsHabitDefaults';

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function StudentFocusedHome({
  studentId,
  selectedStudent,
  gradeLabel = '',
  todayStr = '',
  greetingText = 'Merhaba',
  coachingProfile,
  onSaveCoachingProfile,
  gamificationXp = 0,
  studentStreak = 0,
  daysOfWeek = [],
  activeDayKey,
  todayDayKey,
  onSelectDay,
  dayProgramTasks = [],
  pendingHomeworks = [],
  assignedBooks = [],
  onToggleTask,
  onTaskClick,
  onHwClick,
  onOpenAddTask,
  onOpenBooksTab,
  onOpenAnalyticsTab,
  onSwitchToClassic,
  isDark = false,
  isMobile = false,
}) {
  const navigate = useNavigate();
  const todayYMD = useMemo(() => getTurkeyToday(), []);
  const shortDayKey = useMemo(() => getTodayDayShortKey(), []);

  // Optimistic states synced with coachingProfile
  const [habits, setHabits] = useState(() => (
    Array.isArray(coachingProfile?.habits) && coachingProfile.habits.length > 0
      ? coachingProfile.habits
      : createStarterHabitList()
  ));
  const [kidsGamification, setKidsGamification] = useState(() => coachingProfile?.kidsGamification || {
    bonusXp: 0,
    spentXp: 0,
    focusSprintsCompleted: 0,
  });
  const [rewardRequests, setRewardRequests] = useState(() => (
    Array.isArray(coachingProfile?.rewardRequests) ? coachingProfile.rewardRequests : []
  ));
  const [dailyEncouragement, setDailyEncouragement] = useState(() => coachingProfile?.dailyEncouragement || null);

  useEffect(() => {
    if (Array.isArray(coachingProfile?.habits) && coachingProfile.habits.length > 0) {
      setHabits(coachingProfile.habits);
    }
    if (coachingProfile?.kidsGamification) {
      setKidsGamification(coachingProfile.kidsGamification);
    }
    if (Array.isArray(coachingProfile?.rewardRequests)) {
      setRewardRequests(coachingProfile.rewardRequests);
    }
    if (coachingProfile?.dailyEncouragement !== undefined) {
      setDailyEncouragement(coachingProfile.dailyEncouragement);
    }
  }, [coachingProfile]);

  const rewardsCatalog = useMemo(() => {
    const custom = coachingProfile?.rewardsCatalog;
    return Array.isArray(custom) && custom.length > 0 ? custom : DEFAULT_REWARDS_CATALOG;
  }, [coachingProfile?.rewardsCatalog]);

  const [filterKind, setFilterKind] = useState('all'); // 'all' | 'routines' | 'study'
  const [showShopModal, setShowShopModal] = useState(false);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newHabitText, setNewHabitText] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Micro-focus timer state
  const [focusMinutes, setFocusMinutes] = useState(10);
  const [focusSeconds, setFocusSeconds] = useState(10 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((c) => (c === msg ? '' : c)), 2500);
  };

  const persistUpdate = async (patch) => {
    if (!onSaveCoachingProfile || !studentId) return;
    await onSaveCoachingProfile({
      ...(coachingProfile || {}),
      studentId,
      ...patch,
    });
  };

  useEffect(() => {
    if (!focusRunning) return undefined;
    const id = setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          setKidsGamification((curr) => {
            const nextKg = {
              ...(curr || {}),
              bonusXp: Number(curr?.bonusXp || 0) + 15,
              spentXp: Number(curr?.spentXp || 0),
              focusSprintsCompleted: Number(curr?.focusSprintsCompleted || 0) + 1,
            };
            persistUpdate({ kidsGamification: nextKg });
            return nextKg;
          });
          showToast('🎉 Süper! Odak süreni tamamladın (+15 🌟)');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRunning]);

  const starBalance = useMemo(() => (
    calcKidsStarBalance({
      gamificationXp,
      profile: { ...(coachingProfile || {}), kidsGamification },
    })
  ), [gamificationXp, coachingProfile, kidsGamification]);

  const routineStreak = useMemo(() => (
    Math.max(studentStreak || 0, computeDailyRoutineStreak(habits))
  ), [studentStreak, habits]);

  const isTodaySelected = activeDayKey === todayDayKey;

  const handleToggleHabit = async (habitId) => {
    let deltaXp = 0;
    let label = '';
    let becameDone = false;

    const nextHabits = habits.map((h) => {
      if (h.id !== habitId) return h;
      const doneNow = getHabitDoneOnDate(h, shortDayKey, todayYMD);
      becameDone = !doneNow;
      const xpVal = Number(h.xp || 10);
      deltaXp = becameDone ? xpVal : -xpVal;
      label = h.label;
      return {
        ...h,
        days: { ...(h.days || {}), [shortDayKey]: becameDone },
        history: { ...(h.history || {}), [todayYMD]: becameDone },
      };
    });

    const nextKg = {
      ...(kidsGamification || {}),
      bonusXp: Math.max(0, Number(kidsGamification?.bonusXp || 0) + deltaXp),
      spentXp: Number(kidsGamification?.spentXp || 0),
    };
    setHabits(nextHabits);
    setKidsGamification(nextKg);
    if (becameDone) showToast(`✨ ${label} (+${Math.abs(deltaXp)} 🌟)`);
    await persistUpdate({ habits: nextHabits, kidsGamification: nextKg });
  };

  const handleAddOwnRoutine = async (e) => {
    e.preventDefault();
    const clean = newHabitText.trim();
    if (!clean) return;
    const item = {
      id: `kid_${Date.now()}`,
      label: clean,
      emoji: '🌟',
      category: 'yasam',
      xp: 10,
      days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false },
      history: {},
    };
    const nextHabits = [...habits, item];
    setHabits(nextHabits);
    setNewHabitText('');
    setShowAddHabit(false);
    await persistUpdate({ habits: nextHabits });
  };

  const handleAckEncouragement = async () => {
    if (!dailyEncouragement) return;
    const updated = { ...dailyEncouragement, seenAt: new Date().toISOString() };
    setDailyEncouragement(updated);
    showToast('❤️ Anne / koç mesajına kalp gönderildi!');
    await persistUpdate({ dailyEncouragement: updated });
  };

  const handleRequestReward = async (rew) => {
    const cost = Number(rew.cost || 0);
    if (starBalance.available < cost) return;
    const newReq = {
      id: `req_${Date.now()}`,
      rewardId: rew.id,
      title: rew.title,
      emoji: rew.emoji || '🎁',
      cost,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    const nextReqs = [newReq, ...rewardRequests];
    const nextKg = {
      ...(kidsGamification || {}),
      bonusXp: Number(kidsGamification?.bonusXp || 0),
      spentXp: Number(kidsGamification?.spentXp || 0) + cost,
    };
    setRewardRequests(nextReqs);
    setKidsGamification(nextKg);
    showToast(`🎁 "${rew.title}" talebin iletildi!`);
    await persistUpdate({ rewardRequests: nextReqs, kidsGamification: nextKg });
  };

  // Deduplicate pendingHomeworks vs dayProgramTasks
  const extraHomeworks = useMemo(() => {
    const progHwIds = new Set((dayProgramTasks || []).map((t) => String(t.hwId || t.id || '')));
    return (pendingHomeworks || []).filter((hw) => !progHwIds.has(String(hw.id || '')));
  }, [dayProgramTasks, pendingHomeworks]);

  const routinesDone = habits.filter((h) => getHabitDoneOnDate(h, shortDayKey, todayYMD)).length;
  const programDone = (dayProgramTasks || []).filter((t) => t.done).length;
  const totalCombined = (isTodaySelected ? habits.length : 0) + (dayProgramTasks || []).length + (isTodaySelected ? extraHomeworks.length : 0);
  const doneCombined = (isTodaySelected ? routinesDone : 0) + programDone;
  const combinedPct = totalCombined > 0 ? Math.round((doneCombined / totalCombined) * 100) : 0;

  // Next reachable reward target
  const nextReward = useMemo(() => {
    const sorted = [...rewardsCatalog].sort((a, b) => Number(a.cost || 0) - Number(b.cost || 0));
    return sorted.find((r) => Number(r.cost || 0) > starBalance.available) || sorted[0] || null;
  }, [rewardsCatalog, starBalance.available]);

  // Colors
  const bgPage = isDark ? '#0b0f19' : '#f4f6fb';
  const surface = isDark ? '#141927' : '#ffffff';
  const subSurface = isDark ? '#1c2336' : '#f8fafc';
  const border = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ minHeight: '100vh', background: bgPage, padding: isMobile ? '0.85rem 0.65rem 3.5rem' : '1.4rem clamp(1rem, 2.5vw, 2.5rem) 4rem', fontFamily: "'Outfit', system-ui, sans-serif", boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* ── CALM TOP BAR ── */}
        <div
          style={{
            background: surface,
            border: `1.5px solid ${border}`,
            borderRadius: 20,
            padding: isMobile ? '0.9rem' : '1rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            boxShadow: isDark ? '0 10px 28px rgba(0,0,0,0.35)' : '0 6px 20px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 15,
                background: 'linear-gradient(135deg, #6366f1, #ec4899)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.35rem',
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              🌟
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: isMobile ? '1.12rem' : '1.38rem', fontWeight: 900, color: textMain }}>
                  {greetingText}, {selectedStudent?.name?.split(' ')[0] || 'Öğrenci'} 👋
                </h1>
                {gradeLabel && (
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, padding: '2px 9px', borderRadius: 99, background: isDark ? 'rgba(99,102,241,0.2)' : '#eef2ff', color: isDark ? '#a5b4fc' : '#4f46e5' }}>
                    {gradeLabel}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.76rem', color: textMuted, fontWeight: 700, textTransform: 'capitalize', marginTop: 1 }}>
                📅 {todayStr}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: 12,
                background: isDark ? 'rgba(249,115,22,0.16)' : '#fff7ed',
                border: '1px solid rgba(249,115,22,0.35)',
                color: '#ea580c',
                fontWeight: 900,
                fontSize: '0.8rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Flame size={15} /> {routineStreak} Gün Seri
            </span>

            <button
              type="button"
              onClick={() => setShowShopModal(true)}
              style={{
                padding: '0.48rem 0.95rem',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                color: 'white',
                fontWeight: 900,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 4px 14px rgba(245,158,11,0.28)',
              }}
            >
              <Gift size={15} /> Kumbaram: 🌟 {starBalance.available}
            </button>

            <button
              type="button"
              onClick={onSwitchToClassic}
              style={{
                padding: '0.45rem 0.78rem',
                borderRadius: 11,
                border: `1px dashed ${border}`,
                background: 'transparent',
                color: textMuted,
                fontWeight: 800,
                fontSize: '0.74rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="Detaylı grafiklerin ve eski 4 sekmenin olduğu görünüme geç"
            >
              <LayoutGrid size={13} /> Klasik Ekran
            </button>
          </div>
        </div>

        {/* 💌 ANNE / KOÇ DESTEK NOTU */}
        {dailyEncouragement?.text && (
          <div
            style={{
              background: isDark ? 'linear-gradient(135deg, rgba(236,72,153,0.18), rgba(99,102,241,0.18))' : 'linear-gradient(135deg, #fdf2f8, #eef2ff)',
              border: `1.5px solid ${isDark ? 'rgba(244,114,182,0.35)' : '#fbcfe8'}`,
              borderRadius: 16,
              padding: '0.75rem 1.05rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: textMain }}>
              💌 <span style={{ color: isDark ? '#f9a8d4' : '#be185d' }}>Koçun / Annen:</span> {dailyEncouragement.text}
            </div>
            <button
              type="button"
              onClick={handleAckEncouragement}
              style={{
                padding: '0.35rem 0.8rem',
                borderRadius: 99,
                border: '1px solid #ec4899',
                background: dailyEncouragement.seenAt ? '#ec4899' : surface,
                color: dailyEncouragement.seenAt ? 'white' : '#ec4899',
                fontWeight: 900,
                fontSize: '0.74rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Heart size={12} fill={dailyEncouragement.seenAt ? 'white' : 'none'} />
              {dailyEncouragement.seenAt ? 'Gördüm' : 'Beğen'}
            </button>
          </div>
        )}

        {toastMsg && (
          <div style={{ padding: '0.5rem 0.9rem', borderRadius: 12, background: isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7', border: '1px solid #10b981', color: isDark ? '#6ee7b7' : '#047857', fontWeight: 900, fontSize: '0.82rem' }}>
            {toastMsg}
          </div>
        )}

        {/* ── 2-COLUMN STRUCTURAL CORE ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1.45fr 0.95fr',
            gap: '1.1rem',
            alignItems: 'start',
          }}
        >
          {/* LEFT CARD: UNIFIED TODAY TASKS + ROUTINES */}
          <div
            style={{
              background: surface,
              border: `1.5px solid ${border}`,
              borderRadius: 22,
              padding: isMobile ? '1rem' : '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.95rem',
              boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.35)' : '0 8px 26px rgba(15,23,42,0.04)',
            }}
          >
            {/* Header + Overall Progress */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 900, color: textMain }}>
                  ✅ Bugünkü Yapacaklarım
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
                  <div style={{ width: 150, height: 8, borderRadius: 99, background: isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ width: `${combinedPct}%`, height: '100%', background: combinedPct === 100 ? '#10b981' : 'linear-gradient(90deg, #6366f1, #ec4899)', borderRadius: 99, transition: 'width 0.3s ease' }} />
                  </div>
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: combinedPct === 100 ? '#10b981' : '#6366f1' }}>
                    {doneCombined}/{totalCombined} (%{combinedPct})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenAddTask}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: 11,
                  border: 'none',
                  background: '#6366f1',
                  color: 'white',
                  fontWeight: 900,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Plus size={14} /> Görev Ekle
              </button>
            </div>

            {/* Day Switcher + Filter Pills */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {(daysOfWeek || []).map((d) => {
                  const active = activeDayKey === d.key;
                  const isToday = d.key === todayDayKey;
                  return (
                    <button
                      type="button"
                      key={d.key}
                      onClick={() => onSelectDay && onSelectDay(d.key)}
                      style={{
                        padding: '0.35rem 0.55rem',
                        borderRadius: 9,
                        border: active ? '1.5px solid #6366f1' : `1px solid ${isToday ? '#0ea5e9' : border}`,
                        background: active ? '#6366f1' : subSurface,
                        color: active ? 'white' : textMain,
                        fontWeight: 900,
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      {d.short || d.key}{isToday && !active ? '•' : ''}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 4 }}>
                {[
                  { id: 'all', label: 'Tümü' },
                  { id: 'routines', label: '🏠 Rutinler' },
                  { id: 'study', label: '📚 Dersler' },
                ].map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => setFilterKind(f.id)}
                    style={{
                      padding: '0.32rem 0.65rem',
                      borderRadius: 99,
                      border: filterKind === f.id ? 'none' : `1px solid ${border}`,
                      background: filterKind === f.id ? '#0ea5e9' : 'transparent',
                      color: filterKind === f.id ? 'white' : textMuted,
                      fontWeight: 800,
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* UNIFIED LIST */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {/* 1. Routines Section (Shown when Today is selected & filter allows) */}
              {isTodaySelected && filterKind !== 'study' && habits.map((h) => {
                const isDone = getHabitDoneOnDate(h, shortDayKey, todayYMD);
                const xpVal = Number(h.xp || 10);
                return (
                  <button
                    type="button"
                    key={h.id}
                    onClick={() => handleToggleHabit(h.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '0.72rem 0.9rem',
                      borderRadius: 14,
                      border: isDone ? '1.5px solid #10b981' : `1.5px solid ${border}`,
                      background: isDone ? (isDark ? 'rgba(16,185,129,0.14)' : '#ecfdf5') : subSurface,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 8,
                          background: isDone ? '#10b981' : surface,
                          border: isDone ? 'none' : `2px solid ${isDark ? '#475569' : '#cbd5e1'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isDone && <Check size={15} color="white" strokeWidth={3} />}
                      </div>
                      <span style={{ fontSize: '1.15rem' }}>{h.emoji || '🌟'}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: '0.88rem', color: isDone ? textMuted : textMain, textDecoration: isDone ? 'line-through' : 'none' }}>
                          {h.label}
                        </div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>
                          {h.category === 'ders' ? '📚 Günlük Alışkanlık' : '🏠 Ev & Yaşam Rutini'}
                        </div>
                      </div>
                    </div>

                    <span style={{ fontSize: '0.73rem', fontWeight: 900, padding: '3px 9px', borderRadius: 99, background: isDone ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.18)', color: isDone ? '#059669' : '#d97706', flexShrink: 0 }}>
                      {isDone ? '✓ Yapıldı' : `+${xpVal} 🌟`}
                    </span>
                  </button>
                );
              })}

              {/* Quick add own routine */}
              {isTodaySelected && filterKind !== 'study' && (
                !showAddHabit ? (
                  <button
                    type="button"
                    onClick={() => setShowAddHabit(true)}
                    style={{
                      padding: '0.52rem',
                      borderRadius: 12,
                      border: `1.5px dashed ${border}`,
                      background: 'transparent',
                      color: textMuted,
                      fontWeight: 800,
                      fontSize: '0.77rem',
                      cursor: 'pointer',
                    }}
                  >
                    + Kendi Rutinini Ekle
                  </button>
                ) : (
                  <form onSubmit={handleAddOwnRoutine} style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={newHabitText}
                      onChange={(e) => setNewHabitText(e.target.value)}
                      placeholder="Örn: Masamı sildim, su içtim..."
                      autoFocus
                      style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: 10, border: '1.5px solid #6366f1', background: subSurface, color: textMain, fontSize: '0.82rem' }}
                    />
                    <button type="submit" style={{ padding: '0.5rem 0.9rem', borderRadius: 10, border: 'none', background: '#6366f1', color: 'white', fontWeight: 800, cursor: 'pointer' }}>
                      Ekle
                    </button>
                    <button type="button" onClick={() => setShowAddHabit(false)} style={{ padding: '0.5rem', borderRadius: 10, border: `1px solid ${border}`, background: surface, color: textMuted, cursor: 'pointer' }}>
                      <X size={14} />
                    </button>
                  </form>
                )
              )}

              {/* 2. Scheduled Study Tasks */}
              {filterKind !== 'routines' && (dayProgramTasks || []).map((task) => {
                const isDone = Boolean(task.done);
                const isTestTask = Boolean(task.bookTestId || task.testId || task.hwId || task.taskType === 'kitap' || task.taskType === 'deneme');
                return (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '0.72rem 0.9rem',
                      borderRadius: 14,
                      border: isDone ? '1.5px solid #10b981' : `1.5px solid ${isDark ? 'rgba(99,102,241,0.35)' : '#c7d2fe'}`,
                      background: isDone ? (isDark ? 'rgba(16,185,129,0.12)' : '#ecfdf5') : (isDark ? 'rgba(99,102,241,0.08)' : '#f5f3ff'),
                    }}
                  >
                    <div
                      onClick={() => !isTestTask && onToggleTask && onToggleTask(task)}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1, cursor: isTestTask ? 'default' : 'pointer' }}
                    >
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 8,
                          background: isDone ? '#10b981' : surface,
                          border: isDone ? 'none' : '2px solid #818cf8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isDone && <Check size={15} color="white" strokeWidth={3} />}
                      </div>
                      <span style={{ fontSize: '1.15rem' }}>📚</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: '0.88rem', color: isDone ? textMuted : textMain, textDecoration: isDone ? 'line-through' : 'none' }}>
                          {task.subject || task.title || 'Ders Çalışması'}
                          {task.testName ? ` • ${task.testName}` : task.topic ? ` • ${task.topic}` : ''}
                        </div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: textMuted }}>
                          {task.bookName ? `📖 ${task.bookName} ` : ''}
                          {task.hours ? `• ⏱️ ${task.hours} ` : ''}
                          {task.questionCount ? `• ${task.questionCount} soru` : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => (isTestTask ? onTaskClick?.(task) : onToggleTask?.(task))}
                      style={{
                        padding: '0.42rem 0.85rem',
                        borderRadius: 10,
                        border: 'none',
                        background: isDone ? '#10b981' : '#4f46e5',
                        color: 'white',
                        fontWeight: 900,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      {isTestTask ? (isDone ? 'İncele' : <><PlayCircle size={13} /> Çöz</>) : (isDone ? '✓ Bitti' : 'Bitirdim')}
                    </button>
                  </div>
                );
              })}

              {/* 3. Pending Teacher Homeworks (if Today selected) */}
              {isTodaySelected && filterKind !== 'routines' && extraHomeworks.map((hw) => (
                <div
                  key={hw.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '0.72rem 0.9rem',
                    borderRadius: 14,
                    border: '1.5px solid rgba(245,158,11,0.45)',
                    background: isDark ? 'rgba(245,158,11,0.1)' : '#fffbeb',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    <span style={{ fontSize: '1.15rem' }}>📝</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain }}>
                        {hw.title || hw.bookTitle || 'Öğretmen Ödevi'}
                      </div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#d97706' }}>
                        {hw.subject || 'Ödev'} {hw.dueDate ? `• Son: ${new Date(hw.dueDate).toLocaleDateString('tr-TR')}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onHwClick && onHwClick(hw)}
                    style={{
                      padding: '0.42rem 0.85rem',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                      color: 'white',
                      fontWeight: 900,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Başla ▶
                  </button>
                </div>
              ))}

              {totalCombined === 0 && (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: textMuted, fontWeight: 700, fontSize: '0.85rem' }}>
                  Bu gün için planlı ders görevi yok. Yukarıdan rutinlerini tikleyebilir veya kitap çözebilirsin! 🌟
                </div>
              )}
            </div>
          </div>

          {/* RIGHT CARD: FOCUS TIMER + REWARD PROGRESS + BOOKS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* 1. Micro Focus Timer */}
            <div
              style={{
                background: surface,
                border: `1.5px solid ${focusRunning ? '#10b981' : border}`,
                borderRadius: 22,
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.8rem',
                boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.35)' : '0 8px 24px rgba(15,23,42,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, fontSize: '0.95rem', color: textMain, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={17} color="#0ea5e9" /> Mini Odak Sayacı
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#f59e0b' }}>Bitirince +15 🌟</span>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {[10, 15, 20].map((mins) => (
                  <button
                    type="button"
                    key={mins}
                    onClick={() => {
                      setFocusRunning(false);
                      setFocusMinutes(mins);
                      setFocusSeconds(mins * 60);
                    }}
                    style={{
                      flex: 1,
                      padding: '0.38rem',
                      borderRadius: 10,
                      border: focusMinutes === mins ? '1.5px solid #0ea5e9' : `1px solid ${border}`,
                      background: focusMinutes === mins ? (isDark ? 'rgba(14,165,233,0.2)' : '#e0f2fe') : subSurface,
                      color: focusMinutes === mins ? '#0284c7' : textMuted,
                      fontWeight: 900,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    {mins} Dakika
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', borderRadius: 15, background: subSurface, border: `1px solid ${border}` }}>
                <div style={{ fontSize: '1.85rem', fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: focusRunning ? '#10b981' : textMain }}>
                  {formatTimer(focusSeconds)}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (focusSeconds === 0) setFocusSeconds(focusMinutes * 60);
                      setFocusRunning((r) => !r);
                    }}
                    style={{
                      padding: '0.52rem 1rem',
                      borderRadius: 11,
                      border: 'none',
                      background: focusRunning ? '#f59e0b' : 'linear-gradient(135deg, #10b981, #059669)',
                      color: 'white',
                      fontWeight: 900,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {focusRunning ? <><Pause size={15} /> Duraklat</> : <><Play size={15} /> Başla</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusRunning(false);
                      setFocusSeconds(focusMinutes * 60);
                    }}
                    style={{ padding: '0.52rem', borderRadius: 11, border: `1px solid ${border}`, background: surface, color: textMuted, cursor: 'pointer' }}
                    title="Sıfırla"
                  >
                    <RotateCcw size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Next Target Reward */}
            {nextReward && (
              <div
                style={{
                  background: surface,
                  border: `1.5px solid ${border}`,
                  borderRadius: 22,
                  padding: '1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem',
                  boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.35)' : '0 8px 24px rgba(15,23,42,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: '0.95rem', color: textMain }}>🎁 Sıradaki Ödül Hedefin</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 900, color: '#f59e0b' }}>{starBalance.available} / {nextReward.cost} 🌟</span>
                </div>

                <div style={{ padding: '0.75rem', borderRadius: 14, background: subSurface, border: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '1.7rem' }}>{nextReward.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900, fontSize: '0.85rem', color: textMain }}>{nextReward.title}</div>
                    <div style={{ height: 7, borderRadius: 99, background: isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0', overflow: 'hidden', marginTop: 6 }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.round((starBalance.available / Math.max(1, Number(nextReward.cost || 1))) * 100))}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #f59e0b, #ec4899)',
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowShopModal(true)}
                  style={{
                    padding: '0.6rem',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                    color: 'white',
                    fontWeight: 900,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  🎁 Ödül Dükkanını Aç
                </button>
              </div>
            )}

            {/* 3. Quick Library & Shortcuts */}
            <div
              style={{
                background: surface,
                border: `1.5px solid ${border}`,
                borderRadius: 22,
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, fontSize: '0.92rem', color: textMain }}>📚 Kitaplarım ({assignedBooks.length})</span>
                <button
                  type="button"
                  onClick={onOpenBooksTab}
                  style={{ background: 'none', border: 'none', color: '#6366f1', fontWeight: 900, fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  Tümünü Aç →
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button
                  type="button"
                  onClick={onOpenBooksTab}
                  style={{ padding: '0.6rem', borderRadius: 11, border: `1px solid ${border}`, background: subSurface, color: textMain, fontWeight: 800, fontSize: '0.77rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <BookOpen size={14} color="#0ea5e9" /> Kütüphane
                </button>
                <button
                  type="button"
                  onClick={onOpenAnalyticsTab}
                  style={{ padding: '0.6rem', borderRadius: 11, border: `1px solid ${border}`, background: subSurface, color: textMain, fontWeight: 800, fontSize: '0.77rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <Trophy size={14} color="#a855f7" /> Başarılarım
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/study-room')}
                style={{ padding: '0.58rem', borderRadius: 11, border: `1px solid ${border}`, background: subSurface, color: '#6366f1', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Headphones size={15} /> Canlı Odak Odasına Git
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 🎁 ÖDÜL DÜKKANI MODALI */}
      {showShopModal && (
        <div
          onClick={() => setShowShopModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 540,
              maxHeight: '88vh',
              overflowY: 'auto',
              borderRadius: 22,
              background: isDark ? '#141927' : '#ffffff',
              border: `1.5px solid ${border}`,
              padding: '1.3rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.9rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 900, fontSize: '1.1rem', color: textMain }}>🎁 Ödül Dükkanı</div>
              <button type="button" onClick={() => setShowShopModal(false)} style={{ background: subSurface, border: `1px solid ${border}`, borderRadius: 9, padding: 6, color: textMain, cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '0.9rem 1.1rem', borderRadius: 16, background: 'linear-gradient(135deg, #4f46e5, #ec4899)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, opacity: 0.9 }}>YILDIZ KUMBARAN</div>
                <div style={{ fontWeight: 900, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Star size={20} fill="#fde047" color="#fde047" /> {starBalance.available} Puan
                </div>
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textAlign: 'right', opacity: 0.9 }}>
                <div>Toplam: {starBalance.totalEarned} 🌟</div>
                <div>Harcanan: {starBalance.spentXp} 🌟</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rewardsCatalog.map((rew) => {
                const cost = Number(rew.cost || 0);
                const canAfford = starBalance.available >= cost;
                return (
                  <div key={rew.id} style={{ padding: '0.75rem 0.9rem', borderRadius: 14, background: subSurface, border: `1.5px solid ${canAfford ? '#10b981' : border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '1.6rem' }}>{rew.emoji || '🎁'}</span>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '0.86rem', color: textMain }}>{rew.title}</div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f59e0b' }}>{cost} 🌟</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleRequestReward(rew)}
                      style={{
                        padding: '0.45rem 0.85rem',
                        borderRadius: 10,
                        border: 'none',
                        background: canAfford ? '#10b981' : (isDark ? '#334155' : '#e2e8f0'),
                        color: canAfford ? 'white' : textMuted,
                        fontWeight: 900,
                        fontSize: '0.75rem',
                        cursor: canAfford ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {canAfford ? '🎁 İste' : `${cost - starBalance.available} 🌟 kaldı`}
                    </button>
                  </div>
                );
              })}
            </div>

            {rewardRequests.length > 0 && (
              <div style={{ borderTop: `1px dashed ${border}`, paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 900, color: textMuted }}>ÖDÜL TALEPLERİM</div>
                {rewardRequests.slice(0, 5).map((req) => (
                  <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800, color: textMain, padding: '0.4rem 0.6rem', borderRadius: 9, background: subSurface }}>
                    <span>{req.emoji} {req.title}</span>
                    <span style={{ color: req.status === 'approved' ? '#10b981' : req.status === 'rejected' ? '#ef4444' : '#f59e0b' }}>
                      {req.status === 'approved' ? '✅ Verildi' : req.status === 'rejected' ? '↩️ İade' : '⏳ Bekliyor'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

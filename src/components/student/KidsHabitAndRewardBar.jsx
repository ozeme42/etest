import React, { useState, useMemo, useEffect } from 'react';
import {
  Check, Sparkles, Gift, Play, Pause, RotateCcw,
  Star, Flame, Heart, X, Plus, Clock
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

const MICRO_FOCUS_DURATION = 10 * 60; // 10 dakika

const FOCUS_PRESETS = [
  { id: 'ders', label: '📝 10 Dk Test / Ödev', emoji: '📝' },
  { id: 'kitap', label: '📖 10 Dk Kitap Okuma', emoji: '📖' },
  { id: 'tekrar', label: '🧠 10 Dk Konu Tekrarı', emoji: '🧠' },
  { id: 'duzen', label: '🛏️ 10 Dk Masa & Çanta', emoji: '🛏️' },
];

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function KidsHabitAndRewardBar({
  studentId,
  coachingProfile,
  gamificationXp = 0,
  onSaveCoachingProfile,
  isDark = false,
  isMobile = false,
}) {
  const todayYMD = useMemo(() => getTurkeyToday(), []);
  const todayDayKey = useMemo(() => getTodayDayShortKey(), []);

  // Local optimistic state synced with coachingProfile so rapid clicks feel instant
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

  const [toastMsg, setToastMsg] = useState('');
  const [showShopModal, setShowShopModal] = useState(false);
  const [showAddHabitInput, setShowAddHabitInput] = useState(false);
  const [newHabitText, setNewHabitText] = useState('');
  const [newHabitCat, setNewHabitCat] = useState('yasam');

  // 10-minute Micro-Focus Sprint state
  const [showFocusBox, setShowFocusBox] = useState(false);
  const [focusTopic, setFocusTopic] = useState(FOCUS_PRESETS[0].label);
  const [focusSeconds, setFocusSeconds] = useState(MICRO_FOCUS_DURATION);
  const [focusRunning, setFocusRunning] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  };

  const persistUpdate = async (patch) => {
    if (!onSaveCoachingProfile || !studentId) return;
    await onSaveCoachingProfile({
      ...(coachingProfile || {}),
      studentId,
      ...patch,
    });
  };

  // Complete 10-min focus sprint -> reward +15 stars
  useEffect(() => {
    if (!focusRunning) return undefined;
    const id = setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          setKidsGamification((currKg) => {
            const nextKg = {
              ...(currKg || {}),
              bonusXp: Number(currKg?.bonusXp || 0) + 15,
              spentXp: Number(currKg?.spentXp || 0),
              focusSprintsCompleted: Number(currKg?.focusSprintsCompleted || 0) + 1,
            };
            persistUpdate({ kidsGamification: nextKg });
            return nextKg;
          });
          showToast('🎉 Harikasın! 10 dk odaklandın (+15 🌟)');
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

  const routineStats = useMemo(() => {
    const total = habits.length;
    const done = habits.filter((h) => getHabitDoneOnDate(h, todayDayKey, todayYMD)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const streak = computeDailyRoutineStreak(habits);
    return { total, done, pct, streak };
  }, [habits, todayDayKey, todayYMD]);

  const handleToggleHabit = async (habitId) => {
    let deltaXp = 0;
    let toggledLabel = '';
    let becameDone = false;

    const nextHabits = habits.map((h) => {
      if (h.id !== habitId) return h;
      const currentlyDone = getHabitDoneOnDate(h, todayDayKey, todayYMD);
      becameDone = !currentlyDone;
      const xpVal = Number(h.xp || 10);
      deltaXp = becameDone ? xpVal : -xpVal;
      toggledLabel = h.label;
      return {
        ...h,
        days: { ...(h.days || {}), [todayDayKey]: becameDone },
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
    if (becameDone) {
      showToast(`✨ ${toggledLabel} (+${Math.abs(deltaXp)} 🌟)`);
    }
    await persistUpdate({ habits: nextHabits, kidsGamification: nextKg });
  };

  const handleAddQuickHabit = async (e) => {
    e.preventDefault();
    const clean = newHabitText.trim();
    if (!clean) return;
    const newItem = {
      id: `kid_${Date.now()}`,
      label: clean,
      emoji: newHabitCat === 'ders' ? '📚' : '🌟',
      category: newHabitCat,
      xp: 10,
      days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false },
      history: {},
    };
    const nextHabits = [...habits, newItem];
    setHabits(nextHabits);
    setNewHabitText('');
    setShowAddHabitInput(false);
    await persistUpdate({ habits: nextHabits });
  };

  const handleAckEncouragement = async () => {
    if (!dailyEncouragement) return;
    const updated = {
      ...dailyEncouragement,
      seenAt: new Date().toISOString(),
    };
    setDailyEncouragement(updated);
    showToast('❤️ Teşekkür tepkin iletildi!');
    await persistUpdate({ dailyEncouragement: updated });
  };

  const handleRequestReward = async (reward) => {
    const cost = Number(reward.cost || 0);
    if (starBalance.available < cost) return;

    const newReq = {
      id: `req_${Date.now()}`,
      rewardId: reward.id,
      title: reward.title,
      emoji: reward.emoji || '🎁',
      cost,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    const nextRequests = [newReq, ...rewardRequests];
    const nextKg = {
      ...(kidsGamification || {}),
      bonusXp: Number(kidsGamification?.bonusXp || 0),
      spentXp: Number(kidsGamification?.spentXp || 0) + cost,
    };

    setRewardRequests(nextRequests);
    setKidsGamification(nextKg);
    showToast(`🎁 "${reward.title}" ödül talebin gönderildi!`);
    await persistUpdate({ rewardRequests: nextRequests, kidsGamification: nextKg });
  };

  // Theme tokens
  const surfaceBg = isDark ? 'rgba(22, 26, 46, 0.92)' : '#ffffff';
  const cardBg = isDark ? 'rgba(30, 41, 59, 0.72)' : '#f8fafc';
  const borderCol = isDark ? 'rgba(148, 163, 184, 0.18)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  const pendingReqCount = rewardRequests.filter((r) => r.status === 'pending').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1rem' }}>
      {/* 💌 ANNE / KOÇ GÜNÜN DESTEK NOTU */}
      {dailyEncouragement?.text && (
        <div
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(236,72,153,0.18), rgba(139,92,246,0.22))'
              : 'linear-gradient(135deg, #fdf2f8, #f5f3ff)',
            border: `1.5px solid ${isDark ? 'rgba(244,114,182,0.35)' : '#fbcfe8'}`,
            borderRadius: 18,
            padding: isMobile ? '0.75rem 0.9rem' : '0.85rem 1.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
            boxShadow: '0 6px 20px rgba(236,72,153,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 200 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.15rem',
                flexShrink: 0,
              }}
            >
              💌
            </div>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 900, color: isDark ? '#f9a8d4' : '#be185d', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Koçundan / Annenden Bugünün Notu
              </div>
              <div style={{ fontSize: isMobile ? '0.84rem' : '0.92rem', fontWeight: 800, color: textMain, marginTop: 1 }}>
                {dailyEncouragement.text}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAckEncouragement}
            style={{
              padding: '0.42rem 0.85rem',
              borderRadius: 99,
              border: dailyEncouragement.seenAt
                ? '1.5px solid #ec4899'
                : `1.5px solid ${isDark ? 'rgba(244,114,182,0.4)' : '#f9a8d4'}`,
              background: dailyEncouragement.seenAt
                ? 'linear-gradient(135deg, #ec4899, #db2777)'
                : surfaceBg,
              color: dailyEncouragement.seenAt ? '#ffffff' : (isDark ? '#f9a8d4' : '#be185d'),
              fontWeight: 900,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Heart size={13} fill={dailyEncouragement.seenAt ? 'white' : 'none'} />
            {dailyEncouragement.seenAt ? 'Gördüm & Beğendim' : 'Gördüm'}
          </button>
        </div>
      )}

      {/* 🌟 ANA RUTİN & ÖDÜL KOKPİT KARTI */}
      <div
        style={{
          background: surfaceBg,
          border: `1.5px solid ${isDark ? 'rgba(129,140,248,0.28)' : '#dbeafe'}`,
          borderRadius: isMobile ? 18 : 22,
          padding: isMobile ? '0.9rem' : '1.15rem 1.3rem',
          boxShadow: isDark
            ? '0 14px 36px rgba(0,0,0,0.4)'
            : '0 8px 28px rgba(59,130,246,0.08)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Top Sparkle Accent */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981)',
          }}
        />

        {/* Header Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
            marginBottom: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                background: routineStats.pct === 100
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : 'linear-gradient(135deg, #6366f1, #ec4899)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '1.2rem',
                boxShadow: '0 6px 16px rgba(99,102,241,0.28)',
                flexShrink: 0,
              }}
            >
              {routineStats.pct === 100 ? '🎉' : '✨'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 900, fontSize: isMobile ? '0.94rem' : '1.04rem', color: textMain, fontFamily: "'Outfit', sans-serif" }}>
                  Bugünkü Rutinlerim &amp; Ev Görevlerim
                </span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 900,
                    padding: '2px 9px',
                    borderRadius: 99,
                    background: routineStats.pct === 100
                      ? (isDark ? 'rgba(16,185,129,0.22)' : '#dcfce7')
                      : (isDark ? 'rgba(99,102,241,0.22)' : '#eef2ff'),
                    color: routineStats.pct === 100
                      ? (isDark ? '#6ee7b7' : '#047857')
                      : (isDark ? '#a5b4fc' : '#4338ca'),
                  }}
                >
                  {routineStats.done}/{routineStats.total} Tamamlandı
                </span>
                {routineStats.streak > 0 && (
                  <span
                    style={{
                      fontSize: '0.71rem',
                      fontWeight: 900,
                      padding: '2px 9px',
                      borderRadius: 99,
                      background: isDark ? 'rgba(245,158,11,0.2)' : '#fef3c7',
                      color: isDark ? '#fcd34d' : '#b45309',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <Flame size={12} /> {routineStats.streak} Gün Seri
                  </span>
                )}
              </div>
              {/* Progress Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
                <div style={{ width: isMobile ? 130 : 210, height: 7, borderRadius: 99, background: isDark ? 'rgba(148,163,184,0.18)' : '#e2e8f0', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${routineStats.pct}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: routineStats.pct === 100
                        ? 'linear-gradient(90deg, #10b981, #34d399)'
                        : 'linear-gradient(90deg, #6366f1, #ec4899)',
                      transition: 'width 0.35s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: textMuted }}>
                  {routineStats.pct === 100 ? 'Harikasın, bugün tamam! 🏆' : 'Her tik +Yıldız Puanı kazandırır!'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Pill Controls: 10-dk Focus + Star Bank + Reward Shop */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowFocusBox((v) => !v)}
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: 12,
                border: focusRunning ? '1.5px solid #10b981' : `1.5px solid ${isDark ? 'rgba(56,189,248,0.35)' : '#bae6fd'}`,
                background: focusRunning
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : (isDark ? 'rgba(14,165,233,0.18)' : '#e0f2fe'),
                color: focusRunning ? '#ffffff' : (isDark ? '#7dd3fc' : '#0369a1'),
                fontWeight: 900,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Clock size={14} />
              {focusRunning ? `Odak: ${formatTimer(focusSeconds)}` : '⚡ Sadece 10 Dk Başla'}
            </button>

            <button
              type="button"
              onClick={() => setShowShopModal(true)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                color: 'white',
                fontWeight: 900,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 4px 14px rgba(245,158,11,0.3)',
              }}
            >
              <Gift size={15} />
              <span>Ödül Dükkanı</span>
              <span
                style={{
                  background: 'rgba(255,255,255,0.26)',
                  padding: '1px 7px',
                  borderRadius: 99,
                  fontSize: '0.72rem',
                }}
              >
                🌟 {starBalance.available}
              </span>
              {pendingReqCount > 0 && (
                <span style={{ background: '#0f172a', color: '#fde047', padding: '1px 6px', borderRadius: 99, fontSize: '0.66rem' }}>
                  {pendingReqCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Toast */}
        {toastMsg && (
          <div
            style={{
              marginBottom: '0.7rem',
              padding: '0.45rem 0.85rem',
              borderRadius: 10,
              background: isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7',
              border: '1px solid #10b981',
              color: isDark ? '#6ee7b7' : '#047857',
              fontWeight: 900,
              fontSize: '0.8rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={14} /> {toastMsg}
          </div>
        )}

        {/* ⚡ 10-MINUTE MICRO-FOCUS SPRINT DRAWER */}
        {showFocusBox && (
          <div
            style={{
              marginBottom: '0.85rem',
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: isDark
                ? 'linear-gradient(135deg, rgba(14,165,233,0.14), rgba(99,102,241,0.16))'
                : 'linear-gradient(135deg, #f0f9ff, #eef2ff)',
              border: `1.5px solid ${isDark ? 'rgba(56,189,248,0.3)' : '#bae6fd'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 220 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 900, color: textMain }}>
                ⚡ Küçük Adımla Başla: Sadece 10 dakika odaklan, bitirince <span style={{ color: '#f59e0b' }}>+15 🌟</span> kazan!
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {FOCUS_PRESETS.map((p) => {
                  const active = focusTopic === p.label;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setFocusTopic(p.label)}
                      style={{
                        padding: '0.28rem 0.65rem',
                        borderRadius: 99,
                        border: active ? '1.5px solid #0ea5e9' : `1px solid ${borderCol}`,
                        background: active ? '#0ea5e9' : surfaceBg,
                        color: active ? 'white' : textMain,
                        fontWeight: 800,
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  fontWeight: 900,
                  fontSize: '1.35rem',
                  fontVariantNumeric: 'tabular-nums',
                  color: focusSeconds === 0 ? '#10b981' : textMain,
                  padding: '0.25rem 0.7rem',
                  borderRadius: 10,
                  background: surfaceBg,
                  border: `1.5px solid ${focusRunning ? '#10b981' : borderCol}`,
                }}
              >
                {formatTimer(focusSeconds)}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (focusSeconds === 0) setFocusSeconds(MICRO_FOCUS_DURATION);
                  setFocusRunning((r) => !r);
                }}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: 10,
                  border: 'none',
                  background: focusRunning ? '#f59e0b' : 'linear-gradient(135deg, #10b981, #059669)',
                  color: 'white',
                  fontWeight: 900,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {focusRunning ? <><Pause size={14} /> Duraklat</> : <><Play size={14} /> Başlat</>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocusRunning(false);
                  setFocusSeconds(MICRO_FOCUS_DURATION);
                }}
                style={{
                  padding: '0.5rem',
                  borderRadius: 10,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: textMuted,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Sıfırla"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
        )}

        {/* 1-TAP HABIT & LIFE ROUTINES GRID */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: '0.55rem',
          }}
        >
          {habits.map((h) => {
            const isDone = getHabitDoneOnDate(h, todayDayKey, todayYMD);
            const isStudy = h.category === 'ders';
            const xpReward = Number(h.xp || 10);
            return (
              <button
                type="button"
                key={h.id}
                onClick={() => handleToggleHabit(h.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '0.62rem 0.78rem',
                  borderRadius: 13,
                  border: isDone
                    ? '1.5px solid #10b981'
                    : `1.5px solid ${isDark ? 'rgba(148,163,184,0.16)' : '#e2e8f0'}`,
                  background: isDone
                    ? (isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5')
                    : cardBg,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.16s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 8,
                      background: isDone ? '#10b981' : surfaceBg,
                      border: isDone ? 'none' : `2px solid ${isDark ? '#475569' : '#cbd5e1'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isDone && <Check size={14} color="white" strokeWidth={3} />}
                  </div>
                  <span style={{ fontSize: '1.05rem', flexShrink: 0 }}>{h.emoji || (isStudy ? '📚' : '🌟')}</span>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: '0.81rem',
                      color: isDone ? (isDark ? '#6ee7b7' : '#047857') : textMain,
                      textDecoration: isDone ? 'line-through' : 'none',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h.label}
                  </span>
                </div>

                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    padding: '2px 7px',
                    borderRadius: 99,
                    flexShrink: 0,
                    background: isDone
                      ? (isDark ? 'rgba(16,185,129,0.28)' : '#bbf7d0')
                      : (isDark ? 'rgba(245,158,11,0.18)' : '#fef3c7'),
                    color: isDone
                      ? (isDark ? '#a7f3d0' : '#047857')
                      : (isDark ? '#fcd34d' : '#b45309'),
                  }}
                >
                  {isDone ? '✓ Alındı' : `+${xpReward} 🌟`}
                </span>
              </button>
            );
          })}

          {/* Quick Add Own Routine */}
          {!showAddHabitInput ? (
            <button
              type="button"
              onClick={() => setShowAddHabitInput(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '0.62rem 0.78rem',
                borderRadius: 13,
                border: `1.5px dashed ${borderCol}`,
                background: 'transparent',
                color: textMuted,
                fontWeight: 800,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              <Plus size={15} /> Kendi Rutinini Ekle
            </button>
          ) : (
            <form
              onSubmit={handleAddQuickHabit}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '0.35rem 0.5rem',
                borderRadius: 13,
                border: '1.5px solid #6366f1',
                background: cardBg,
              }}
            >
              <select
                value={newHabitCat}
                onChange={(e) => setNewHabitCat(e.target.value)}
                style={{
                  border: 'none',
                  background: surfaceBg,
                  color: textMain,
                  borderRadius: 8,
                  padding: '0.3rem',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                }}
              >
                <option value="yasam">🏠</option>
                <option value="ders">📚</option>
              </select>
              <input
                type="text"
                value={newHabitText}
                onChange={(e) => setNewHabitText(e.target.value)}
                placeholder="Örn: Su içtim..."
                autoFocus
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  background: 'transparent',
                  color: textMain,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '0.32rem 0.6rem',
                  borderRadius: 8,
                  border: 'none',
                  background: '#6366f1',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                }}
              >
                Ekle
              </button>
              <button
                type="button"
                onClick={() => setShowAddHabitInput(false)}
                style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 🎁 ÖDÜL DÜKKANI MODALI */}
      {showShopModal && (
        <div
          onClick={() => setShowShopModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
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
              maxWidth: 560,
              maxHeight: '88vh',
              overflowY: 'auto',
              borderRadius: 22,
              background: isDark ? '#0f172a' : '#ffffff',
              border: `1.5px solid ${borderCol}`,
              padding: '1.35rem',
              boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.35rem',
                  }}
                >
                  🎁
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: '1.1rem', color: textMain }}>
                    Ödül Dükkanı
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: textMuted }}>
                    Rutinlerini tamamla, ders çalış, yıldızları gerçek ödüllere dönüştür!
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShopModal(false)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: textMain,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Kumbara Banner */}
            <div
              style={{
                padding: '0.9rem 1.1rem',
                borderRadius: 16,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed, #ec4899)',
                color: 'white',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, opacity: 0.88 }}>HARCANABİLİR YILDIZ KUMBARAN</div>
                <div style={{ fontWeight: 900, fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Star size={22} fill="#fde047" color="#fde047" />
                  <span>{starBalance.available} Yıldız Puanı</span>
                </div>
              </div>
              <div style={{ fontSize: '0.73rem', fontWeight: 800, textAlign: 'right', opacity: 0.92 }}>
                <div>Toplam Kazanılan: {starBalance.totalEarned} 🌟</div>
                <div>Harcanan: {starBalance.spentXp} 🌟</div>
              </div>
            </div>

            {/* Catalog List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {rewardsCatalog.map((rew) => {
                const cost = Number(rew.cost || 0);
                const canAfford = starBalance.available >= cost;
                const progress = cost > 0 ? Math.min(100, Math.round((starBalance.available / cost) * 100)) : 100;
                return (
                  <div
                    key={rew.id}
                    style={{
                      padding: '0.8rem 0.95rem',
                      borderRadius: 14,
                      background: cardBg,
                      border: `1.5px solid ${canAfford ? '#10b981' : borderCol}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '1.65rem', flexShrink: 0 }}>{rew.emoji || '🎁'}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: '0.88rem', color: textMain }}>{rew.title}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                          <div style={{ flex: 1, height: 6, borderRadius: 99, background: isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${progress}%`,
                                height: '100%',
                                background: canAfford ? '#10b981' : 'linear-gradient(90deg, #f59e0b, #ec4899)',
                                borderRadius: 99,
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.72rem', fontWeight: 900, color: canAfford ? '#10b981' : '#f59e0b', whiteSpace: 'nowrap' }}>
                            {cost} 🌟
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleRequestReward(rew)}
                      style={{
                        padding: '0.5rem 0.85rem',
                        borderRadius: 10,
                        border: 'none',
                        background: canAfford
                          ? 'linear-gradient(135deg, #10b981, #059669)'
                          : (isDark ? 'rgba(148,163,184,0.18)' : '#e2e8f0'),
                        color: canAfford ? 'white' : textMuted,
                        fontWeight: 900,
                        fontSize: '0.76rem',
                        cursor: canAfford ? 'pointer' : 'not-allowed',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {canAfford ? '🎁 Ödülü İste' : `${cost - starBalance.available} 🌟 kaldı`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Reward History / Pending Requests */}
            {rewardRequests.length > 0 && (
              <div style={{ borderTop: `1px dashed ${borderCol}`, paddingTop: '0.75rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 900, color: textMuted, marginBottom: 6 }}>
                  ÖDÜL TALEPLERİM
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {rewardRequests.slice(0, 6).map((req) => (
                    <div
                      key={req.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        padding: '0.45rem 0.7rem',
                        borderRadius: 10,
                        background: cardBg,
                        color: textMain,
                      }}
                    >
                      <span>{req.emoji} {req.title} ({req.cost} 🌟)</span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 900,
                          padding: '2px 8px',
                          borderRadius: 99,
                          background: req.status === 'approved'
                            ? 'rgba(16,185,129,0.18)'
                            : req.status === 'rejected'
                              ? 'rgba(239,68,68,0.16)'
                              : 'rgba(245,158,11,0.18)',
                          color: req.status === 'approved'
                            ? '#10b981'
                            : req.status === 'rejected'
                              ? '#ef4444'
                              : '#f59e0b',
                        }}
                      >
                        {req.status === 'approved' ? '✅ Verildi!' : req.status === 'rejected' ? '↩️ İade Edildi' : '⏳ Onay Bekliyor'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

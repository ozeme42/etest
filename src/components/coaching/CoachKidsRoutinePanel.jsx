import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles, Gift, Heart, Plus, Trash2, Check,
  ShieldCheck, Send
} from 'lucide-react';
import { getTurkeyToday } from '../../utils/dateHelpers';
import {
  getTodayDayShortKey,
  KIDS_STARTER_HABITS,
  DEFAULT_REWARDS_CATALOG,
  getHabitDoneOnDate,
  calcKidsStarBalance
} from '../../utils/kidsHabitDefaults';

const ROUTINE_EMOJIS = ['🌟', '🎒', '📖', '📝', '🛏️', '📵', '🦷', '🏃‍♀️', '🎨', '🎹', '💧'];
const REWARD_EMOJIS = ['🎁', '🎬', '🍦', '🎮', '🎡', '🍕', '🛍️', '📚', '🚲'];

const ENCOURAGEMENT_CHIPS = [
  'Bugün rutinlerini tamamladığında akşam film seçimi senin 🎬❤️',
  'Sadece 10 dakika başlaman bile harika, seninle gurur duyuyorum 🌟',
  'Bugün tüm görevler biterse +20 ekstra yıldız benden 🎁✨',
];

export default function CoachKidsRoutinePanel({
  studentName = 'Öğrenci',
  isDark = false,
  isMobile = false,
  existingProfile = {},
  habits = [],
  setHabits,
  onSaveProfile,
}) {
  const todayKey = useMemo(() => getTodayDayShortKey(), []);
  const todayYMD = useMemo(() => getTurkeyToday(), []);

  const [simpleMode, setSimpleMode] = useState(Boolean(existingProfile?.simpleKidsMode));
  const [noteText, setNoteText] = useState(existingProfile?.dailyEncouragement?.text || '');
  const [rewardsCatalog, setRewardsCatalog] = useState(() => (
    Array.isArray(existingProfile?.rewardsCatalog) && existingProfile.rewardsCatalog.length > 0
      ? existingProfile.rewardsCatalog
      : DEFAULT_REWARDS_CATALOG
  ));
  const [rewardRequests, setRewardRequests] = useState(() => (
    Array.isArray(existingProfile?.rewardRequests) ? existingProfile.rewardRequests : []
  ));
  const [kidsGamification, setKidsGamification] = useState(() => (
    existingProfile?.kidsGamification || { bonusXp: 0, spentXp: 0, focusSprintsCompleted: 0 }
  ));

  useEffect(() => {
    setSimpleMode(Boolean(existingProfile?.simpleKidsMode));
    if (existingProfile?.dailyEncouragement?.text !== undefined) {
      setNoteText(existingProfile.dailyEncouragement.text || '');
    }
    if (Array.isArray(existingProfile?.rewardsCatalog) && existingProfile.rewardsCatalog.length > 0) {
      setRewardsCatalog(existingProfile.rewardsCatalog);
    }
    if (Array.isArray(existingProfile?.rewardRequests)) {
      setRewardRequests(existingProfile.rewardRequests);
    }
    if (existingProfile?.kidsGamification) {
      setKidsGamification(existingProfile.kidsGamification);
    }
  }, [existingProfile]);

  // Add routine form state
  const [newEmoji, setNewEmoji] = useState('🎒');
  const [newCat, setNewCat] = useState('yasam');
  const [newLabel, setNewLabel] = useState('');
  const [newXp, setNewXp] = useState('10');

  // Add reward form state
  const [rewEmoji, setRewEmoji] = useState('🎁');
  const [rewTitle, setRewTitle] = useState('');
  const [rewCost, setRewCost] = useState('150');

  const [toast, setToast] = useState('');
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? '' : c)), 2500);
  };

  const starBalance = useMemo(() => (
    calcKidsStarBalance({
      gamificationXp: 0,
      profile: { ...existingProfile, kidsGamification },
    })
  ), [existingProfile, kidsGamification]);

  const handleToggleSimpleMode = async () => {
    const next = !simpleMode;
    setSimpleMode(next);
    if (onSaveProfile) {
      await onSaveProfile({ simpleKidsMode: next });
    }
    notify(next ? '✨ Sade 5. Sınıf Modu açıldı!' : 'Standart görünüm açıldı.');
  };

  const handlePublishNote = async () => {
    const trimmed = noteText.trim();
    const nextEnc = trimmed
      ? { text: trimmed, updatedAt: new Date().toISOString(), seenAt: null }
      : null;
    if (onSaveProfile) {
      await onSaveProfile({ dailyEncouragement: nextEnc });
    }
    notify(trimmed ? '💌 Destek notu öğrenci ekranına gönderildi!' : 'Not temizlendi.');
  };

  const handleLoadStarterPack = async () => {
    const existingLabels = new Set((habits || []).map((h) => h.label.toLowerCase().trim()));
    const toAdd = KIDS_STARTER_HABITS
      .filter((item) => !existingLabels.has(item.label.toLowerCase().trim()))
      .map((item) => ({
        ...item,
        id: `${item.id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false },
        history: {},
      }));
    if (toAdd.length === 0) {
      notify('5. sınıf başlangıç rutinleri zaten ekli!');
      return;
    }
    const nextHabits = [...(habits || []), ...toAdd];
    if (setHabits) setHabits(nextHabits);
    if (onSaveProfile) await onSaveProfile({ habits: nextHabits });
    notify(`🎒 ${toAdd.length} yeni rutin eklendi ve kaydedildi!`);
  };

  const handleAddRoutine = async (e) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;
    const item = {
      id: `kid_${Date.now()}`,
      label: clean,
      emoji: newEmoji,
      category: newCat,
      xp: Math.max(5, Number(newXp) || 10),
      days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false },
      history: {},
    };
    const nextHabits = [...(habits || []), item];
    if (setHabits) setHabits(nextHabits);
    setNewLabel('');
    if (onSaveProfile) await onSaveProfile({ habits: nextHabits });
    notify('✅ Yeni rutin kaydedildi!');
  };

  const handleDeleteRoutine = async (habitId) => {
    const nextHabits = (habits || []).filter((h) => h.id !== habitId);
    if (setHabits) setHabits(nextHabits);
    if (onSaveProfile) await onSaveProfile({ habits: nextHabits });
  };

  const handleToggleHabitToday = async (habitId) => {
    const nextHabits = (habits || []).map((h) => {
      if (h.id !== habitId) return h;
      const done = !getHabitDoneOnDate(h, todayKey, todayYMD);
      return {
        ...h,
        days: { ...(h.days || {}), [todayKey]: done },
        history: { ...(h.history || {}), [todayYMD]: done },
      };
    });
    if (setHabits) setHabits(nextHabits);
    if (onSaveProfile) await onSaveProfile({ habits: nextHabits });
  };

  const handleGiveBonusStars = async (amount) => {
    const nextKg = {
      ...(kidsGamification || {}),
      bonusXp: Number(kidsGamification?.bonusXp || 0) + amount,
      spentXp: Number(kidsGamification?.spentXp || 0),
    };
    setKidsGamification(nextKg);
    if (onSaveProfile) await onSaveProfile({ kidsGamification: nextKg });
    notify(`🌟 +${amount} Bonus Yıldız gönderildi!`);
  };

  const handleResolveRequest = async (reqId, approve) => {
    let refundAmount = 0;
    const nextRequests = rewardRequests.map((r) => {
      if (r.id !== reqId) return r;
      if (!approve && r.status === 'pending') {
        refundAmount = Number(r.cost || 0);
      }
      return {
        ...r,
        status: approve ? 'approved' : 'rejected',
        resolvedAt: new Date().toISOString(),
      };
    });
    const nextKg = refundAmount > 0
      ? {
          ...(kidsGamification || {}),
          spentXp: Math.max(0, Number(kidsGamification?.spentXp || 0) - refundAmount),
        }
      : kidsGamification;

    setRewardRequests(nextRequests);
    setKidsGamification(nextKg);
    if (onSaveProfile) {
      await onSaveProfile({ rewardRequests: nextRequests, kidsGamification: nextKg });
    }
    notify(approve ? '✅ Ödül onaylandı!' : '↩️ Talep iptal edildi, puan iade edildi.');
  };

  const handleAddReward = async (e) => {
    e.preventDefault();
    const clean = rewTitle.trim();
    const costNum = Math.max(10, Number(rewCost) || 100);
    if (!clean) return;
    const nextCatalog = [
      ...rewardsCatalog,
      { id: `rew_${Date.now()}`, title: clean, emoji: rewEmoji, cost: costNum },
    ];
    setRewardsCatalog(nextCatalog);
    setRewTitle('');
    if (onSaveProfile) await onSaveProfile({ rewardsCatalog: nextCatalog });
    notify('🎁 Yeni ödül dükkana eklendi!');
  };

  const handleDeleteReward = async (rewId) => {
    const nextCatalog = rewardsCatalog.filter((r) => r.id !== rewId);
    setRewardsCatalog(nextCatalog);
    if (onSaveProfile) await onSaveProfile({ rewardsCatalog: nextCatalog });
  };

  const pendingRequests = rewardRequests.filter((r) => r.status === 'pending');

  const surfaceBg = isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff';
  const cardBg = isDark ? 'rgba(30, 41, 59, 0.78)' : '#f8fafc';
  const borderCol = isDark ? 'rgba(148, 163, 184, 0.18)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontFamily: "'Outfit', system-ui, sans-serif" }}>
      {toast && (
        <div
          style={{
            padding: '0.55rem 0.95rem',
            borderRadius: 11,
            background: isDark ? 'rgba(16,185,129,0.22)' : '#dcfce7',
            border: '1.5px solid #10b981',
            color: isDark ? '#6ee7b7' : '#047857',
            fontWeight: 900,
            fontSize: '0.82rem',
          }}
        >
          {toast}
        </div>
      )}

      {/* TOP ROW: SADE ÇOCUK MODU + GÜNÜN DESTEK NOTU */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1fr 1.35fr',
          gap: '1rem',
        }}
      >
        {/* SADE ÇOCUK MODU KARTI */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${simpleMode ? '#10b981' : borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.94rem', color: textMain }}>
                <ShieldCheck size={18} color={simpleMode ? '#10b981' : '#6366f1'} />
                <span>Sade 5. Sınıf Görünümü</span>
              </div>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 900,
                  padding: '2px 9px',
                  borderRadius: 99,
                  background: simpleMode ? 'rgba(16,185,129,0.18)' : cardBg,
                  color: simpleMode ? '#10b981' : textMuted,
                }}
              >
                {simpleMode ? 'AÇIK' : 'KAPALI'}
              </span>
            </div>
            <p style={{ fontSize: '0.77rem', color: textMuted, fontWeight: 600, lineHeight: 1.5, marginTop: 8, marginBottom: 0 }}>
              Açık olduğunda <b>{studentName}</b> giriş yapınca karmaşık grafikler, telafi kalabalığı ve 10+ menü gizlenir; sadece <b>Rutinler, Bugünüm, Kitaplarım, Odak ve Ödüller</b> görünür.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleSimpleMode}
            style={{
              padding: '0.62rem 0.9rem',
              borderRadius: 11,
              border: 'none',
              background: simpleMode
                ? 'linear-gradient(135deg, #10b981, #059669)'
                : 'linear-gradient(135deg, #6366f1, #7c3aed)',
              color: 'white',
              fontWeight: 900,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {simpleMode ? '✅ Sade Çocuk Modu Aktif (Kapatmak için tıkla)' : '✨ Sade Çocuk Modunu Aç'}
          </button>
        </div>

        {/* GÜNÜN DESTEK & TEBRİK NOTU */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.94rem', color: textMain }}>
              <Heart size={17} color="#ec4899" />
              <span>Anne / Koç Günün Destek Notu</span>
            </div>
            {existingProfile?.dailyEncouragement?.seenAt && (
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#ec4899' }}>
                ❤️ Öğrenci gördü!
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ENCOURAGEMENT_CHIPS.map((txt, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => setNoteText(txt)}
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: 99,
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: textMain,
                  cursor: 'pointer',
                }}
              >
                💬 Hazır Not {idx + 1}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Öğrencinin ana ekranının en üstünde görünecek destek notu..."
              style={{
                flex: 1,
                padding: '0.55rem 0.75rem',
                borderRadius: 10,
                border: `1.5px solid ${borderCol}`,
                background: cardBg,
                color: textMain,
                fontSize: '0.8rem',
                fontWeight: 700,
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={handlePublishNote}
              style={{
                padding: '0.55rem 0.95rem',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                color: 'white',
                fontWeight: 900,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
              }}
            >
              <Send size={14} /> Yayınla
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: GÜNLÜK RUTİNLER EDİTÖRÜ + ÖDÜL DÜKKANI & TALEPLER */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.15fr 1fr',
          gap: '1rem',
          alignItems: 'start',
        }}
      >
        {/* GÜNLÜK RUTİNLER & EV GÖREVLERİ */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.94rem', color: textMain }}>
              <Sparkles size={17} color="#6366f1" />
              <span>Günlük Rutinler &amp; Ev Görevleri ({habits.length})</span>
            </div>
            <button
              type="button"
              onClick={handleLoadStarterPack}
              style={{
                padding: '0.38rem 0.72rem',
                borderRadius: 9,
                border: `1px solid ${isDark ? 'rgba(99,102,241,0.4)' : '#c7d2fe'}`,
                background: isDark ? 'rgba(99,102,241,0.18)' : '#eef2ff',
                color: isDark ? '#a5b4fc' : '#4338ca',
                fontWeight: 800,
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            >
              🎒 5. Sınıf Paketi Ekle
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
            {habits.map((h) => {
              const done = getHabitDoneOnDate(h, todayKey, todayYMD);
              return (
                <div
                  key={h.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '0.52rem 0.7rem',
                    borderRadius: 10,
                    background: cardBg,
                    border: `1px solid ${done ? '#10b981' : borderCol}`,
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
                        background: done ? '#10b981' : surfaceBg,
                        border: done ? 'none' : `2px solid ${borderCol}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {done && <Check size={12} color="white" strokeWidth={3} />}
                    </div>
                    <span>{h.emoji || '🌟'}</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {h.label}
                    </span>
                    <span style={{ fontSize: '0.67rem', fontWeight: 800, color: '#f59e0b', whiteSpace: 'nowrap' }}>
                      +{h.xp || 10} 🌟
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRoutine(h.id)}
                    style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: 3 }}
                    title="Rutini Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add Routine Form */}
          <form onSubmit={handleAddRoutine} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4, borderTop: `1px dashed ${borderCol}` }}>
            <select
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              style={{ padding: '0.42rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain }}
            >
              {ROUTINE_EMOJIS.map((em) => <option key={em} value={em}>{em}</option>)}
            </select>
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              style={{ padding: '0.42rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.75rem', fontWeight: 800 }}
            >
              <option value="yasam">🏠 Ev/Yaşam</option>
              <option value="ders">📚 Ders</option>
            </select>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Yeni rutin ekle (Örn: Piyano 15 dk)..."
              style={{
                flex: 1,
                minWidth: 140,
                padding: '0.42rem 0.65rem',
                borderRadius: 8,
                border: `1px solid ${borderCol}`,
                background: cardBg,
                color: textMain,
                fontSize: '0.78rem',
              }}
            />
            <input
              type="number"
              min="5"
              max="100"
              value={newXp}
              onChange={(e) => setNewXp(e.target.value)}
              style={{ width: 58, padding: '0.42rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.78rem', fontWeight: 800 }}
              title="Kazanılacak Yıldız Puanı"
            />
            <button
              type="submit"
              style={{
                padding: '0.42rem 0.85rem',
                borderRadius: 8,
                border: 'none',
                background: '#6366f1',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Plus size={14} /> Ekle
            </button>
          </form>
        </div>

        {/* ÖDÜL DÜKKANI, ONAYLAR & BONUS PUAN */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${pendingRequests.length > 0 ? '#f59e0b' : borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.94rem', color: textMain }}>
              <Gift size={17} color="#f59e0b" />
              <span>Ödül Dükkanı &amp; Onaylar</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#f59e0b' }}>
                Bonus: +{starBalance.bonusXp} 🌟
              </span>
              <button
                type="button"
                onClick={() => handleGiveBonusStars(10)}
                style={{ padding: '2px 7px', borderRadius: 7, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
              >
                +10 🌟
              </button>
              <button
                type="button"
                onClick={() => handleGiveBonusStars(25)}
                style={{ padding: '2px 7px', borderRadius: 7, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
              >
                +25 🌟
              </button>
            </div>
          </div>

          {/* Pending Requests */}
          {pendingRequests.length > 0 && (
            <div
              style={{
                padding: '0.65rem',
                borderRadius: 11,
                background: isDark ? 'rgba(245,158,11,0.14)' : '#fffbeb',
                border: '1px solid #f59e0b',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.73rem', fontWeight: 900, color: '#d97706' }}>
                ⏳ ONLAY BEKLEYEN ÖDÜL İSTEKLERİ ({pendingRequests.length})
              </div>
              {pendingRequests.map((req) => (
                <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800, color: textMain }}>
                  <span>{req.emoji} {req.title} ({req.cost} 🌟)</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      onClick={() => handleResolveRequest(req.id, true)}
                      style={{ padding: '3px 8px', borderRadius: 7, border: 'none', background: '#10b981', color: 'white', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      ✓ Verdim
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveRequest(req.id, false)}
                      style={{ padding: '3px 7px', borderRadius: 7, border: `1px solid ${borderCol}`, background: surfaceBg, color: textMuted, fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}
                      title="Puanı geri iade et"
                    >
                      İade
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Rewards Catalog List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 200, overflowY: 'auto' }}>
            {rewardsCatalog.map((rew) => (
              <div
                key={rew.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.48rem 0.68rem',
                  borderRadius: 10,
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  fontSize: '0.79rem',
                  fontWeight: 800,
                  color: textMain,
                }}
              >
                <span>{rew.emoji} {rew.title}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#f59e0b', fontSize: '0.74rem' }}>{rew.cost} 🌟</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteReward(rew.id)}
                    style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: 2 }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Reward Form */}
          <form onSubmit={handleAddReward} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4, borderTop: `1px dashed ${borderCol}` }}>
            <select
              value={rewEmoji}
              onChange={(e) => setRewEmoji(e.target.value)}
              style={{ padding: '0.4rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain }}
            >
              {REWARD_EMOJIS.map((em) => <option key={em} value={em}>{em}</option>)}
            </select>
            <input
              type="text"
              value={rewTitle}
              onChange={(e) => setRewTitle(e.target.value)}
              placeholder="Yeni ödül adı..."
              style={{ flex: 1, minWidth: 120, padding: '0.4rem 0.6rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.77rem' }}
            />
            <input
              type="number"
              min="10"
              step="10"
              value={rewCost}
              onChange={(e) => setRewCost(e.target.value)}
              style={{ width: 64, padding: '0.4rem', borderRadius: 8, border: `1px solid ${borderCol}`, background: cardBg, color: textMain, fontSize: '0.77rem', fontWeight: 800 }}
              title="Gereken Yıldız Puanı"
            />
            <button
              type="submit"
              style={{ padding: '0.4rem 0.8rem', borderRadius: 8, border: 'none', background: '#f59e0b', color: 'white', fontWeight: 900, fontSize: '0.75rem', cursor: 'pointer' }}
            >
              + Ödül
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

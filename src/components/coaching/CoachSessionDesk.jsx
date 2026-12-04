import React, { useState, useMemo, useEffect } from 'react';
import {
  Play, Pause, RotateCcw, Plus, Trash2, Check, CheckCircle2,
  AlertTriangle, BookOpen, Layers, FileText, Save, Copy, Send,
  Calendar, Clock, Target, TrendingUp, Sparkles, ChevronRight,
  MessageSquare, Phone, Award, ArrowUpRight, RefreshCw
} from 'lucide-react';
import AddTaskModal, { getTodayKey } from '../program/AddTaskModal';
import ProgramTemplatesModal from '../program/ProgramTemplatesModal';
import BookDistributorWizardModal from '../program/BookDistributorWizardModal';
import CoachKidsRoutinePanel from './CoachKidsRoutinePanel';

const DAYS = [
  { key: 'Pzt', short: 'Pzt', long: 'Pazartesi' },
  { key: 'Sal', short: 'Sal', long: 'Salı' },
  { key: 'Çrş', short: 'Çrş', long: 'Çarşamba' },
  { key: 'Prş', short: 'Prş', long: 'Perşembe' },
  { key: 'Cum', short: 'Cum', long: 'Cuma' },
  { key: 'Cts', short: 'Cts', long: 'Cumartesi' },
  { key: 'Paz', short: 'Paz', long: 'Pazar' },
];

const SESSION_DURATION_SEC = 15 * 60;

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const normalizePhoneForWa = (raw) => {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('90') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `9${digits}`;
  if (digits.length === 10 && digits.startsWith('5')) return `90${digits}`;
  return digits;
};

const QUICK_NOTE_CHIPS = [
  { label: '🚀 Harika İlerleme', text: 'Bu hafta çalışma temposu ve görev takibi oldukça güçlüydü. Aynı istikrarla devam ediyoruz.' },
  { label: '⚖️ Odak Artmalı', text: 'Temel derslerde istikrarı korumak için günlük soru çözüm süresini bölmeden tamamlamaya odaklanalım.' },
  { label: '🔄 Eksik Tekrarı', text: 'Hata yapılan ve düşük başarı görülen konular için bu hafta programa ek tekrar ve soru çözümü yerleştirildi.' },
];

export default function CoachSessionDesk({
  studentId,
  targetStudent,
  currentUser,
  isDark = false,
  isMobile = false,
  personalInfo = {},
  setPersonalInfo,
  goals = {},
  setGoals,
  habits = [],
  setHabits,
  topicPool = [],
  weeklyProgram = [],
  setWeeklyProgram,
  errors = [],
  dailyLogs = [],
  otherHomeworkSubmissions = [],
  generalTrialExams = [],
  totalDailyQuestions = 0,
  completedTopics = 0,
  totalWeeklyItems = 0,
  completedWeeklyItems = 0,
  existingCoachingNote = null,
  existingProfile = {},
  meetings = [],
  onSaveCoachingNote,
  onAddMeeting,
  onSaveProfile,
  saved = false,
  onOpenReportModal,
  onNavigateTab,
  controlledSubView = null,
}) {
  const isTeacher = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
  const todayKey = useMemo(() => getTodayKey(), []);

  // 15-minute session timer & subview state
  const [localSubView, setLocalSubView] = useState(controlledSubView || 'session'); // 'session' | 'kids'
  const deskSubView = controlledSubView || localSubView;
  const setDeskSubView = setLocalSubView;
  const [secondsLeft, setSecondsLeft] = useState(SESSION_DURATION_SEC);
  const [timerRunning, setTimerRunning] = useState(false);

  const pendingRewardReqCount = useMemo(() => (
    Array.isArray(existingProfile?.rewardRequests)
      ? existingProfile.rewardRequests.filter((r) => r.status === 'pending').length
      : 0
  ), [existingProfile?.rewardRequests]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Day selection & modals
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [showAllDays, setShowAllDays] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);

  // Coach note & meeting state
  const [noteStatus, setNoteStatus] = useState('');
  const [nextMeetingDate, setNextMeetingDate] = useState('');
  const [nextMeetingFocus, setNextMeetingFocus] = useState('');
  const [meetingSavedToast, setMeetingSavedToast] = useState(false);

  // WhatsApp Parent Report draft & copy state
  const [customWaDraft, setCustomWaDraft] = useState('');
  const [waDraftEdited, setWaDraftEdited] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  // Computed student analytics
  const analytics = useMemo(() => {
    const subs = Array.isArray(otherHomeworkSubmissions) ? otherHomeworkSubmissions : [];
    const trials = Array.isArray(generalTrialExams) ? generalTrialExams : [];

    let hwCorrect = 0;
    let hwTotal = 0;
    const subjectStats = {};

    subs.forEach((s) => {
      const c = Number(s.correctCount || 0);
      const w = Number(s.wrongCount || 0);
      const e = Number(s.emptyCount || 0);
      const total = c + w + e;
      hwCorrect += c;
      hwTotal += total;
      const subj = (s.subject || 'Genel').trim();
      if (!subjectStats[subj]) subjectStats[subj] = { correct: 0, total: 0, tests: 0 };
      subjectStats[subj].correct += c;
      subjectStats[subj].total += total;
      subjectStats[subj].tests += 1;
    });

    const weakSubjects = Object.entries(subjectStats)
      .filter(([, st]) => st.total >= 5 && (st.correct / st.total) * 100 < 65)
      .map(([name, st]) => ({
        name,
        pct: Math.round((st.correct / st.total) * 100),
        total: st.total,
      }))
      .sort((a, b) => a.pct - b.pct);

    const latestTrial = trials.length > 0 ? trials[0] : null;
    const avgNet = trials.length > 0
      ? (trials.reduce((sum, t) => sum + (parseFloat(t.totalNet) || 0), 0) / trials.length).toFixed(1)
      : null;

    const totalPoolTopics = (topicPool || []).reduce((sum, sub) => sum + (sub.topics?.length || 0), 0);
    const totalSolvedAll = hwTotal + Math.round(totalDailyQuestions || 0);
    const programPct = totalWeeklyItems > 0 ? Math.round((completedWeeklyItems / totalWeeklyItems) * 100) : 0;
    const openErrorsCount = (errors || []).length;

    return {
      subsCount: subs.length,
      hwTotal,
      hwAccuracy: hwTotal > 0 ? Math.round((hwCorrect / hwTotal) * 100) : null,
      weakSubjects,
      trialsCount: trials.length,
      latestTrial,
      avgNet,
      totalPoolTopics,
      totalSolvedAll,
      programPct,
      pendingProgramItems: Math.max(0, totalWeeklyItems - completedWeeklyItems),
      openErrorsCount,
    };
  }, [otherHomeworkSubmissions, generalTrialExams, topicPool, totalDailyQuestions, totalWeeklyItems, completedWeeklyItems, errors]);

  // Normalized weekly program
  const normalizedWeek = useMemo(() => {
    const raw = Array.isArray(weeklyProgram) ? weeklyProgram : [];
    return DAYS.map((d) => {
      const found = raw.find((r) => r.day === d.key);
      return {
        ...d,
        items: Array.isArray(found?.items) ? found.items : [],
      };
    });
  }, [weeklyProgram]);

  const activeDayObj = normalizedWeek.find((d) => d.key === selectedDay) || normalizedWeek[0];

  // Program actions (auto-save when requested)
  const applyWeeklyUpdate = (nextProgram, shouldSave = false) => {
    setWeeklyProgram(nextProgram);
    if (shouldSave && onSaveProfile) {
      onSaveProfile({ weeklyProgram: nextProgram });
    }
  };

  const handleAddTaskFromModal = (dayKey, item) => {
    const next = normalizedWeek.map((d) => (
      d.key === dayKey
        ? { day: d.key, items: [...d.items, item] }
        : { day: d.key, items: d.items }
    ));
    applyWeeklyUpdate(next, true);
    setSelectedDay(dayKey);
  };

  const handleToggleItem = (dayKey, itemId) => {
    const next = normalizedWeek.map((d) => (
      d.key === dayKey
        ? { day: d.key, items: d.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)) }
        : { day: d.key, items: d.items }
    ));
    applyWeeklyUpdate(next, false);
  };

  const handleDeleteItem = (dayKey, itemId) => {
    const next = normalizedWeek.map((d) => (
      d.key === dayKey
        ? { day: d.key, items: d.items.filter((it) => it.id !== itemId) }
        : { day: d.key, items: d.items }
    ));
    applyWeeklyUpdate(next, false);
  };

  const handleResetWeeklyTicks = () => {
    const next = normalizedWeek.map((d) => ({
      day: d.key,
      items: d.items.map((it) => (it.isRecurring !== false ? { ...it, done: false } : it)),
    }));
    applyWeeklyUpdate(next, true);
  };

  // Habit quick toggle for today
  const handleToggleTodayHabit = (habitId) => {
    if (!setHabits) return;
    setHabits((prev) => prev.map((h) => (
      h.id === habitId
        ? { ...h, days: { ...(h.days || {}), [todayKey]: !h.days?.[todayKey] } }
        : h
    )));
  };

  // Counter goal quick increment
  const handleQuickBumpCounter = (goalId, delta) => {
    if (!setGoals) return;
    setGoals((prev) => ({
      ...prev,
      counterGoals: (prev.counterGoals || []).map((g) => (
        g.id === goalId
          ? { ...g, current: Math.max(0, (Number(g.current) || 0) + delta) }
          : g
      )),
    }));
  };

  // Save coach note both to profile.personalInfo.coachNotes AND CoachingContext coachingNotes
  const handleSaveCoachNote = async () => {
    const noteText = (personalInfo?.coachNotes || '').trim();
    if (onSaveProfile) {
      await onSaveProfile({ personalInfo });
    }
    if (isTeacher && onSaveCoachingNote && studentId && noteText) {
      await onSaveCoachingNote({
        teacherId: currentUser.id,
        studentId,
        note: noteText,
        updatedAt: new Date().toISOString(),
      });
    }
    setNoteStatus('saved');
    setTimeout(() => setNoteStatus(''), 2500);
  };

  const handleSaveMeeting = async () => {
    if (!onAddMeeting || !studentId) return;
    const summary = (personalInfo?.coachNotes || '').trim() || '15 dakikalık haftalık koçluk görüşmesi tamamlandı.';
    await onAddMeeting({
      teacherId: currentUser?.id,
      studentId,
      date: new Date().toISOString().slice(0, 10),
      nextSessionDate: nextMeetingDate || '',
      focus: nextMeetingFocus.trim() || 'Haftalık program & takip değerlendirmesi',
      note: summary,
      programCompletionPct: analytics.programPct,
    });
    setMeetingSavedToast(true);
    setTimeout(() => setMeetingSavedToast(false), 2500);
  };

  // Auto-generate WhatsApp Parent Summary text
  const studentDisplayName = targetStudent?.name || personalInfo?.fullName || 'Öğrencimiz';
  const generatedWaText = useMemo(() => {
    const parentGreeting = personalInfo?.parentName
      ? `Sayın ${personalInfo.parentName},`
      : 'Sayın Velimiz,';
    const lines = [
      `${parentGreeting} ${studentDisplayName} için haftalık koçluk seans özeti aşağıdadır:`,
      '',
      `📅 Tarih: ${new Date().toLocaleDateString('tr-TR')}`,
      goals?.examGoalType ? `🎯 Hedef: ${goals.examGoalType}${goals.targetSchool ? ` (${goals.targetSchool})` : ''}` : null,
      `✅ Haftalık Program Tamamlama: %${analytics.programPct} (${completedWeeklyItems}/${totalWeeklyItems} görev)`,
      `📝 Toplam Çözülen Soru / Ödev: ${analytics.totalSolvedAll} soru${analytics.hwAccuracy !== null ? ` (%${analytics.hwAccuracy} isabet)` : ''}`,
      analytics.trialsCount > 0 ? `📊 Deneme Ortalaması: ${analytics.avgNet} Net (${analytics.trialsCount} deneme)` : null,
      analytics.totalPoolTopics > 0 ? `📚 Tamamlanan Konu: ${completedTopics}/${analytics.totalPoolTopics}` : null,
      analytics.weakSubjects.length > 0
        ? `⚠️ Öncelikli Odak Dersi: ${analytics.weakSubjects.map((w) => `${w.name} (%${w.pct})`).join(', ')}`
        : null,
      personalInfo?.coachNotes?.trim() ? '' : null,
      personalInfo?.coachNotes?.trim() ? `💬 Koç Değerlendirmesi: ${personalInfo.coachNotes.trim()}` : null,
      nextMeetingDate ? `🗓️ Sonraki Görüşme: ${nextMeetingDate}${nextMeetingFocus ? ` (${nextMeetingFocus})` : ''}` : null,
      '',
      'Düzenli takip ve desteğiniz için teşekkür ederiz.',
    ].filter((l) => l !== null);
    return lines.join('\n');
  }, [
    personalInfo?.parentName,
    personalInfo?.coachNotes,
    studentDisplayName,
    goals?.examGoalType,
    goals?.targetSchool,
    analytics,
    completedWeeklyItems,
    totalWeeklyItems,
    completedTopics,
    nextMeetingDate,
    nextMeetingFocus,
  ]);

  const effectiveWaText = waDraftEdited ? customWaDraft : generatedWaText;

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(effectiveWaText);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const handleOpenWhatsApp = () => {
    const phone = normalizePhoneForWa(personalInfo?.parentPhone);
    const encoded = encodeURIComponent(effectiveWaText);
    const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Theme tokens
  const surfaceBg = isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff';
  const cardBg = isDark ? 'rgba(30, 41, 59, 0.78)' : '#f8fafc';
  const borderCol = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const lastMeeting = Array.isArray(meetings) && meetings.length > 0 ? meetings[0] : null;

  const timerPct = Math.round((secondsLeft / SESSION_DURATION_SEC) * 100);
  const timerColor = secondsLeft === 0 ? '#ef4444' : secondsLeft <= 180 ? '#f59e0b' : '#10b981';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontFamily: "'Outfit', system-ui, sans-serif" }}>
      {/* ── TOP SESSION CONTROL BAR ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.9rem 1.15rem',
          borderRadius: '1rem',
          background: isDark
            ? 'linear-gradient(135deg, rgba(124,58,237,0.18), rgba(14,165,233,0.12))'
            : 'linear-gradient(135deg, #f5f3ff, #eff6ff)',
          border: `1.5px solid ${isDark ? 'rgba(139,92,246,0.35)' : '#ddd6fe'}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 6px 16px rgba(124,58,237,0.3)',
              flexShrink: 0,
            }}
          >
            <Sparkles size={19} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 900, fontSize: '1.02rem', color: textMain }}>
                15 Dakikalık Seans Masası
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: isDark ? 'rgba(124,58,237,0.25)' : '#ede9fe',
                  color: isDark ? '#c4b5fd' : '#6d28d9',
                }}
              >
                {studentDisplayName}
              </span>
              {goals?.examGoalType && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: isDark ? 'rgba(14,165,233,0.2)' : '#e0f2fe',
                    color: isDark ? '#7dd3fc' : '#0369a1',
                  }}
                >
                  🎯 {goals.examGoalType}
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.76rem', color: textMuted, fontWeight: 600, marginTop: 2 }}>
              Sol: Durum &amp; Eksikler • Orta: Hızlı Program &amp; Kitap Dağıtımı • Sağ: Koç Notu &amp; 1-Tık Veli Raporu
            </div>
          </div>
        </div>

        {/* 15:00 Timer + Quick Save */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '0.4rem 0.7rem',
              borderRadius: 12,
              background: surfaceBg,
              border: `1.5px solid ${timerRunning ? timerColor : borderCol}`,
            }}
          >
            <Clock size={15} color={timerColor} />
            <span
              style={{
                fontWeight: 900,
                fontSize: '0.92rem',
                fontVariantNumeric: 'tabular-nums',
                color: textMain,
                minWidth: 48,
              }}
              title={`Kalan süre oranı: %${timerPct}`}
            >
              {formatTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                border: 'none',
                background: timerRunning ? '#f59e0b' : '#10b981',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title={timerRunning ? 'Duraklat' : '15 Dakikayı Başlat'}
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(SESSION_DURATION_SEC);
              }}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                border: `1px solid ${borderCol}`,
                background: 'transparent',
                color: textMuted,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Sayacı Sıfırla (15:00)"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenReportModal}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: 11,
              border: `1.5px solid ${borderCol}`,
              background: surfaceBg,
              color: textMain,
              fontWeight: 800,
              fontSize: '0.78rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <FileText size={15} color="#6366f1" /> Veli Karnesi (PDF)
          </button>

          <button
            type="button"
            onClick={() => onSaveProfile && onSaveProfile()}
            style={{
              padding: '0.5rem 0.95rem',
              borderRadius: 11,
              border: 'none',
              background: saved
                ? 'linear-gradient(135deg, #10b981, #059669)'
                : 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              color: 'white',
              fontWeight: 900,
              fontSize: '0.79rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 4px 12px rgba(124,58,237,0.28)',
            }}
          >
            {saved ? <><CheckCircle2 size={15} /> Kaydedildi</> : <><Save size={15} /> Seansı Kaydet</>}
          </button>
        </div>
      </div>

      {/* ── SUBVIEW SWITCHER (Only shown when not controlled by parent tabs) ── */}
      {!controlledSubView && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setDeskSubView('session')}
          style={{
            padding: '0.48rem 0.95rem',
            borderRadius: 11,
            border: deskSubView === 'session' ? 'none' : `1.5px solid ${borderCol}`,
            background: deskSubView === 'session'
              ? 'linear-gradient(135deg, #4f46e5, #7c3aed)'
              : surfaceBg,
            color: deskSubView === 'session' ? '#ffffff' : textMain,
            fontWeight: 900,
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          ⚡ 15 Dk Seans Masası
        </button>

        <button
          type="button"
          onClick={() => setDeskSubView('kids')}
          style={{
            padding: '0.48rem 0.95rem',
            borderRadius: 11,
            border: deskSubView === 'kids' ? 'none' : `1.5px solid ${pendingRewardReqCount > 0 ? '#f59e0b' : borderCol}`,
            background: deskSubView === 'kids'
              ? 'linear-gradient(135deg, #ec4899, #f59e0b)'
              : surfaceBg,
            color: deskSubView === 'kids' ? '#ffffff' : textMain,
            fontWeight: 900,
            fontSize: '0.8rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>🌟 Rutin, Sade Mod &amp; Ödül Dükkanı</span>
          {pendingRewardReqCount > 0 && (
            <span
              style={{
                background: '#f59e0b',
                color: '#0f172a',
                fontSize: '0.68rem',
                fontWeight: 900,
                padding: '1px 7px',
                borderRadius: 99,
              }}
            >
              {pendingRewardReqCount} Talep!
            </span>
          )}
        </button>
      </div>
      )}

      {deskSubView === 'kids' ? (
        <CoachKidsRoutinePanel
          studentId={studentId}
          studentName={studentDisplayName}
          isDark={isDark}
          isMobile={isMobile}
          existingProfile={existingProfile}
          habits={habits}
          setHabits={setHabits}
          onSaveProfile={onSaveProfile}
        />
      ) : (
      /* ── 3-COLUMN COCKPIT GRID ── */
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'minmax(270px, 1fr) minmax(360px, 1.35fr) minmax(280px, 1.05fr)',
          gap: '1rem',
          alignItems: 'start',
        }}
      >
        {/* ══════════════════════════════════════════════════
            COLUMN 1: DURUM, RİSK & EKSİKLER (TEŞHİS)
           ══════════════════════════════════════════════════ */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.9rem', color: textMain }}>
              <TrendingUp size={17} color="#6366f1" />
              <span>1. Durum &amp; Eksik Teşhisi</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('soruanaliz')}
              style={{
                background: 'none',
                border: 'none',
                color: '#6366f1',
                fontWeight: 800,
                fontSize: '0.73rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              Analiz <ArrowUpRight size={13} />
            </button>
          </div>

          {/* 4 Metric Tiles */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.7rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>HAFTALIK PROGRAM</div>
              <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#7c3aed', marginTop: 2 }}>
                %{analytics.programPct}
              </div>
              <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>
                {completedWeeklyItems}/{totalWeeklyItems} görev
              </div>
            </div>

            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.7rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>ÇÖZÜLEN SORU</div>
              <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#0ea5e9', marginTop: 2 }}>
                {analytics.totalSolvedAll}
              </div>
              <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>
                {analytics.hwAccuracy !== null ? `%${analytics.hwAccuracy} isabet` : `${dailyLogs.length} günlük kayıt`}
              </div>
            </div>

            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.7rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>KONU TAMAMLAMA</div>
              <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#10b981', marginTop: 2 }}>
                {completedTopics}
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: textMuted }}>/{analytics.totalPoolTopics}</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>Konu Havuzu</div>
            </div>

            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.7rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textMuted }}>DENEME ORT.</div>
              <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#f59e0b', marginTop: 2 }}>
                {analytics.avgNet !== null ? analytics.avgNet : '—'}
              </div>
              <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>
                {analytics.trialsCount} deneme
              </div>
            </div>
          </div>

          {/* Risk & Weak Subject Alerts */}
          <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.75rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 900, color: textMain, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertTriangle size={14} color="#f59e0b" /> Risk &amp; Eksik Sinyalleri
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {analytics.weakSubjects.map((w) => (
                <div
                  key={w.name}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '0.42rem 0.6rem',
                    borderRadius: 8,
                    background: isDark ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                    color: isDark ? '#fca5a5' : '#b91c1c',
                    border: `1px solid ${isDark ? 'rgba(239,68,68,0.28)' : '#fecaca'}`,
                  }}
                >
                  ⚠️ <b>{w.name}</b> başarı oranı %{w.pct} ({w.total} soru) — ek tekrar önerilir
                </div>
              ))}

              {analytics.pendingProgramItems > 0 && (
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '0.42rem 0.6rem',
                    borderRadius: 8,
                    background: isDark ? 'rgba(245,158,11,0.14)' : '#fffbeb',
                    color: isDark ? '#fcd34d' : '#b45309',
                    border: `1px solid ${isDark ? 'rgba(245,158,11,0.28)' : '#fde68a'}`,
                  }}
                >
                  ⏳ Bu haftaki programda <b>{analytics.pendingProgramItems}</b> tamamlanmamış görev var
                </div>
              )}

              {analytics.openErrorsCount > 0 && (
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '0.42rem 0.6rem',
                    borderRadius: 8,
                    background: isDark ? 'rgba(99,102,241,0.14)' : '#eef2ff',
                    color: isDark ? '#a5b4fc' : '#4338ca',
                    border: `1px solid ${isDark ? 'rgba(99,102,241,0.28)' : '#c7d2fe'}`,
                  }}
                >
                  📕 Hata defterinde <b>{analytics.openErrorsCount}</b> kayıt bulunuyor
                </div>
              )}

              {analytics.weakSubjects.length === 0 && analytics.pendingProgramItems === 0 && analytics.openErrorsCount === 0 && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.45rem 0.6rem',
                    borderRadius: 8,
                    background: isDark ? 'rgba(16,185,129,0.14)' : '#ecfdf5',
                    color: isDark ? '#6ee7b7' : '#047857',
                  }}
                >
                  ✅ Kritik bir eksik görünmüyor, tempo dengeli!
                </div>
              )}
            </div>
          </div>

          {/* Numeric Goals Quick Bump */}
          {(goals?.counterGoals || []).length > 0 && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Target size={14} color="#7c3aed" /> Sayısal Hedefler (Hızlı İşle)
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab && onNavigateTab('hedefler')}
                  style={{ background: 'none', border: 'none', color: '#7c3aed', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  Tümü →
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(goals.counterGoals || []).slice(0, 3).map((g) => {
                  const pct = g.target > 0 ? Math.min(100, Math.round(((g.current || 0) / g.target) * 100)) : 0;
                  return (
                    <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
                        <span style={{ fontWeight: 800, color: textMain }}>{g.title}</span>
                        <span style={{ fontWeight: 800, color: '#7c3aed' }}>
                          {g.current || 0}/{g.target} {g.unit}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, borderRadius: 99, background: isDark ? 'rgba(148,163,184,0.18)' : '#e2e8f0', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #7c3aed, #0ea5e9)', borderRadius: 99 }} />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickBumpCounter(g.id, 10)}
                          style={{
                            fontSize: '0.67rem',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: 6,
                            border: `1px solid ${borderCol}`,
                            background: surfaceBg,
                            color: textMain,
                            cursor: 'pointer',
                          }}
                        >
                          +10
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Today Habits Quick Check */}
          {(habits || []).length > 0 && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Award size={14} color="#10b981" /> Bugün ({todayKey}) Alışkanlıklar
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab && onNavigateTab('aliskanlik')}
                  style={{ background: 'none', border: 'none', color: '#10b981', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  Takvim →
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(habits || []).map((h) => {
                  const done = !!h.days?.[todayKey];
                  return (
                    <button
                      type="button"
                      key={h.id}
                      onClick={() => handleToggleTodayHabit(h.id)}
                      style={{
                        padding: '0.32rem 0.65rem',
                        borderRadius: 99,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        border: done
                          ? '1.5px solid #10b981'
                          : `1px solid ${borderCol}`,
                        background: done
                          ? (isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7')
                          : surfaceBg,
                        color: done
                          ? (isDark ? '#6ee7b7' : '#047857')
                          : textMuted,
                      }}
                    >
                      {done && <Check size={12} strokeWidth={3} />}
                      {h.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════
            COLUMN 2: HIZLI PROGRAM & OTOMATİK KİTAP DAĞITIMI
           ══════════════════════════════════════════════════ */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.9rem', color: textMain }}>
              <Calendar size={17} color="#0ea5e9" />
              <span>2. Hızlı Program &amp; Kitap Yayılımı</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('konumerkezi')}
              style={{
                background: 'none',
                border: 'none',
                color: '#0ea5e9',
                fontWeight: 800,
                fontSize: '0.73rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              Tam Program Merkezi <ChevronRight size={14} />
            </button>
          </div>

          {/* 3 Power Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setShowAddTaskModal(true)}
              style={{
                padding: '0.6rem 0.5rem',
                borderRadius: 11,
                border: 'none',
                background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                boxShadow: '0 4px 12px rgba(99,102,241,0.25)',
              }}
            >
              <Plus size={15} /> Görev Ekle
            </button>

            <button
              type="button"
              onClick={() => setShowTemplatesModal(true)}
              style={{
                padding: '0.6rem 0.5rem',
                borderRadius: 11,
                border: `1.5px solid ${isDark ? 'rgba(139,92,246,0.4)' : '#c4b5fd'}`,
                background: isDark ? 'rgba(139,92,246,0.16)' : '#f5f3ff',
                color: isDark ? '#ddd6fe' : '#6d28d9',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <Layers size={15} /> Şablonlar
            </button>

            <button
              type="button"
              onClick={() => setShowBookModal(true)}
              style={{
                padding: '0.6rem 0.5rem',
                borderRadius: 11,
                border: `1.5px solid ${isDark ? 'rgba(16,185,129,0.4)' : '#6ee7b7'}`,
                background: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
                color: isDark ? '#6ee7b7' : '#047857',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <BookOpen size={15} /> Kitap Dağıt
            </button>
          </div>

          {/* 7-Day Selector + All Week Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {normalizedWeek.map((d) => {
              const isSelected = !showAllDays && selectedDay === d.key;
              const isToday = d.key === todayKey;
              const count = d.items.length;
              const doneCount = d.items.filter((i) => i.done).length;
              return (
                <button
                  type="button"
                  key={d.key}
                  onClick={() => {
                    setShowAllDays(false);
                    setSelectedDay(d.key);
                  }}
                  style={{
                    flex: '1 1 0',
                    minWidth: 42,
                    padding: '0.45rem 0.25rem',
                    borderRadius: 10,
                    border: isSelected
                      ? '1.5px solid #6366f1'
                      : `1px solid ${isToday ? '#0ea5e9' : borderCol}`,
                    background: isSelected
                      ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                      : cardBg,
                    color: isSelected ? 'white' : textMain,
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 900 }}>
                    {d.short}
                    {isToday && !isSelected ? ' •' : ''}
                  </div>
                  <div
                    style={{
                      fontSize: '0.64rem',
                      fontWeight: 700,
                      opacity: isSelected ? 0.9 : 0.7,
                      marginTop: 1,
                    }}
                  >
                    {doneCount}/{count}
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAllDays((s) => !s)}
              style={{
                padding: '0.52rem 0.65rem',
                borderRadius: 10,
                border: showAllDays ? '1.5px solid #0ea5e9' : `1px solid ${borderCol}`,
                background: showAllDays ? (isDark ? 'rgba(14,165,233,0.22)' : '#e0f2fe') : cardBg,
                color: showAllDays ? (isDark ? '#7dd3fc' : '#0369a1') : textMuted,
                fontWeight: 800,
                fontSize: '0.7rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {showAllDays ? 'Tek Gün' : 'Tüm Hafta'}
            </button>
          </div>

          {/* Task List Container */}
          <div
            style={{
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: 12,
              padding: '0.75rem',
              maxHeight: 420,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            {(showAllDays ? normalizedWeek : [activeDayObj]).map((dayBlock) => (
              <div key={dayBlock.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: 4,
                    borderBottom: `1px dashed ${borderCol}`,
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: textMain }}>
                    {dayBlock.long}
                    {dayBlock.key === todayKey && (
                      <span style={{ marginLeft: 6, fontSize: '0.66rem', color: '#0ea5e9', fontWeight: 800 }}>
                        (Bugün)
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay(dayBlock.key);
                      setShowAddTaskModal(true);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#6366f1',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <Plus size={13} /> Ekle
                  </button>
                </div>

                {dayBlock.items.length === 0 ? (
                  <div style={{ padding: '0.9rem 0.5rem', textAlign: 'center', fontSize: '0.75rem', color: textMuted, fontWeight: 600 }}>
                    Bu gün için planlı görev yok. Yukarıdan görev ekleyin veya kitap dağıtın.
                  </div>
                ) : (
                  dayBlock.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '0.55rem 0.7rem',
                        borderRadius: 10,
                        background: item.done
                          ? (isDark ? 'rgba(16,185,129,0.12)' : '#f0fdf4')
                          : surfaceBg,
                        border: item.done
                          ? `1px solid ${isDark ? 'rgba(16,185,129,0.3)' : '#bbf7d0'}`
                          : `1px solid ${borderCol}`,
                      }}
                    >
                      <div
                        onClick={() => handleToggleItem(dayBlock.key, item.id)}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', flex: 1, minWidth: 0 }}
                      >
                        <div
                          style={{
                            width: 19,
                            height: 19,
                            borderRadius: 6,
                            marginTop: 1,
                            background: item.done ? '#10b981' : 'transparent',
                            border: item.done ? 'none' : `2px solid ${isDark ? '#475569' : '#cbd5e1'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {item.done && <Check size={12} color="white" strokeWidth={3} />}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: 800,
                              color: item.done ? textMuted : textMain,
                              textDecoration: item.done ? 'line-through' : 'none',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.subject || item.bookName || 'Görev'}
                            {item.testName ? ` • ${item.testName}` : item.topic ? ` • ${item.topic}` : ''}
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2, fontSize: '0.68rem', color: textMuted, fontWeight: 700 }}>
                            {item.hours && <span>⏱️ {item.hours}</span>}
                            {item.questionCount && <span>📝 {item.questionCount} soru</span>}
                            {item.bookName && item.subject && <span>📚 {item.bookName}</span>}
                            {item.isRecurring !== false && <span>🔄 Haftalık</span>}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(dayBlock.key, item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: textMuted,
                          cursor: 'pointer',
                          padding: 4,
                          flexShrink: 0,
                        }}
                        title="Görevi Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>

          {/* Weekly Maintenance Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: textMuted }}>
              Toplam {totalWeeklyItems} görev • %{analytics.programPct} tamamlandı
            </span>
            {completedWeeklyItems > 0 && (
              <button
                type="button"
                onClick={handleResetWeeklyTicks}
                style={{
                  padding: '0.35rem 0.7rem',
                  borderRadius: 8,
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: textMain,
                  fontSize: '0.71rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <RefreshCw size={12} /> Yeni Hafta İçin Tikleri Temizle
              </button>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            COLUMN 3: KOÇ NOTU, GÖRÜŞME & WHATSAPP VELİ RAPORU
           ══════════════════════════════════════════════════ */}
        <div
          style={{
            background: surfaceBg,
            border: `1.5px solid ${borderCol}`,
            borderRadius: '1.15rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: '0.9rem', color: textMain }}>
              <MessageSquare size={17} color="#10b981" />
              <span>3. Koç Notu &amp; Veli Paylaşımı</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('kisiselbilgiler')}
              style={{
                background: 'none',
                border: 'none',
                color: '#10b981',
                fontWeight: 800,
                fontSize: '0.73rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              Profil &amp; Veli <ArrowUpRight size={13} />
            </button>
          </div>

          {/* Coach Note Box */}
          <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 900, color: textMain }}>
                📝 Koç Değerlendirme &amp; Seans Notu
              </span>
              {existingCoachingNote?.note && !personalInfo?.coachNotes && (
                <button
                  type="button"
                  onClick={() => setPersonalInfo && setPersonalInfo((p) => ({ ...p, coachNotes: existingCoachingNote.note }))}
                  style={{ fontSize: '0.68rem', fontWeight: 800, color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Önceki notu yükle
                </button>
              )}
            </div>

            {/* Quick Note Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {QUICK_NOTE_CHIPS.map((chip) => (
                <button
                  type="button"
                  key={chip.label}
                  onClick={() => {
                    if (!setPersonalInfo) return;
                    setPersonalInfo((p) => ({
                      ...p,
                      coachNotes: p.coachNotes?.trim() ? `${p.coachNotes.trim()}\n${chip.text}` : chip.text,
                    }));
                  }}
                  style={{
                    fontSize: '0.67rem',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: 99,
                    border: `1px solid ${borderCol}`,
                    background: surfaceBg,
                    color: textMain,
                    cursor: 'pointer',
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={personalInfo?.coachNotes || ''}
              onChange={(e) => setPersonalInfo && setPersonalInfo((p) => ({ ...p, coachNotes: e.target.value }))}
              placeholder="Öğrenciyle konuşulan ana kararlar, veliye iletilecek geri bildirim..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.7rem',
                borderRadius: 9,
                border: `1.5px solid ${borderCol}`,
                background: surfaceBg,
                color: textMain,
                fontSize: '0.78rem',
                fontFamily: 'inherit',
                resize: 'vertical',
                outline: 'none',
                lineHeight: 1.5,
              }}
            />

            <button
              type="button"
              onClick={handleSaveCoachNote}
              style={{
                padding: '0.48rem 0.75rem',
                borderRadius: 9,
                border: 'none',
                background: noteStatus === 'saved' ? '#10b981' : '#4f46e5',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {noteStatus === 'saved' ? <><Check size={14} /> Not Kaydedildi!</> : <><Save size={14} /> Notu Kaydet &amp; Öğrenciye Yansıt</>}
            </button>
          </div>

          {/* Next Session Logger */}
          <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: 12, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 900, color: textMain }}>
                🗓️ Görüşme Kaydı &amp; Sonraki Seans
              </span>
              {lastMeeting?.date && (
                <span style={{ fontSize: '0.67rem', fontWeight: 700, color: textMuted }}>
                  Son: {lastMeeting.date}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 6 }}>
              <input
                type="date"
                value={nextMeetingDate}
                onChange={(e) => setNextMeetingDate(e.target.value)}
                style={{
                  padding: '0.42rem 0.55rem',
                  borderRadius: 8,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: textMain,
                  fontSize: '0.74rem',
                  fontFamily: 'inherit',
                }}
                title="Sonraki görüşme tarihi"
              />
              <input
                type="text"
                value={nextMeetingFocus}
                onChange={(e) => setNextMeetingFocus(e.target.value)}
                placeholder="Sonraki seans odağı..."
                style={{
                  padding: '0.42rem 0.6rem',
                  borderRadius: 8,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: textMain,
                  fontSize: '0.74rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
            <button
              type="button"
              onClick={handleSaveMeeting}
              style={{
                padding: '0.42rem 0.7rem',
                borderRadius: 8,
                border: `1px solid ${borderCol}`,
                background: meetingSavedToast ? (isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7') : surfaceBg,
                color: meetingSavedToast ? '#10b981' : textMain,
                fontWeight: 800,
                fontSize: '0.73rem',
                cursor: 'pointer',
              }}
            >
              {meetingSavedToast ? '✓ Seans Görüşmesi Kaydedildi' : '📌 Görüşmeyi Geçmişe İşle'}
            </button>
          </div>

          {/* 1-Click WhatsApp Parent Report */}
          <div style={{ background: cardBg, border: `1.5px solid ${isDark ? 'rgba(16,185,129,0.32)' : '#a7f3d0'}`, borderRadius: 12, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 900, color: isDark ? '#6ee7b7' : '#047857' }}>
                📲 1-Tık WhatsApp Veli Raporu
              </span>
              {waDraftEdited && (
                <button
                  type="button"
                  onClick={() => {
                    setWaDraftEdited(false);
                    setCustomWaDraft('');
                  }}
                  style={{ fontSize: '0.67rem', fontWeight: 800, color: '#0ea5e9', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Otomatiğe Dön
                </button>
              )}
            </div>

            {!personalInfo?.parentPhone && (
              <div style={{ fontSize: '0.68rem', color: textMuted, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Phone size={11} /> Veli telefonu kayıtlı değil (kişi seçimi WhatsApp içinde yapılır).
              </div>
            )}

            <textarea
              rows={6}
              value={effectiveWaText}
              onChange={(e) => {
                setWaDraftEdited(true);
                setCustomWaDraft(e.target.value);
              }}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.65rem',
                borderRadius: 9,
                border: `1px solid ${borderCol}`,
                background: surfaceBg,
                color: textMain,
                fontSize: '0.73rem',
                fontFamily: 'inherit',
                resize: 'vertical',
                outline: 'none',
                lineHeight: 1.45,
              }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: 6 }}>
              <button
                type="button"
                onClick={handleCopyWa}
                style={{
                  padding: '0.5rem 0.6rem',
                  borderRadius: 9,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: copiedWa ? '#10b981' : textMain,
                  fontWeight: 800,
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                {copiedWa ? <><Check size={14} /> Kopyalandı</> : <><Copy size={14} /> Metni Kopyala</>}
              </button>

              <button
                type="button"
                onClick={handleOpenWhatsApp}
                style={{
                  padding: '0.5rem 0.65rem',
                  borderRadius: 9,
                  border: 'none',
                  background: 'linear-gradient(135deg, #16a34a, #059669)',
                  color: 'white',
                  fontWeight: 900,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  boxShadow: '0 4px 12px rgba(22,163,74,0.28)',
                }}
              >
                <Send size={14} /> WhatsApp&apos;ta Gönder
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ── MODALS ── */}
      {showAddTaskModal && (
        <AddTaskModal
          dayKey={selectedDay}
          onAdd={handleAddTaskFromModal}
          onClose={() => setShowAddTaskModal(false)}
          topicPool={topicPool}
          isDark={isDark}
        />
      )}

      <ProgramTemplatesModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        currentWeeklyProgram={normalizedWeek.map(({ key, items }) => ({ day: key, items }))}
        studentId={studentId}
        studentName={studentDisplayName}
        onApplyProgram={(nextWeekly) => applyWeeklyUpdate(nextWeekly, true)}
        isDark={isDark}
      />

      <BookDistributorWizardModal
        isOpen={showBookModal}
        onClose={() => setShowBookModal(false)}
        studentId={studentId}
        studentName={studentDisplayName}
        currentWeeklyProgram={normalizedWeek.map(({ key, items }) => ({ day: key, items }))}
        weekOffset={0}
        onApplyProgram={(nextWeekly) => applyWeeklyUpdate(nextWeekly, true)}
        isDark={isDark}
      />
    </div>
  );
}

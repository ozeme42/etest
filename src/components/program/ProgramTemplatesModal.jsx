import React, { useState, useMemo } from 'react';
import {
  X,
  Sparkles,
  Copy,
  Save,
  Trash2,
  Check,
  Calendar,
  Layers,
  Users,
  Plus,
  RotateCcw,
  ArrowRight,
  BookmarkCheck
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { useCoaching } from '../../context/CoachingContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const TEMPLATES_STORAGE_KEY = 'etest_coach_program_templates_v1';

const DAYS_LIST = [
  { key: 'Pzt', short: 'Pzt', long: 'Pazartesi' },
  { key: 'Sal', short: 'Sal', long: 'Salı' },
  { key: 'Çrş', short: 'Çrş', long: 'Çarşamba' },
  { key: 'Prş', short: 'Prş', long: 'Perşembe' },
  { key: 'Cum', short: 'Cum', long: 'Cuma' },
  { key: 'Cts', short: 'Cts', long: 'Cumartesi' },
  { key: 'Paz', short: 'Paz', long: 'Pazar' },
];

const uid = () => `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const BUILTIN_TEMPLATES = [
  {
    id: 'builtin_balanced',
    name: '⚖️ Dengeli Haftalık Tempo',
    badge: 'Önerilen',
    color: '#6366f1',
    desc: 'Hafta içi günde 2 ana branş, Cumartesi genel tekrar, Pazar kitap okuma.',
    program: [
      { day: 'Pzt', items: [
        { taskType: 'konu', subject: 'Matematik', topic: 'Konu Anlatımı & Örnek Çözümü', hours: '40 dk', questionCount: '' },
        { taskType: 'soru', subject: 'Türkçe', topic: 'Paragraf Pratiği', hours: '25 dk', questionCount: '20' },
      ]},
      { day: 'Sal', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Kazanım Soru Çözümü', hours: '40 dk', questionCount: '25' },
        { taskType: 'konu', subject: 'Fen Bilimleri', topic: 'Ünite Konu Çalışması', hours: '35 dk', questionCount: '' },
      ]},
      { day: 'Çrş', items: [
        { taskType: 'soru', subject: 'Fen Bilimleri', topic: 'Yeni Nesil Soru Çözümü', hours: '35 dk', questionCount: '20' },
        { taskType: 'konu', subject: 'Sosyal Bilgiler', topic: 'Konu Özeti & Not Çıkarma', hours: '30 dk', questionCount: '' },
      ]},
      { day: 'Prş', items: [
        { taskType: 'soru', subject: 'Türkçe', topic: 'Dil Bilgisi & Paragraf', hours: '35 dk', questionCount: '25' },
        { taskType: 'tekrar', subject: 'İngilizce', topic: 'Kelime & Kalıp Tekrarı', hours: '25 dk', questionCount: '15' },
      ]},
      { day: 'Cum', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Karma Problem Çözümü', hours: '45 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'Din Kültürü', topic: 'Konu Değerlendirme Testi', hours: '20 dk', questionCount: '15' },
      ]},
      { day: 'Cts', items: [
        { taskType: 'tekrar', subject: 'Matematik', topic: 'Haftalık Yanlış Soruların Tekrarı', hours: '40 dk', questionCount: '20' },
        { taskType: 'tekrar', subject: 'Fen Bilimleri', topic: 'Haftalık Hızlı Tekrar', hours: '30 dk', questionCount: '15' },
      ]},
      { day: 'Paz', items: [
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Serbest Okuma Kitabı', pageCount: '30 Sayfa', hours: '35 dk', topic: 'Hafta Sonu Okuma Rutini' },
      ]},
    ]
  },
  {
    id: 'builtin_exam_camp',
    name: '🔥 Yoğun Sınav & Deneme Kampı',
    badge: 'Yüksek Tempo',
    color: '#ef4444',
    desc: 'Her gün yüksek soru hedefi + Cumartesi tam deneme + Pazar yanlış analizi.',
    program: [
      { day: 'Pzt', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Zor / Yeni Nesil Testler', hours: '50 dk', questionCount: '35' },
        { taskType: 'soru', subject: 'Türkçe', topic: 'Süreli Paragraf Kampı', hours: '30 dk', questionCount: '25' },
      ]},
      { day: 'Sal', items: [
        { taskType: 'soru', subject: 'Fen Bilimleri', topic: 'Deney & Analiz Soruları', hours: '45 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'Sosyal Bilgiler', topic: 'Harita & Yorum Testi', hours: '30 dk', questionCount: '25' },
      ]},
      { day: 'Çrş', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Problem & Mantık Muhakeme', hours: '50 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'İngilizce', topic: 'Okuma & Diyalog Testi', hours: '25 dk', questionCount: '20' },
      ]},
      { day: 'Prş', items: [
        { taskType: 'soru', subject: 'Türkçe', topic: 'Sözel Mantık & Paragraf', hours: '40 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'Fen Bilimleri', topic: 'Hız Testi', hours: '35 dk', questionCount: '25' },
      ]},
      { day: 'Cum', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Branş Denemesi', hours: '45 dk', questionCount: '20' },
        { taskType: 'tekrar', subject: 'Din Kültürü', topic: 'Kavram Tekrarı', hours: '25 dk', questionCount: '20' },
      ]},
      { day: 'Cts', items: [
        { taskType: 'deneme', subject: 'Deneme', topic: 'Tam Süreli Genel Deneme Sınavı', hours: '135 dk', questionCount: '90' },
      ]},
      { day: 'Paz', items: [
        { taskType: 'tekrar', subject: 'Matematik', topic: 'Deneme Yanlışları Çözüm & Analiz', hours: '60 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '25 Sayfa', hours: '30 dk', topic: 'Zihin Dinlendirme Okuması' },
      ]},
    ]
  },
  {
    id: 'builtin_reading_focus',
    name: '📖 Paragraf, Problem & Okuma Rutini',
    badge: 'Alışkanlık',
    color: '#ec4899',
    desc: 'Her güne düzenli kitap okuma + paragraf + problem ekleyerek temel hızı artırır.',
    program: [
      { day: 'Pzt', items: [
        { taskType: 'soru', subject: 'Türkçe', topic: 'Günün 20 Paragrafı', hours: '25 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '20 Sayfa', hours: '25 dk', topic: 'Günlük Okuma' },
      ]},
      { day: 'Sal', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Günün 15 Problemi', hours: '30 dk', questionCount: '15' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '20 Sayfa', hours: '25 dk', topic: 'Günlük Okuma' },
      ]},
      { day: 'Çrş', items: [
        { taskType: 'soru', subject: 'Türkçe', topic: 'Günün 20 Paragrafı', hours: '25 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '20 Sayfa', hours: '25 dk', topic: 'Günlük Okuma' },
      ]},
      { day: 'Prş', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Günün 15 Problemi', hours: '30 dk', questionCount: '15' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '20 Sayfa', hours: '25 dk', topic: 'Günlük Okuma' },
      ]},
      { day: 'Cum', items: [
        { taskType: 'soru', subject: 'Türkçe', topic: 'Günün 20 Paragrafı', hours: '25 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '20 Sayfa', hours: '25 dk', topic: 'Günlük Okuma' },
      ]},
      { day: 'Cts', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Haftalık Problem Tekrarı', hours: '35 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '30 Sayfa', hours: '35 dk', topic: 'Hafta Sonu Okuması' },
      ]},
      { day: 'Paz', items: [
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '30 Sayfa', hours: '35 dk', topic: 'Hafta Sonu Okuması' },
      ]},
    ]
  },
  {
    id: 'builtin_weekend_boost',
    name: '🚀 Hafta Sonu Eksik Kapatma',
    badge: 'Telafi Odaklı',
    color: '#10b981',
    desc: 'Hafta içi okul yoğunluğu olan öğrenciler için Cuma–Pazar ağırlıklı program.',
    program: [
      { day: 'Pzt', items: [{ taskType: 'tekrar', subject: 'Matematik', topic: 'Okul Dersi Günübirlik Tekrar', hours: '25 dk', questionCount: '10' }] },
      { day: 'Sal', items: [{ taskType: 'tekrar', subject: 'Fen Bilimleri', topic: 'Günübirlik Konu Tekrarı', hours: '25 dk', questionCount: '10' }] },
      { day: 'Çrş', items: [{ taskType: 'soru', subject: 'Türkçe', topic: 'Hızlı Paragraf Etüdü', hours: '25 dk', questionCount: '20' }] },
      { day: 'Prş', items: [{ taskType: 'tekrar', subject: 'İngilizce', topic: 'Ünite Kelime Tekrarı', hours: '20 dk', questionCount: '15' }] },
      { day: 'Cum', items: [
        { taskType: 'soru', subject: 'Matematik', topic: 'Haftalık Biriken Konu Testi', hours: '45 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'Türkçe', topic: 'Konu Değerlendirme', hours: '30 dk', questionCount: '20' },
      ]},
      { day: 'Cts', items: [
        { taskType: 'soru', subject: 'Fen Bilimleri', topic: 'Kapsamlı Soru Çözümü', hours: '45 dk', questionCount: '30' },
        { taskType: 'soru', subject: 'Sosyal Bilgiler', topic: 'Ünite Testleri', hours: '35 dk', questionCount: '25' },
        { taskType: 'tekrar', subject: 'Matematik', topic: 'Zor Sorular Tekrarı', hours: '40 dk', questionCount: '20' },
      ]},
      { day: 'Paz', items: [
        { taskType: 'soru', subject: 'Din Kültürü', topic: 'Ünite Pekiştirme', hours: '25 dk', questionCount: '20' },
        { taskType: 'okuma', subject: 'Kitap Okuma', bookName: 'Okuma Kitabı', pageCount: '30 Sayfa', hours: '30 dk', topic: 'Pazar Okuması' },
      ]},
    ]
  }
];

function summarizeProgram(progArray) {
  let taskCount = 0;
  let totalQuestions = 0;
  const subjects = new Set();
  (progArray || []).forEach(d => {
    (d.items || []).forEach(it => {
      if (!it) return;
      taskCount++;
      const q = parseInt(String(it.questionCount || it.targetQuestionCount || it.targetQuestion || 0), 10);
      if (!isNaN(q) && q > 0) totalQuestions += q;
      if (it.subject) subjects.add(it.subject);
    });
  });
  return { taskCount, totalQuestions, subjects: Array.from(subjects) };
}

function loadCustomTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProgramTemplatesModal({
  isOpen,
  onClose,
  currentWeeklyProgram = [],
  studentName = 'Öğrenci',
  studentId = null,
  onApplyProgram, // (nextWeeklyArray, modeLabel) => void | Promise<void>
  isDark: propIsDark = null
}) {
  const { isDark: themeIsDark } = useTheme();
  const isDark = propIsDark !== null ? propIsDark : themeIsDark;
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { users = [] } = useUser() || {};
  const { getCoachingProfileForStudent } = useCoaching() || {};

  const [activeSubTab, setActiveSubTab] = useState('templates'); // 'templates' | 'clone' | 'save'
  const [applyMode, setApplyMode] = useState('merge'); // 'merge' | 'replace'
  const [customTemplates, setCustomTemplates] = useState(() => loadCustomTemplates());
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [savingTplMsg, setSavingTplMsg] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const normalizedCurrent = useMemo(() => {
    const map = {};
    DAYS_LIST.forEach(d => { map[d.key] = []; });
    if (Array.isArray(currentWeeklyProgram)) {
      currentWeeklyProgram.forEach(dObj => {
        if (dObj?.day && map[dObj.day]) {
          map[dObj.day] = Array.isArray(dObj.items) ? dObj.items : [];
        }
      });
    }
    return DAYS_LIST.map(d => ({ day: d.key, items: map[d.key] }));
  }, [currentWeeklyProgram]);

  const currentStats = useMemo(() => summarizeProgram(normalizedCurrent), [normalizedCurrent]);

  // Other students with existing weekly programs for cloning
  const cloneableStudents = useMemo(() => {
    const stList = (users || []).filter(u => u && u.role === 'student' && String(u.id) !== String(studentId));
    return stList.map(st => {
      const prof = typeof getCoachingProfileForStudent === 'function' ? getCoachingProfileForStudent(st.id) : null;
      const prog = Array.isArray(prof?.weeklyProgram) ? prof.weeklyProgram : [];
      const stats = summarizeProgram(prog);
      return {
        student: st,
        program: prog,
        ...stats
      };
    }).sort((a, b) => b.taskCount - a.taskCount);
  }, [users, studentId, getCoachingProfileForStudent]);

  if (!isOpen) return null;

  const cloneProgramItemsFresh = (sourceProg) => {
    const dayMap = {};
    DAYS_LIST.forEach(d => { dayMap[d.key] = []; });
    const todayYMD = new Date().toISOString().slice(0, 10);

    (sourceProg || []).forEach(dObj => {
      const targetDay = dObj?.day;
      if (!targetDay || !dayMap[targetDay]) return;
      (dObj.items || []).forEach(item => {
        if (!item) return;
        dayMap[targetDay].push({
          ...item,
          id: `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          done: false,
          completed: false,
          repeatType: item.repeatType || 'weekly',
          isRecurring: item.repeatType !== 'none',
          createdYMD: todayYMD
        });
      });
    });
    return DAYS_LIST.map(d => ({ day: d.key, items: dayMap[d.key] }));
  };

  const handleApplySourceProgram = async (sourceProg, label) => {
    if (!onApplyProgram || isApplying) return;
    setIsApplying(true);
    try {
      const freshSource = cloneProgramItemsFresh(sourceProg);
      let finalProg;
      if (applyMode === 'replace') {
        finalProg = freshSource;
      } else {
        // Merge onto existing week
        const mergedMap = {};
        DAYS_LIST.forEach(d => { mergedMap[d.key] = []; });
        normalizedCurrent.forEach(d => {
          mergedMap[d.day] = [...(d.items || [])];
        });
        freshSource.forEach(d => {
          mergedMap[d.day] = [...mergedMap[d.day], ...(d.items || [])];
        });
        finalProg = DAYS_LIST.map(d => ({ day: d.key, items: mergedMap[d.key] }));
      }
      await onApplyProgram(finalProg, label);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const handleSaveCurrentAsTemplate = (e) => {
    e.preventDefault();
    if (!newTplName.trim() || currentStats.taskCount === 0) return;
    const cleanProg = cloneProgramItemsFresh(normalizedCurrent);
    const newTemplate = {
      id: uid(),
      name: newTplName.trim(),
      desc: newTplDesc.trim() || `${studentName} programından kaydedildi (${currentStats.taskCount} görev).`,
      badge: 'Özel Şablon',
      color: '#a855f7',
      createdAt: new Date().toISOString(),
      program: cleanProg
    };
    const next = [newTemplate, ...customTemplates];
    setCustomTemplates(next);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setNewTplName('');
    setNewTplDesc('');
    setSavingTplMsg('✓ Şablon kaydedildi!');
    setTimeout(() => {
      setSavingTplMsg('');
      setActiveSubTab('templates');
    }, 1000);
  };

  const handleDeleteCustomTemplate = (tplId) => {
    if (!window.confirm('Bu kayıtlı şablonu silmek istediğinize emin misiniz?')) return;
    const next = customTemplates.filter(t => t.id !== tplId);
    setCustomTemplates(next);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const allTemplates = [...customTemplates, ...BUILTIN_TEMPLATES];
  const cardBg = isDark ? 'rgba(26, 30, 54, 0.85)' : '#ffffff';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const subColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: isDark ? 'rgba(3, 7, 18, 0.85)' : 'rgba(15, 23, 42, 0.68)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      zIndex: 99999,
      display: 'flex',
      alignItems: isMobile ? 'flex-end' : 'center',
      justifyContent: 'center',
      padding: isMobile ? 0 : '1rem'
    }}>
      <div style={{
        background: isDark ? 'linear-gradient(180deg, #131728 0%, #0d101d 100%)' : '#ffffff',
        borderRadius: isMobile ? '1.75rem 1.75rem 0 0' : '1.65rem',
        width: '100%',
        maxWidth: isMobile ? '100%' : 760,
        maxHeight: isMobile ? '93vh' : '90vh',
        border: isDark ? '1.5px solid rgba(168, 85, 247, 0.35)' : '1.5px solid #e2e8f0',
        boxShadow: '0 25px 70px rgba(0, 0, 0, 0.55)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        color: textColor
      }}>
        {/* Top Neon Hairline */}
        <div style={{ width: '100%', height: 3.5, background: 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)' }} />

        {/* Header */}
        <div style={{
          padding: isMobile ? '0.9rem 1.15rem' : '1.2rem 1.6rem',
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 14px rgba(168, 85, 247, 0.35)'
            }}>
              <Layers size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: isMobile ? '1.05rem' : '1.22rem', fontWeight: 900, fontFamily: "'Outfit', sans-serif" }}>
                Haftalık Program Şablonları &amp; Klonlama
              </h3>
              <span style={{ fontSize: '0.74rem', color: subColor, fontWeight: 650 }}>
                <strong>{studentName}</strong> için 1 tıkla hazır program uygula veya şablon kaydet
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 99,
              border: 'none',
              background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
              color: subColor,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Sub-Tabs & Apply Mode Selector */}
        <div style={{
          padding: isMobile ? '0.75rem 1.15rem' : '0.85rem 1.6rem',
          background: isDark ? 'rgba(0,0,0,0.22)' : '#f8fafc',
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #edf2f7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10
        }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'templates', label: `✨ Şablonlar (${allTemplates.length})` },
              { id: 'clone', label: `👥 Öğrenciden Kopyala` },
              { id: 'save', label: `💾 Şablon Kaydet` },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                style={{
                  padding: '0.42rem 0.85rem',
                  borderRadius: 10,
                  border: activeSubTab === tab.id ? '1.5px solid #8b5cf6' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1'),
                  background: activeSubTab === tab.id ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : (isDark ? 'rgba(255,255,255,0.05)' : '#ffffff'),
                  color: activeSubTab === tab.id ? '#ffffff' : subColor,
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeSubTab !== 'save' && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
              padding: 3,
              borderRadius: 10,
              border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1'
            }}>
              <button
                type="button"
                onClick={() => setApplyMode('merge')}
                style={{
                  padding: '0.3rem 0.65rem',
                  borderRadius: 8,
                  border: 'none',
                  background: applyMode === 'merge' ? '#10b981' : 'transparent',
                  color: applyMode === 'merge' ? '#ffffff' : subColor,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                ➕ Üstüne Ekle
              </button>
              <button
                type="button"
                onClick={() => setApplyMode('replace')}
                style={{
                  padding: '0.3rem 0.65rem',
                  borderRadius: 8,
                  border: 'none',
                  background: applyMode === 'replace' ? '#ef4444' : 'transparent',
                  color: applyMode === 'replace' ? '#ffffff' : subColor,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                🔄 Değiştir
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div style={{
          padding: isMobile ? '1rem 1.15rem 1.5rem' : '1.25rem 1.6rem',
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem'
        }}>
          {/* TAB 1: TEMPLATES */}
          {activeSubTab === 'templates' && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))',
              gap: '0.85rem'
            }}>
              {allTemplates.map(tpl => {
                const stats = summarizeProgram(tpl.program);
                const isCustom = !tpl.id.startsWith('builtin_');
                return (
                  <div
                    key={tpl.id}
                    style={{
                      background: cardBg,
                      borderRadius: 16,
                      border: isDark ? '1.5px solid rgba(255,255,255,0.09)' : '1.5px solid #e2e8f0',
                      borderTop: `3.5px solid ${tpl.color || '#6366f1'}`,
                      padding: '1rem 1.1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                        <span style={{
                          fontSize: '0.64rem',
                          fontWeight: 900,
                          padding: '2px 8px',
                          borderRadius: 99,
                          background: `${tpl.color || '#6366f1'}20`,
                          color: tpl.color || '#6366f1',
                          border: `1px solid ${tpl.color || '#6366f1'}40`
                        }}>
                          {tpl.badge || 'Şablon'}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomTemplate(tpl.id)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}
                            title="Şablonu Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <h4 style={{ margin: '4px 0', fontSize: '0.96rem', fontWeight: 900, fontFamily: "'Outfit', sans-serif" }}>
                        {tpl.name}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: subColor, lineHeight: 1.4 }}>
                        {tpl.desc}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: '0.7rem', fontWeight: 800 }}>
                        <span style={{ padding: '2px 7px', borderRadius: 6, background: isDark ? 'rgba(99,102,241,0.16)' : '#eef2ff', color: '#818cf8' }}>
                          📅 {stats.taskCount} Görev
                        </span>
                        {stats.totalQuestions > 0 && (
                          <span style={{ padding: '2px 7px', borderRadius: 6, background: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5', color: '#10b981' }}>
                            🎯 {stats.totalQuestions} Soru
                          </span>
                        )}
                        <span style={{ padding: '2px 7px', borderRadius: 6, background: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9', color: subColor }}>
                          📚 {stats.subjects.length} Branş
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={() => handleApplySourceProgram(tpl.program, tpl.name)}
                        style={{
                          width: '100%',
                          padding: '0.62rem',
                          borderRadius: 11,
                          border: 'none',
                          background: `linear-gradient(135deg, ${tpl.color || '#6366f1'}, #4f46e5)`,
                          color: '#ffffff',
                          fontWeight: 900,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          boxShadow: `0 4px 14px ${tpl.color || '#6366f1'}35`
                        }}
                      >
                        <Check size={15} strokeWidth={3} />
                        <span>{applyMode === 'replace' ? 'Bu Şablonla Değiştir' : 'Programa Ekle'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: CLONE FROM ANOTHER STUDENT */}
          {activeSubTab === 'clone' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {cloneableStudents.length === 0 ? (
                <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: subColor }}>
                  Kopyalanacak başka öğrenci kaydı bulunamadı.
                </div>
              ) : (
                cloneableStudents.map(entry => (
                  <div
                    key={entry.student.id}
                    style={{
                      background: cardBg,
                      borderRadius: 15,
                      border: isDark ? '1px solid rgba(255,255,255,0.09)' : '1.5px solid #e2e8f0',
                      padding: '0.85rem 1.1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 900, fontSize: '0.94rem' }}>{entry.student.name}</div>
                      <div style={{ fontSize: '0.74rem', color: subColor, marginTop: 2 }}>
                        {entry.taskCount > 0
                          ? `📅 ${entry.taskCount} Görev • 🎯 ${entry.totalQuestions} Soru (${entry.subjects.slice(0, 4).join(', ')})`
                          : 'Henüz kayıtlı haftalık programı yok'}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={entry.taskCount === 0 || isApplying}
                      onClick={() => handleApplySourceProgram(entry.program, `${entry.student.name} Programı`)}
                      style={{
                        padding: '0.5rem 0.95rem',
                        borderRadius: 10,
                        border: 'none',
                        background: entry.taskCount > 0 ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : (isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'),
                        color: entry.taskCount > 0 ? '#ffffff' : subColor,
                        fontWeight: 900,
                        fontSize: '0.78rem',
                        cursor: entry.taskCount > 0 ? 'pointer' : 'not-allowed',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                    >
                      <Copy size={14} />
                      <span>Kopyala &amp; Uygula</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: SAVE CURRENT AS TEMPLATE */}
          {activeSubTab === 'save' && (
            <form onSubmit={handleSaveCurrentAsTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                padding: '1rem 1.15rem',
                borderRadius: 15,
                background: isDark ? 'rgba(99, 102, 241, 0.1)' : '#eef2ff',
                border: '1px solid rgba(99, 102, 241, 0.3)'
              }}>
                <div style={{ fontWeight: 900, fontSize: '0.88rem', color: '#818cf8' }}>
                  📌 Kaydedilecek Mevcut Program Özeti ({studentName})
                </div>
                <div style={{ fontSize: '0.78rem', color: subColor, marginTop: 4 }}>
                  Toplam <strong>{currentStats.taskCount} görev</strong>, <strong>{currentStats.totalQuestions} soru hedefi</strong> ({currentStats.subjects.join(', ') || 'Genel'}). Tamamlanma durumları otomatik sıfırlanarak temiz bir koçluk şablonu oluşturulur.
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 900, color: subColor, display: 'block', marginBottom: 5 }}>
                  ŞABLON ADI *
                </label>
                <input
                  value={newTplName}
                  onChange={e => setNewTplName(e.target.value)}
                  placeholder="Örn: 5. Sınıf LGS Başlangıç Programı"
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 12,
                    border: isDark ? '1.5px solid rgba(255,255,255,0.16)' : '1.5px solid #cbd5e1',
                    background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                    color: textColor,
                    fontSize: '0.9rem',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 900, color: subColor, display: 'block', marginBottom: 5 }}>
                  AÇIKLAMA (İSTEĞE BAĞLI)
                </label>
                <input
                  value={newTplDesc}
                  onChange={e => setNewTplDesc(e.target.value)}
                  placeholder="Örn: Hafta içi 2 ders + hafta sonu genel tekrar..."
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 12,
                    border: isDark ? '1.5px solid rgba(255,255,255,0.16)' : '1.5px solid #cbd5e1',
                    background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                    color: textColor,
                    fontSize: '0.9rem',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              {savingTplMsg && (
                <div style={{ color: '#10b981', fontWeight: 900, fontSize: '0.88rem' }}>{savingTplMsg}</div>
              )}

              <button
                type="submit"
                disabled={currentStats.taskCount === 0 || !newTplName.trim()}
                style={{
                  padding: '0.85rem',
                  borderRadius: 13,
                  border: 'none',
                  background: currentStats.taskCount > 0 && newTplName.trim()
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : (isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'),
                  color: currentStats.taskCount > 0 && newTplName.trim() ? '#ffffff' : subColor,
                  fontWeight: 900,
                  fontSize: '0.92rem',
                  cursor: currentStats.taskCount > 0 && newTplName.trim() ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7
                }}
              >
                <Save size={17} />
                <span>Şablon Kütüphaneme Kaydet</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Gamification Service
 * Scaled XP System (1/10th scale) with 35+ Comprehensive Badges & Achievements,
 * Fully Synchronized with Homeworks, Tracked Book Tests, Standalone Quizzes, and Mock Exams.
 */

import { computeStudentAnalyticsData } from '../utils/testResolver';

export const LEVEL_TIERS = [
  { level: 1, title: 'Acemi', minXp: 0, maxXp: 150, icon: '🥉', color: '#94a3b8', bgGradient: 'linear-gradient(135deg, #64748b, #475569)' },
  { level: 2, title: 'Çırak', minXp: 150, maxXp: 350, icon: '🔨', color: '#64748b', bgGradient: 'linear-gradient(135deg, #475569, #334155)' },
  { level: 3, title: 'Yolcu', minXp: 350, maxXp: 700, icon: '🧭', color: '#38bdf8', bgGradient: 'linear-gradient(135deg, #0284c7, #0369a1)' },
  { level: 4, title: 'Kaşif', minXp: 700, maxXp: 1200, icon: '🔭', color: '#34d399', bgGradient: 'linear-gradient(135deg, #059669, #047857)' },
  { level: 5, title: 'Muhafız', minXp: 1200, maxXp: 1900, icon: '🛡️', color: '#10b981', bgGradient: 'linear-gradient(135deg, #10b981, #047857)' },
  { level: 6, title: 'Savaşçı', minXp: 1900, maxXp: 2800, icon: '⚔️', color: '#fbbf24', bgGradient: 'linear-gradient(135deg, #d97706, #b45309)' },
  { level: 7, title: 'Şövalye', minXp: 2800, maxXp: 3900, icon: '🏇', color: '#f59e0b', bgGradient: 'linear-gradient(135deg, #f59e0b, #d97706)' },
  { level: 8, title: 'Usta', minXp: 3900, maxXp: 5200, icon: '🏹', color: '#fb7185', bgGradient: 'linear-gradient(135deg, #e11d48, #be123c)' },
  { level: 9, title: 'Üstat', minXp: 5200, maxXp: 6800, icon: '🔮', color: '#a78bfa', bgGradient: 'linear-gradient(135deg, #7c3aed, #5b21b6)' },
  { level: 10, title: 'Başkumandan', minXp: 6800, maxXp: 8800, icon: '🎖️', color: '#8b5cf6', bgGradient: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' },
  { level: 11, title: 'Efsane', minXp: 8800, maxXp: 11500, icon: '⚡', color: '#f43f5e', bgGradient: 'linear-gradient(135deg, #f43f5e, #e11d48)' },
  { level: 12, title: 'Bilge', minXp: 11500, maxXp: 15000, icon: '📜', color: '#06b6d4', bgGradient: 'linear-gradient(135deg, #0891b2, #0e7490)' },
  { level: 13, title: 'Kadim Hükümdar', minXp: 15000, maxXp: 20000, icon: '👑', color: '#eab308', bgGradient: 'linear-gradient(135deg, #eab308, #ca8a04)' },
  { level: 14, title: 'Evrenin Zirvesi', minXp: 20000, maxXp: 999999, icon: '🌌', color: '#ec4899', bgGradient: 'linear-gradient(135deg, #ec4899, #be185d)' }
];

export const XP_RULES_SUMMARY = [
  { key: 'correct', label: 'Doğru cevap', value: '+2 XP', detail: 'Çözdüğün her doğru soru başına' },
  { key: 'effort', label: 'Çaba puanı', value: '+0.5 XP', detail: 'Zor sorularda denediğin her yanlış soru başına' },
  { key: 'test', label: 'Test / ödev / deneme', value: '+10 XP', detail: 'Tamamladığın her değerlendirme için' },
  { key: 'accuracy', label: '%80+ ve %100 isabet', value: '+8 / +15 XP', detail: 'Yüksek doğruluk (%80+) ve tam isabet (%100) bonusu' },
  { key: 'roadmap', label: 'Konu Yol Haritası', value: '+20 XP', detail: 'Çalışıp tamamladığın her yol haritası konusu için' },
  { key: 'study_room', label: 'Çalışma Odası', value: '+15 / +20 XP', detail: 'Her Pomodoro (+15), ağaç (+10), saat (+20), hedef (+25)' },
  { key: 'streak', label: 'Günlük seri çarpanı', value: '1.05x – 1.25x', detail: 'Ardışık günler soru ve test puanını dengeli artırır' },
  { key: 'badges', label: 'Rozet ödülleri', value: '+5 – +45 XP', detail: 'Kilidini açtığın her başarım rozeti için' }
];

export const STREAK_TIERS = [
  { minDays: 30, title: 'Efsanevi Titanyum', icon: '👑', color: '#ec4899', multiplier: 1.25, dailyBonusXp: 30, desc: 'Soru ve testlere +%25 XP Çarpanı & +30 Günlük XP Bonusu' },
  { minDays: 14, title: 'Volkanik Seri', icon: '🌋', color: '#f43f5e', multiplier: 1.20, dailyBonusXp: 22, desc: 'Soru ve testlere +%20 XP Çarpanı & +22 Günlük XP Bonusu' },
  { minDays: 7,  title: 'Durdurulamaz Alev', icon: '⚡', color: '#8b5cf6', multiplier: 1.15, dailyBonusXp: 15, desc: 'Soru ve testlere +%15 XP Çarpanı & +15 Günlük XP Bonusu' },
  { minDays: 3,  title: 'Alev Başlangıcı', icon: '🔥', color: '#f59e0b', multiplier: 1.10, dailyBonusXp: 10, desc: 'Soru ve testlere +%10 XP Çarpanı & +10 Günlük XP Bonusu' },
  { minDays: 1,  title: 'Alev Kıvılcımı', icon: '✨', color: '#38bdf8', multiplier: 1.05, dailyBonusXp: 5, desc: 'Standart Günlük Seri (+5 XP & 1.05x Çarpan)' },
  { minDays: 0,  title: 'Henüz Seri Yok', icon: '❄️', color: '#94a3b8', multiplier: 1.0, dailyBonusXp: 0, desc: 'Seri başlatmak için bugün test çöz veya konu çalış!' }
];

export function getStreakTierInfo(dailyStreak, isTodaySolved = false) {
  const streak = Math.max(0, Number(dailyStreak) || 0);
  let activeTier = STREAK_TIERS[STREAK_TIERS.length - 1];
  let nextTier = null;

  for (let i = 0; i < STREAK_TIERS.length; i++) {
    if (streak >= STREAK_TIERS[i].minDays) {
      activeTier = STREAK_TIERS[i];
      nextTier = i > 0 ? STREAK_TIERS[i - 1] : null;
      break;
    }
  }

  const daysToNext = nextTier ? Math.max(0, nextTier.minDays - streak) : 0;
  const progressToNext = nextTier
    ? Math.min(100, Math.round(((streak - activeTier.minDays) / (nextTier.minDays - activeTier.minDays)) * 100))
    : 100;

  return {
    ...activeTier,
    streak,
    isTodaySolved,
    nextTier,
    daysToNext,
    progressToNext,
    statusText: isTodaySolved
      ? `🔥 Harika! Bugünkü serin korundu (+${activeTier.dailyBonusXp} XP / ${activeTier.multiplier}x Çarpan)`
      : streak > 0
        ? `⚠️ Serini kaybetmemek ve ${activeTier.multiplier}x çarpanını korumak için bugün 1 test çöz!`
        : `🚀 İlk serini başlatmak için bugün test çöz!`
  };
}

export function calculateCumulativeStreakBonus(streakDays) {
  let bonus = 0;
  for (let d = 1; d <= streakDays; d++) {
    if (d >= 30) bonus += 30;
    else if (d >= 14) bonus += 22;
    else if (d >= 7) bonus += 15;
    else if (d >= 3) bonus += 10;
    else bonus += 5;
  }
  return bonus;
}

export function normalizeCanonicalSubject(subjectName) {
  if (!subjectName || typeof subjectName !== 'string') return 'Genel';
  const lower = subjectName.toLowerCase().trim();
  if (lower.includes('matematik') || lower.includes('geometri')) return 'Matematik';
  if (lower.includes('fen') || lower.includes('fizik') || lower.includes('kimya') || lower.includes('biyoloji')) return 'Fen Bilimleri';
  if (lower.includes('türkçe') || lower.includes('turkce') || lower.includes('edebiyat') || lower.includes('paragraf') || lower.includes('dil bilgisi')) return 'Türkçe';
  if (lower.includes('sosyal') || lower.includes('inkılap') || lower.includes('tarih') || lower.includes('coğrafya') || lower.includes('felsefe')) return 'Sosyal & İnkılap';
  if (lower.includes('ingilizce') || lower.includes('english') || lower.includes('yabancı dil')) return 'İngilizce';
  if (lower.includes('din') || lower.includes('ahlak')) return 'Din Kültürü';
  return subjectName.trim();
}

export const BADGE_DEFINITIONS = [
  // ─── TEST & SINAV BAŞARILARI ───
  {
    id: 'first_step',
    title: 'İlk Adım',
    desc: 'İlk testini veya ödevini başarıyla tamamla.',
    icon: '🎯',
    category: 'test',
    xpReward: 5,
    check: (stats) => stats.totalSolvedTests >= 1,
    progress: (stats) => ({ current: Math.min(1, stats.totalSolvedTests), target: 1 })
  },
  {
    id: 'test_5',
    title: 'Isınma Turları',
    desc: 'Toplam 5 farklı test veya ödev tamamla.',
    icon: '🏃',
    category: 'test',
    xpReward: 8,
    check: (stats) => stats.totalSolvedTests >= 5,
    progress: (stats) => ({ current: Math.min(5, stats.totalSolvedTests), target: 5 })
  },
  {
    id: 'test_15',
    title: 'Sınav Maratoncusu',
    desc: 'Toplam 15 farklı test veya ödev tamamla.',
    icon: '🎽',
    category: 'test',
    xpReward: 15,
    check: (stats) => stats.totalSolvedTests >= 15,
    progress: (stats) => ({ current: Math.min(15, stats.totalSolvedTests), target: 15 })
  },
  {
    id: 'test_30',
    title: 'Sınav Şampiyonu',
    desc: 'Toplam 30 farklı test veya ödev tamamla.',
    icon: '🏆',
    category: 'test',
    xpReward: 25,
    check: (stats) => stats.totalSolvedTests >= 30,
    progress: (stats) => ({ current: Math.min(30, stats.totalSolvedTests), target: 30 })
  },
  {
    id: 'perfect_score',
    title: 'Keskin Nişancı',
    desc: 'Bir testte tüm soruları %100 doğru yap.',
    icon: '🎖️',
    category: 'accuracy',
    xpReward: 10,
    check: (stats) => stats.perfectTestsCount >= 1,
    progress: (stats) => ({ current: Math.min(1, stats.perfectTestsCount), target: 1 })
  },
  {
    id: 'perfect_3',
    title: 'Üçte Üç',
    desc: '3 farklı testte %100 tam doğru yap.',
    icon: '💎',
    category: 'accuracy',
    xpReward: 20,
    check: (stats) => stats.perfectTestsCount >= 3,
    progress: (stats) => ({ current: Math.min(3, stats.perfectTestsCount), target: 3 })
  },
  {
    id: 'high_accuracy',
    title: 'Usta Çözücü',
    desc: 'En az 5 testte %90 ve üzeri başarı elde et.',
    icon: '✨',
    category: 'accuracy',
    xpReward: 15,
    check: (stats) => stats.highAccuracyTests >= 5,
    progress: (stats) => ({ current: Math.min(5, stats.highAccuracyTests), target: 5 })
  },

  // ─── KİTAP TAKİBİ & ÖDEV BAŞARILARI ───
  {
    id: 'book_worm_1',
    title: 'Kitap Kurdu',
    desc: 'Kitap takibinden en az 3 kitap testi tamamla.',
    icon: '📚',
    category: 'test',
    xpReward: 10,
    check: (stats) => stats.bookTestsSolvedCount >= 3,
    progress: (stats) => ({ current: Math.min(3, stats.bookTestsSolvedCount), target: 3 })
  },
  {
    id: 'book_worm_2',
    title: 'Kitap Avcısı',
    desc: 'Kitap takibinden toplam 10 kitap testi tamamla.',
    icon: '📖',
    category: 'test',
    xpReward: 30,
    check: (stats) => stats.bookTestsSolvedCount >= 10,
    progress: (stats) => ({ current: Math.min(10, stats.bookTestsSolvedCount), target: 10 })
  },
  {
    id: 'book_worm_3',
    title: 'Kütüphane Fatihi',
    desc: 'Kitap takibinden toplam 25 kitap testi tamamla.',
    icon: '🏰',
    category: 'test',
    xpReward: 75,
    check: (stats) => stats.bookTestsSolvedCount >= 25,
    progress: (stats) => ({ current: Math.min(25, stats.bookTestsSolvedCount), target: 25 })
  },
  {
    id: 'hw_master_1',
    title: 'Ödev Sorumlusu',
    desc: 'Ödev modülünden en az 3 ödev tamamla.',
    icon: '📝',
    category: 'test',
    xpReward: 10,
    check: (stats) => stats.homeworksSolvedCount >= 3,
    progress: (stats) => ({ current: Math.min(3, stats.homeworksSolvedCount), target: 3 })
  },
  {
    id: 'hw_master_2',
    title: 'Ödev Şampiyonu',
    desc: 'Ödev modülünden toplam 10 ödev tamamla.',
    icon: '🎯',
    category: 'test',
    xpReward: 30,
    check: (stats) => stats.homeworksSolvedCount >= 10,
    progress: (stats) => ({ current: Math.min(10, stats.homeworksSolvedCount), target: 10 })
  },

  // ─── SORU SAYISI KİLOMETRE TAŞLARI ───
  {
    id: 'q_25',
    title: 'Soru Avcısı',
    desc: 'Tüm kaynaklardan toplam 25 soru çöz.',
    icon: '🏹',
    category: 'milestone',
    xpReward: 5,
    check: (stats) => stats.totalQuestionsSolved >= 25,
    progress: (stats) => ({ current: Math.min(25, stats.totalQuestionsSolved), target: 25 })
  },
  {
    id: 'q_50',
    title: 'Çırak Çözücü',
    desc: 'Toplam 50 soru çöz.',
    icon: '📜',
    category: 'milestone',
    xpReward: 10,
    check: (stats) => stats.totalQuestionsSolved >= 50,
    progress: (stats) => ({ current: Math.min(50, stats.totalQuestionsSolved), target: 50 })
  },
  {
    id: 'q_100',
    title: 'Yüzbaşı',
    desc: 'Toplam 100 soru çözerek ilk büyük barajı aş.',
    icon: '🛡️',
    category: 'milestone',
    xpReward: 25,
    check: (stats) => stats.totalQuestionsSolved >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.totalQuestionsSolved), target: 100 })
  },
  {
    id: 'q_250',
    title: 'Çelik İrade',
    desc: 'Toplam 250 soru çöz.',
    icon: '⚔️',
    category: 'milestone',
    xpReward: 60,
    check: (stats) => stats.totalQuestionsSolved >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.totalQuestionsSolved), target: 250 })
  },
  {
    id: 'q_500',
    title: 'Soru Canavarı',
    desc: 'Toplam 500 soru çöz.',
    icon: '👑',
    category: 'milestone',
    xpReward: 120,
    check: (stats) => stats.totalQuestionsSolved >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.totalQuestionsSolved), target: 500 })
  },
  {
    id: 'q_1000',
    title: 'Efsanevi Çözücü',
    desc: 'Toplam 1.000 soru çözerek efsaneler arasına gir.',
    icon: '🌟',
    category: 'milestone',
    xpReward: 250,
    check: (stats) => stats.totalQuestionsSolved >= 1000,
    progress: (stats) => ({ current: Math.min(1000, stats.totalQuestionsSolved), target: 1000 })
  },

  // ─── DERS ODAKLI UZMANLIKLAR (100 DOĞRUDAN BAŞLAYAN ZORLU KADEMELER) ───
  // MATEMATİK
  {
    id: 'math_apprentice',
    title: 'Matematik Çırağı',
    desc: 'Matematik dersinde toplam 100 doğru soruya ulaş.',
    icon: '📐',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['Matematik'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['Matematik'] || 0), target: 100 })
  },
  {
    id: 'math_explorer',
    title: 'Matematik Kaşifi',
    desc: 'Matematik dersinde toplam 250 doğru soruya ulaş.',
    icon: '📐',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['Matematik'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['Matematik'] || 0), target: 250 })
  },
  {
    id: 'math_wizard',
    title: 'Matematik Dehası',
    desc: 'Matematik dersinde toplam 500 doğru soruya ulaş.',
    icon: '🧮',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['Matematik'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['Matematik'] || 0), target: 500 })
  },
  {
    id: 'math_master',
    title: 'Matematik Üstadı',
    desc: 'Matematik dersinde toplam 1.000 doğru soruya ulaş.',
    icon: '👑',
    category: 'subject',
    xpReward: 250,
    check: (stats) => (stats.subjectCorrect?.['Matematik'] || 0) >= 1000,
    progress: (stats) => ({ current: Math.min(1000, stats.subjectCorrect?.['Matematik'] || 0), target: 1000 })
  },

  // FEN BİLİMLERİ
  {
    id: 'science_apprentice',
    title: 'Fen Çırağı',
    desc: 'Fen Bilimleri dersinde toplam 100 doğru soruya ulaş.',
    icon: '🔬',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['Fen Bilimleri'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['Fen Bilimleri'] || 0), target: 100 })
  },
  {
    id: 'science_explorer',
    title: 'Fen Kaşifi',
    desc: 'Fen Bilimleri dersinde toplam 250 doğru soruya ulaş.',
    icon: '🔬',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['Fen Bilimleri'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['Fen Bilimleri'] || 0), target: 250 })
  },
  {
    id: 'science_genius',
    title: 'Fen Bilgini',
    desc: 'Fen Bilimleri dersinde toplam 500 doğru soruya ulaş.',
    icon: '🧬',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['Fen Bilimleri'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['Fen Bilimleri'] || 0), target: 500 })
  },
  {
    id: 'science_master',
    title: 'Fen Üstadı',
    desc: 'Fen Bilimleri dersinde toplam 1.000 doğru soruya ulaş.',
    icon: '🧪',
    category: 'subject',
    xpReward: 250,
    check: (stats) => (stats.subjectCorrect?.['Fen Bilimleri'] || 0) >= 1000,
    progress: (stats) => ({ current: Math.min(1000, stats.subjectCorrect?.['Fen Bilimleri'] || 0), target: 1000 })
  },

  // TÜRKÇE
  {
    id: 'turkish_apprentice',
    title: 'Kelime Çırağı',
    desc: 'Türkçe dersinde toplam 100 doğru soruya ulaş.',
    icon: '📖',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['Türkçe'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['Türkçe'] || 0), target: 100 })
  },
  {
    id: 'turkish_explorer',
    title: 'Kelime Ustası',
    desc: 'Türkçe dersinde toplam 250 doğru soruya ulaş.',
    icon: '📖',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['Türkçe'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['Türkçe'] || 0), target: 250 })
  },
  {
    id: 'turkish_master',
    title: 'Türkçe Üstadı',
    desc: 'Türkçe dersinde toplam 500 doğru soruya ulaş.',
    icon: '✒️',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['Türkçe'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['Türkçe'] || 0), target: 500 })
  },
  {
    id: 'turkish_genius',
    title: 'Edebiyat Dehası',
    desc: 'Türkçe dersinde toplam 1.000 doğru soruya ulaş.',
    icon: '📜',
    category: 'subject',
    xpReward: 250,
    check: (stats) => (stats.subjectCorrect?.['Türkçe'] || 0) >= 1000,
    progress: (stats) => ({ current: Math.min(1000, stats.subjectCorrect?.['Türkçe'] || 0), target: 1000 })
  },

  // SOSYAL & İNKILAP TARİHİ
  {
    id: 'social_explorer',
    title: 'Tarih Kaşifi',
    desc: 'Sosyal Bilgiler / İnkılap Tarihi dersinde 100 doğruya ulaş.',
    icon: '🌍',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['Sosyal & İnkılap'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['Sosyal & İnkılap'] || 0), target: 100 })
  },
  {
    id: 'social_genius',
    title: 'Sosyal Bilgini',
    desc: 'Sosyal Bilgiler / İnkılap Tarihi dersinde 250 doğruya ulaş.',
    icon: '🏛️',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['Sosyal & İnkılap'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['Sosyal & İnkılap'] || 0), target: 250 })
  },
  {
    id: 'social_master',
    title: 'Tarih Üstadı',
    desc: 'Sosyal Bilgiler / İnkılap Tarihi dersinde 500 doğruya ulaş.',
    icon: '🗺️',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['Sosyal & İnkılap'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['Sosyal & İnkılap'] || 0), target: 500 })
  },

  // İNGİLİZCE
  {
    id: 'english_apprentice',
    title: 'Dil Çırağı',
    desc: 'İngilizce dersinde 100 doğru soruya ulaş.',
    icon: '💬',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['İngilizce'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['İngilizce'] || 0), target: 100 })
  },
  {
    id: 'english_pro',
    title: 'Global Dil',
    desc: 'İngilizce dersinde 250 doğru soruya ulaş.',
    icon: '🌐',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['İngilizce'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['İngilizce'] || 0), target: 250 })
  },
  {
    id: 'english_master',
    title: 'Dil Dehası',
    desc: 'İngilizce dersinde 500 doğru soruya ulaş.',
    icon: '🗣️',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['İngilizce'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['İngilizce'] || 0), target: 500 })
  },

  // DİN KÜLTÜRÜ
  {
    id: 'religion_apprentice',
    title: 'Ahlak Çırağı',
    desc: 'Din Kültürü dersinde 100 doğru soruya ulaş.',
    icon: '🕊️',
    category: 'subject',
    xpReward: 25,
    check: (stats) => (stats.subjectCorrect?.['Din Kültürü'] || 0) >= 100,
    progress: (stats) => ({ current: Math.min(100, stats.subjectCorrect?.['Din Kültürü'] || 0), target: 100 })
  },
  {
    id: 'religion_pro',
    title: 'Ahlak & Değerler',
    desc: 'Din Kültürü dersinde 250 doğru soruya ulaş.',
    icon: '✨',
    category: 'subject',
    xpReward: 60,
    check: (stats) => (stats.subjectCorrect?.['Din Kültürü'] || 0) >= 250,
    progress: (stats) => ({ current: Math.min(250, stats.subjectCorrect?.['Din Kültürü'] || 0), target: 250 })
  },
  {
    id: 'religion_master',
    title: 'Erdem Üstadı',
    desc: 'Din Kültürü dersinde 500 doğru soruya ulaş.',
    icon: '🌟',
    category: 'subject',
    xpReward: 120,
    check: (stats) => (stats.subjectCorrect?.['Din Kültürü'] || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.subjectCorrect?.['Din Kültürü'] || 0), target: 500 })
  },

  // ÇOK YÖNLÜ ZİHİN
  {
    id: 'multi_subject_master',
    title: 'Çok Yönlü Zihin',
    desc: 'En az 4 farklı dersten en az 50\'şer doğru soru çöz.',
    icon: '🌈',
    category: 'subject',
    xpReward: 80,
    check: (stats) => Object.values(stats.subjectCorrect || {}).filter(c => c >= 50).length >= 4,
    progress: (stats) => ({ current: Math.min(4, Object.values(stats.subjectCorrect || {}).filter(c => c >= 50).length), target: 4 })
  },
  // ─── GÜNLÜK SERİ & DİSİPLİN (STREAKS) ───
  {
    id: 'streak_3',
    title: 'Alev Başlangıcı',
    desc: '3 gün aralıksız her gün ders çalış / test çöz.',
    icon: '🔥',
    category: 'streak',
    xpReward: 20,
    check: (stats) => stats.dailyStreak >= 3,
    progress: (stats) => ({ current: Math.min(3, stats.dailyStreak), target: 3 })
  },
  {
    id: 'streak_7',
    title: 'Durdurulamaz Seri',
    desc: '7 gün üst üste kesintisiz çalışmayı sürdür.',
    icon: '⚡',
    category: 'streak',
    xpReward: 45,
    check: (stats) => stats.dailyStreak >= 7,
    progress: (stats) => ({ current: Math.min(7, stats.dailyStreak), target: 7 })
  },
  {
    id: 'streak_14',
    title: 'Alışkanlık Zaferi',
    desc: '14 gün üst üste her gün test çöz / çalış.',
    icon: '🌋',
    category: 'streak',
    xpReward: 80,
    check: (stats) => stats.dailyStreak >= 14,
    progress: (stats) => ({ current: Math.min(14, stats.dailyStreak), target: 14 })
  },
  {
    id: 'streak_30',
    title: 'Demir Disiplin',
    desc: '30 gün kesintisiz seri yaparak alışkanlığı taçlandır.',
    icon: '🛡️',
    category: 'streak',
    xpReward: 150,
    check: (stats) => stats.dailyStreak >= 30,
    progress: (stats) => ({ current: Math.min(30, stats.dailyStreak), target: 30 })
  },

  // ─── ÇALIŞMA ODASI & DERİN ODAKLANMA BAŞARILARI ───
  {
    id: 'pomodoro_1',
    title: 'İlk Odak',
    desc: 'Çalışma odasında ilk Pomodoro oturumunu tamamla.',
    icon: '⏱️',
    category: 'study',
    xpReward: 20,
    check: (stats) => (stats.pomodoroSessions || 0) >= 1,
    progress: (stats) => ({ current: Math.min(1, stats.pomodoroSessions || 0), target: 1 })
  },
  {
    id: 'pomodoro_5',
    title: 'Odaklanma Çırağı',
    desc: 'Çalışma odasında 5 Pomodoro oturumunu başarıyla bitir.',
    icon: '🧘',
    category: 'study',
    xpReward: 45,
    check: (stats) => (stats.pomodoroSessions || 0) >= 5,
    progress: (stats) => ({ current: Math.min(5, stats.pomodoroSessions || 0), target: 5 })
  },
  {
    id: 'pomodoro_15',
    title: 'Derin Odaklanma',
    desc: 'Çalışma odasında toplam 15 Pomodoro oturumuna ulaş.',
    icon: '🧠',
    category: 'study',
    xpReward: 90,
    check: (stats) => (stats.pomodoroSessions || 0) >= 15,
    progress: (stats) => ({ current: Math.min(15, stats.pomodoroSessions || 0), target: 15 })
  },
  {
    id: 'pomodoro_30',
    title: 'Zihin Akışı',
    desc: 'Toplam 30 Pomodoro oturumuna ulaşarak odaklanma ustası ol.',
    icon: '⚡',
    category: 'study',
    xpReward: 180,
    check: (stats) => (stats.pomodoroSessions || 0) >= 30,
    progress: (stats) => ({ current: Math.min(30, stats.pomodoroSessions || 0), target: 30 })
  },
  {
    id: 'tree_5',
    title: 'Orman Yetiştiricisi',
    desc: 'Çalışma odasında odaklanarak en az 5 ağaç dik.',
    icon: '🌲',
    category: 'study',
    xpReward: 30,
    check: (stats) => (stats.totalTreesPlanted || 0) >= 5,
    progress: (stats) => ({ current: Math.min(5, stats.totalTreesPlanted || 0), target: 5 })
  },
  {
    id: 'tree_20',
    title: 'Büyük Orman Koruyucusu',
    desc: 'Odaklanma ormanına toplam 20 ağaç kazandır.',
    icon: '🏞️',
    category: 'study',
    xpReward: 80,
    check: (stats) => (stats.totalTreesPlanted || 0) >= 20,
    progress: (stats) => ({ current: Math.min(20, stats.totalTreesPlanted || 0), target: 20 })
  },
  {
    id: 'tree_50',
    title: 'Efsanevi Vaha',
    desc: 'Odaklanma ormanına 50 ağaç dikerek efsanevi bir ekosistem kur.',
    icon: '🌴',
    category: 'study',
    xpReward: 200,
    check: (stats) => (stats.totalTreesPlanted || 0) >= 50,
    progress: (stats) => ({ current: Math.min(50, stats.totalTreesPlanted || 0), target: 50 })
  },
  {
    id: 'focus_time_120',
    title: 'Zaman Bükücü',
    desc: 'Çalışma odasında toplam 120 dakika saf odaklanma süresine ulaş.',
    icon: '⌛',
    category: 'study',
    xpReward: 40,
    check: (stats) => (stats.totalStudyMinutes || 0) >= 120,
    progress: (stats) => ({ current: Math.min(120, stats.totalStudyMinutes || 0), target: 120 })
  },
  {
    id: 'focus_time_500',
    title: 'Zamanın Efendisi',
    desc: 'Çalışma odasında 500 dakikadan fazla çalışma süresine ulaş.',
    icon: '🌌',
    category: 'study',
    xpReward: 150,
    check: (stats) => (stats.totalStudyMinutes || 0) >= 500,
    progress: (stats) => ({ current: Math.min(500, stats.totalStudyMinutes || 0), target: 500 })
  },
  {
    id: 'daily_goal_hero',
    title: 'Günün Fatihi',
    desc: 'Çalışma odasında günlük belirlediğin çalışma hedefini %100 tamamla.',
    icon: '🎯',
    category: 'study',
    xpReward: 35,
    check: (stats) => stats.dailyGoalAchieved === true,
    progress: (stats) => ({ current: stats.dailyGoalAchieved ? 1 : 0, target: 1 })
  },

  // ─── ÖZEL ZAMAN & DİSİPLİN BAŞARILARI ───
  {
    id: 'night_owl',
    title: 'Gece Kuşu',
    desc: 'Saat 22:00\'den sonra çalışma odasında veya testte odaklan.',
    icon: '🦉',
    category: 'special',
    xpReward: 25,
    check: (stats) => stats.hasNightTest === true,
    progress: (stats) => ({ current: stats.hasNightTest ? 1 : 0, target: 1 })
  },
  {
    id: 'early_bird',
    title: 'Erken Kalkan',
    desc: 'Sabah 08:30\'dan önce çalışma odasında güne odaklanarak başla.',
    icon: '🌅',
    category: 'special',
    xpReward: 25,
    check: (stats) => stats.hasEarlyTest === true,
    progress: (stats) => ({ current: stats.hasEarlyTest ? 1 : 0, target: 1 })
  },
  {
    id: 'weekend_warrior',
    title: 'Hafta Sonu Savaşçısı',
    desc: 'Hafta sonu (Cumartesi veya Pazar) çalışma odasında çalış veya test çöz.',
    icon: '🏕️',
    category: 'special',
    xpReward: 25,
    check: (stats) => stats.hasWeekendTest === true,
    progress: (stats) => ({ current: stats.hasWeekendTest ? 1 : 0, target: 1 })
  },
  {
    id: 'roadmap_first',
    title: 'Harita Kaşifi',
    desc: 'Konu Yol Haritasında ilk konunu çalışıp tamamla.',
    icon: '🗺️',
    category: 'study',
    xpReward: 15,
    check: (stats) => (stats.roadmapStudiedCount || 0) >= 1,
    progress: (stats) => ({ current: Math.min(1, stats.roadmapStudiedCount || 0), target: 1 })
  },
  {
    id: 'roadmap_10',
    title: 'Konu Ustası',
    desc: 'Konu Yol Haritasında toplam 10 konu çalışmasını tamamla.',
    icon: '🎓',
    category: 'study',
    xpReward: 35,
    check: (stats) => (stats.roadmapStudiedCount || 0) >= 10,
    progress: (stats) => ({ current: Math.min(10, stats.roadmapStudiedCount || 0), target: 10 })
  }];

export function getLevelInfo(xp) {
  const currentXp = Math.max(0, Math.round(Number(xp) || 0));
  let activeTier = LEVEL_TIERS[0];
  let nextTier = LEVEL_TIERS[1];

  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (currentXp >= LEVEL_TIERS[i].minXp) {
      activeTier = LEVEL_TIERS[i];
      nextTier = LEVEL_TIERS[i + 1] || null;
    }
  }

  const min = activeTier.minXp;
  const max = nextTier ? nextTier.minXp : (activeTier.minXp + 500);
  const span = max - min;
  const inTierXp = currentXp - min;
  const progressPercent = Math.min(100, Math.max(0, Math.round((inTierXp / span) * 100)));
  const remainingXp = Math.max(0, max - currentXp);

  return {
    ...activeTier,
    totalXp: currentXp,
    inTierXp,
    tierSpan: span,
    progressPercent,
    remainingXp,
    nextTierTitle: nextTier?.title || 'Zirve'
  };
}

function toTurkeyYMD(raw) {
  const dt = raw ? new Date(raw) : new Date();
  if (isNaN(dt.getTime())) return null;
  try {
    return dt.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
  } catch {
    return dt.toISOString().split('T')[0];
  }
}

function getCurrentWeekStartYmd(todayYmd) {
  const dt = new Date(`${todayYmd}T12:00:00`);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? 6 : day - 1;
  dt.setDate(dt.getDate() - diffToMon);
  return toTurkeyYMD(dt) || todayYmd;
}

export function computeStudentGamificationData({
  studentId,
  submissions = [],
  homeworks = [],
  books = [],
  bookTests = [],
  mockExams = [],
  studySessions = [],
  coachingProfile = null,
  resolvedAnalytics: precomputedAnalytics = null
}) {
  const sId = String(studentId || '');
  if (!sId) {
    return {
      xp: 0,
      todayXp: 0,
      weekXp: 0,
      xpBreakdown: [],
      levelInfo: getLevelInfo(0),
      streakTierInfo: getStreakTierInfo(0, false),
      stats: { totalSolvedTests: 0, totalCorrect: 0, totalQuestionsSolved: 0, dailyStreak: 0, roadmapStudiedCount: 0, subjectCorrect: {} },
      unlockedBadges: [],
      lockedBadges: BADGE_DEFINITIONS.map(b => ({ ...b, progress: { current: 0, target: 1 } }))
    };
  }

  let resolvedAnalytics = precomputedAnalytics || { generalTrialExams: [], otherHomeworkSubmissions: [] };
  if (!precomputedAnalytics) {
    try {
      resolvedAnalytics = computeStudentAnalyticsData({
        studentId: sId,
        submissions,
        homeworks,
        books,
        bookTests,
        studentMockExams: mockExams
      });
    } catch (err) {
      console.error('Error computing student analytics for gamification:', err);
    }
  }

  const allItems = [
    ...(resolvedAnalytics.generalTrialExams || []),
    ...(resolvedAnalytics.otherHomeworkSubmissions || [])
  ];

  const todayYmd = toTurkeyYMD(new Date());
  const weekStartYmd = getCurrentWeekStartYmd(todayYmd);

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalEmpty = 0;
  let totalSolvedTests = 0;
  let perfectTestsCount = 0;
  let highAccuracyTests = 0;
  let bookTestsSolvedCount = 0;
  let homeworksSolvedCount = 0;
  let hasNightTest = false;
  let hasEarlyTest = false;
  let hasWeekendTest = false;
  const subjectCorrect = {};
  const activeDates = new Set();

  let todayCorrect = 0;
  let todayWrong = 0;
  let todayTests = 0;
  let todayPerfectTests = 0;
  let todayHighAccTests = 0;

  let weekCorrect = 0;
  let weekWrong = 0;
  let weekTests = 0;
  let weekPerfectTests = 0;
  let weekHighAccTests = 0;

  allItems.forEach(item => {
    totalSolvedTests++;
    const correct = Number(item.correctCount ?? item.totalCorrect ?? 0);
    const wrong = Number(item.wrongCount ?? item.totalWrong ?? 0);
    const empty = Number(item.emptyCount ?? item.totalEmpty ?? 0);
    const totalQ = Number(item.totalQuestions || (correct + wrong + empty) || 1);

    totalCorrect += correct;
    totalWrong += wrong;
    totalEmpty += empty;

    const isBookItem = Boolean(
      item.isBookTest ||
      item.isExamBook ||
      item.parentBookId ||
      item.bookTestId ||
      item.sourceType === 'trackedBook' ||
      item.sourceType === 'book' ||
      (item.title && (item.title.toLowerCase().includes('kitap') || item.title.includes('›')))
    );
    if (isBookItem) bookTestsSolvedCount++;
    else homeworksSolvedCount++;

    const isPerfect = totalQ > 0 && correct === totalQ && wrong === 0;
    const isHighAcc = totalQ > 0 && (correct / totalQ) >= 0.8;
    if (isPerfect) perfectTestsCount++;
    if (isHighAcc) highAccuracyTests++;

    if (item.scores && typeof item.scores === 'object' && Object.keys(item.scores).length > 0) {
      Object.entries(item.scores).forEach(([subjKey, sc]) => {
        const c = Number(sc.d ?? sc.correct ?? 0);
        const canon = normalizeCanonicalSubject(subjKey);
        subjectCorrect[canon] = (subjectCorrect[canon] || 0) + c;
      });
    } else {
      const subj = item.subjectName || item.subject || 'Genel';
      const canon = normalizeCanonicalSubject(subj);
      subjectCorrect[canon] = (subjectCorrect[canon] || 0) + correct;
    }

    const rawDate = item.date || item.submittedAt || item.completedAt || item.createdAt;
    if (rawDate) {
      const dt = new Date(rawDate);
      if (!isNaN(dt.getTime())) {
        const ymd = toTurkeyYMD(dt);
        if (ymd) {
          activeDates.add(ymd);
          if (ymd === todayYmd) {
            todayCorrect += correct;
            todayWrong += wrong;
            todayTests += 1;
            if (isPerfect) todayPerfectTests += 1;
            if (isHighAcc) todayHighAccTests += 1;
          }
          if (ymd >= weekStartYmd && ymd <= todayYmd) {
            weekCorrect += correct;
            weekWrong += wrong;
            weekTests += 1;
            if (isPerfect) weekPerfectTests += 1;
            if (isHighAcc) weekHighAccTests += 1;
          }
        }

        const hours = dt.getHours();
        if (hours >= 22 || hours < 4) hasNightTest = true;
        if (hours >= 5 && hours <= 8) hasEarlyTest = true;

        const dayOfWeek = dt.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) hasWeekendTest = true;
      }
    }
  });

  // Konu Yol Haritası Tamamlanan Konular (localStorage + coachingProfile)
  const studiedTopicKeys = new Set();
  const topicMetaDates = {};
  const collectMeta = (metaObj) => {
    if (!metaObj || typeof metaObj !== 'object') return;
    Object.entries(metaObj).forEach(([k, val]) => {
      if (val && typeof val === 'object') {
        if (val.status === 'studied') studiedTopicKeys.add(k);
        if (val.studiedAt && !topicMetaDates[k]) topicMetaDates[k] = val.studiedAt;
      }
    });
  };
  const collectStatus = (statusObj) => {
    if (!statusObj || typeof statusObj !== 'object') return;
    Object.entries(statusObj).forEach(([k, v]) => {
      if (v === 'studied') studiedTopicKeys.add(k);
    });
  };

  if (coachingProfile) {
    collectStatus(coachingProfile.dersligTopicStatusMap);
    collectMeta(coachingProfile.dersligStudyMetaMap);
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const lsStatus = localStorage.getItem(`etest_derslig5_progress_${sId}`);
      if (lsStatus) collectStatus(JSON.parse(lsStatus));
    } catch {}
    try {
      const lsMeta = localStorage.getItem(`etest_curriculum_study_meta_${sId}`);
      if (lsMeta) collectMeta(JSON.parse(lsMeta));
    } catch {}
  }

  const roadmapStudiedCount = studiedTopicKeys.size;
  let todayRoadmapStudied = 0;
  let weekRoadmapStudied = 0;
  studiedTopicKeys.forEach((tk) => {
    const rawAt = topicMetaDates[tk];
    if (rawAt) {
      const ymd = toTurkeyYMD(rawAt);
      if (ymd) {
        activeDates.add(ymd);
        if (ymd === todayYmd) todayRoadmapStudied += 1;
        if (ymd >= weekStartYmd && ymd <= todayYmd) weekRoadmapStudied += 1;
      }
    }
  });

  // Çalışma Odası (Pomodoro & Odak)
  const studentSessions = (studySessions || []).filter(ss => String(ss.studentId || ss.userId || '') === sId);
  let totalStudyMinutes = 0;
  studentSessions.forEach(ss => {
    totalStudyMinutes += Number(ss.durationMinutes || ss.duration || 25);
    const d = ss.date || ss.createdAt;
    if (d) {
      const dt = new Date(d);
      if (!isNaN(dt.getTime())) {
        const ymd = toTurkeyYMD(dt);
        if (ymd) activeDates.add(ymd);
        if (dt.getDay() === 0 || dt.getDay() === 6) hasWeekendTest = true;
      }
    }
  });

  let localPomodoros = 0;
  let localStudyMinutes = 0;
  let localTreesPlanted = 0;
  let localGoalAchievedCount = 0;
  let todayPomodoros = 0;
  let todayStudyGoals = 0;
  let weekPomodoros = 0;
  let weekStudyGoals = 0;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('study_stats_')) {
          const val = JSON.parse(localStorage.getItem(key) || '{}');
          const pDone = Number(val.pomodorosDone || 0);
          const mins = Number(val.totalMinutes || 0);
          const goalDone = (val.goalAchieved || (val.questionsDone && val.questionsDone >= 10) || pDone >= 2) ? 1 : 0;
          localPomodoros += pDone;
          localStudyMinutes += mins;
          localGoalAchievedCount += goalDone;

          const statYmd = key.replace('study_stats_', '');
          if (statYmd === todayYmd) {
            todayPomodoros += pDone;
            todayStudyGoals += goalDone;
          }
          if (statYmd >= weekStartYmd && statYmd <= todayYmd) {
            weekPomodoros += pDone;
            weekStudyGoals += goalDone;
          }
        } else if (key && key.startsWith('study_forest_')) {
          const trees = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(trees)) {
            localTreesPlanted += trees.length;
          }
        }
      }
    } catch {}
  }

  const pomodoroSessions = Math.max(studentSessions.length, localPomodoros);
  const totalStudyMinutesCombined = Math.max(totalStudyMinutes, localStudyMinutes);
  const totalTreesPlanted = Math.max(pomodoroSessions, localTreesPlanted);
  const dailyGoalAchieved = localGoalAchievedCount > 0;

  // Günlük Seri Hesaplama (Türkiye tarihiyle)
  const sortedDates = Array.from(activeDates).sort().reverse();
  let dailyStreak = 0;
  if (sortedDates.length > 0) {
    const dtY = new Date(`${todayYmd}T12:00:00`);
    dtY.setDate(dtY.getDate() - 1);
    const yesterdayYmd = toTurkeyYMD(dtY);

    if (sortedDates[0] === todayYmd || sortedDates[0] === yesterdayYmd) {
      dailyStreak = 1;
      let checkDt = new Date(`${sortedDates[0]}T12:00:00`);
      for (let i = 1; i < sortedDates.length; i++) {
        checkDt.setDate(checkDt.getDate() - 1);
        const prevExpected = toTurkeyYMD(checkDt);
        if (sortedDates[i] === prevExpected) {
          dailyStreak++;
          checkDt = new Date(`${sortedDates[i]}T12:00:00`);
        } else {
          break;
        }
      }
    }
  }

  const totalQuestionsSolved = totalCorrect + totalWrong + totalEmpty;
  const distinctSubjectsCount = Object.keys(subjectCorrect).filter(k => (subjectCorrect[k] || 0) > 0).length;

  const stats = {
    totalSolvedTests,
    totalCorrect,
    totalWrong,
    totalEmpty,
    totalQuestionsSolved,
    perfectTestsCount,
    highAccuracyTests,
    bookTestsSolvedCount,
    homeworksSolvedCount,
    roadmapStudiedCount,
    todayRoadmapStudied,
    dailyStreak,
    pomodoroSessions,
    totalStudyMinutes: totalStudyMinutesCombined,
    totalTreesPlanted,
    dailyGoalAchieved,
    distinctSubjectsCount,
    hasNightTest,
    hasEarlyTest,
    hasWeekendTest,
    subjectCorrect
  };

  // Rozet kontrolü
  const unlockedBadges = [];
  const lockedBadges = [];

  BADGE_DEFINITIONS.forEach(b => {
    const isUnlocked = Boolean(b.check(stats));
    const prog = b.progress ? b.progress(stats) : { current: isUnlocked ? 1 : 0, target: 1 };
    if (isUnlocked) {
      unlockedBadges.push({ ...b, unlockedAt: new Date().toISOString(), progress: prog });
    } else {
      lockedBadges.push({ ...b, progress: prog });
    }
  });

  // Adil ve şeffaf XP hesaplama
  const isTodaySolved = activeDates.has(todayYmd);
  const streakTierInfo = getStreakTierInfo(dailyStreak, isTodaySolved);

  const baseQuestionsXp = totalCorrect * 2 + Math.floor(totalWrong * 0.5);
  const baseTestsXp = totalSolvedTests * 10;
  const baseAcademicXp = baseQuestionsXp + baseTestsXp;
  const multipliedXp = Math.round(baseAcademicXp * streakTierInfo.multiplier);
  const streakMultiplierExtra = Math.max(0, multipliedXp - baseAcademicXp);

  const cumulativeStreakBonus = calculateCumulativeStreakBonus(dailyStreak);
  const highAccuracyOnly = Math.max(0, highAccuracyTests - perfectTestsCount);
  const accuracyBonus = perfectTestsCount * 15 + highAccuracyOnly * 8;
  const roadmapXp = roadmapStudiedCount * 20;

  const pomodoroBonus = pomodoroSessions * 15;
  const treeBonus = totalTreesPlanted * 10;
  const focusTimeBonus = Math.floor(totalStudyMinutesCombined / 60) * 20;
  const goalBonus = localGoalAchievedCount * 25;
  const studyRoomXp = pomodoroBonus + treeBonus + focusTimeBonus + goalBonus;

  let badgeXp = 0;
  unlockedBadges.forEach(b => { badgeXp += b.xpReward; });

  const totalXp =
    baseQuestionsXp +
    baseTestsXp +
    streakMultiplierExtra +
    cumulativeStreakBonus +
    accuracyBonus +
    roadmapXp +
    studyRoomXp +
    badgeXp;

  // Bugünkü ve haftalık kazanılan XP
  const todayAcademicBase = todayCorrect * 2 + Math.floor(todayWrong * 0.5) + todayTests * 10;
  const todayHighOnly = Math.max(0, todayHighAccTests - todayPerfectTests);
  const todayXp =
    Math.round(todayAcademicBase * streakTierInfo.multiplier) +
    todayPerfectTests * 15 +
    todayHighOnly * 8 +
    todayRoadmapStudied * 20 +
    (isTodaySolved ? streakTierInfo.dailyBonusXp || 0 : 0) +
    todayPomodoros * 15 +
    todayStudyGoals * 25;

  const weekAcademicBase = weekCorrect * 2 + Math.floor(weekWrong * 0.5) + weekTests * 10;
  const weekHighOnly = Math.max(0, weekHighAccTests - weekPerfectTests);
  const weekXp =
    Math.round(weekAcademicBase * streakTierInfo.multiplier) +
    weekPerfectTests * 15 +
    weekHighOnly * 8 +
    weekRoadmapStudied * 20 +
    weekPomodoros * 15 +
    weekStudyGoals * 25;

  const xpBreakdown = [
    {
      key: 'questions',
      label: 'Doğru ve çaba puanı',
      detail: `${totalCorrect} doğru (×2 XP)${totalWrong > 0 ? ` · ${totalWrong} yanlış çaba (+0.5 XP)` : ''}`,
      xp: baseQuestionsXp,
      tone: 'indigo'
    },
    {
      key: 'tests',
      label: 'Tamamlanan test ve ödevler',
      detail: `${totalSolvedTests} çalışma × 10 XP`,
      xp: baseTestsXp,
      tone: 'sky'
    },
    {
      key: 'accuracy',
      label: 'Yüksek isabet ve %100 bonusu',
      detail: `${perfectTestsCount} tam (%100 × 15 XP) · ${highAccuracyOnly} yüksek (%80+ × 8 XP)`,
      xp: accuracyBonus,
      tone: 'emerald'
    },
    {
      key: 'roadmap',
      label: 'Konu Yol Haritası çalışması',
      detail: `${roadmapStudiedCount} tamamlanan konu × 20 XP`,
      xp: roadmapXp,
      tone: 'violet'
    },
    {
      key: 'streak',
      label: 'Seri çarpanı ve günlük devam bonusu',
      detail: `${dailyStreak} gün seri (${streakTierInfo.multiplier}x çarpan + günlük bonus)`,
      xp: streakMultiplierExtra + cumulativeStreakBonus,
      tone: 'amber'
    },
    {
      key: 'study_room',
      label: 'Çalışma Odası (Pomodoro ve odak)',
      detail: `${pomodoroSessions} pomodoro · ${totalStudyMinutesCombined} dk odak · ${totalTreesPlanted} ağaç`,
      xp: studyRoomXp,
      tone: 'fuchsia'
    },
    {
      key: 'badges',
      label: 'Kazanılan rozet ödülleri',
      detail: `${unlockedBadges.length} rozet açıldı`,
      xp: badgeXp,
      tone: 'rose'
    }
  ];

  const levelInfo = getLevelInfo(totalXp);

  return {
    xp: totalXp,
    todayXp,
    weekXp,
    xpBreakdown,
    levelInfo,
    streakTierInfo,
    stats: {
      ...stats,
      isTodaySolved,
      multiplier: streakTierInfo.multiplier,
      cumulativeStreakBonus
    },
    unlockedBadges,
    lockedBadges
  };
}
export function computeLeaderboard({
  users = [],
  submissions = [],
  homeworks = [],
  books = [],
  bookTests = [],
  mockExams = [],
  studySessions = []
}) {
  const students = (users || []).filter(u => u.role === 'student');

  const ranking = students.map(st => {
    const data = computeStudentGamificationData({
      studentId: st.id,
      submissions,
      homeworks,
      books,
      bookTests,
      mockExams,
      studySessions
    });

    return {
      id: st.id,
      name: st.name || st.fullName || 'Öğrenci',
      avatar: st.avatar || null,
      xp: data.xp,
      levelInfo: data.levelInfo,
      streak: data.stats.dailyStreak,
      badgeCount: data.unlockedBadges.length,
      solvedCount: data.stats.totalQuestionsSolved,
      correctCount: data.stats.totalCorrect
    };
  });

  // Sort descending by XP
  return ranking.sort((a, b) => b.xp - a.xp);
}

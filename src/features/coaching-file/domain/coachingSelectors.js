import { getTurkeyToday } from '../../../utils/dateHelpers';

export const DAYS = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];

export const DAY_LONG = {
  Pzt: 'Pazartesi',
  Sal: 'Salı',
  Çrş: 'Çarşamba',
  Prş: 'Perşembe',
  Cum: 'Cuma',
  Cts: 'Cumartesi',
  Paz: 'Pazar',
};

export const SUBJECTS = [
  'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler',
  'İnkılap Tarihi', 'İngilizce', 'Din Kültürü', 'Fizik', 'Kimya',
  'Biyoloji', 'Tarih', 'Coğrafya', 'Geometri', 'Felsefe', 'Genel Tekrar',
];

export const EXAM_TERMS = [
  { key: 'd1y1', label: '1. Dönem 1. Yazılı', short: '1D 1Y' },
  { key: 'd1y2', label: '1. Dönem 2. Yazılı', short: '1D 2Y' },
  { key: 'd2y1', label: '2. Dönem 1. Yazılı', short: '2D 1Y' },
  { key: 'd2y2', label: '2. Dönem 2. Yazılı', short: '2D 2Y' },
];

export const SCHOOL_LEVEL_TEMPLATES = {
  ortaokul: [
    'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler / İnkılap',
    'İngilizce', 'Din Kültürü', 'Görsel Sanatlar / Müzik', 'Beden Eğitimi', 'Bilişim Teknolojileri',
  ],
  lise: [
    'Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji',
    'Tarih', 'Coğrafya', 'İngilizce', 'Din Kültürü', 'Felsefe', 'Beden Eğitimi',
  ],
};

export const CHALLENGE_OPTIONS = [
  'Dikkat Dağınıklığı',
  'Zaman Yönetimi',
  'Sınav Kaygısı',
  'Düzenli Tekrar Yapamama',
  'Okuma Alışkanlığı',
  'Soru Çözme Hızı',
  'Konu Eksikleri',
  'Motivasyon Kaybı',
  'Erteleme Alışkanlığı',
];

export const STUDY_STRATEGIES = [
  {
    title: '🍅 Pomodoro Odaklanma Tekniği',
    desc: '25 dakika derin odak + 5 dakika tam mola döngüsü. 4 tur sonunda 20 dakika uzun dinlenme ile dikkati koru.',
    tone: 'indigo',
  },
  {
    title: '🔁 Aktif Geri Çağırma (Active Recall)',
    desc: 'Konuyu tekrar okumak yerine kitabı kapatıp öğrendiklerini boş kağıda anlatarak kalıcı hafızayı güçlendir.',
    tone: 'emerald',
  },
  {
    title: '📅 Aralıklı Tekrar Sistemi',
    desc: 'Yeni öğrenilen konuları 1., 3., 7. ve 21. günlerde kısa tekrarlarla pekiştirerek unutma eğrisini kır.',
    tone: 'amber',
  },
  {
    title: '🎯 Yanlış Analiz Defteri',
    desc: 'Çözemediğin her soruyu hatanın sebebiyle (bilgi/dikkat/hız) sınıflandırıp hafta sonu tekrar çöz.',
    tone: 'rose',
  },
];

export const COACHING_TABS = [
  { id: 'ozet', label: 'Özetim', icon: '🏠' },
  { id: 'soruanaliz', label: 'Soru Analizi', icon: '📈' },
  { id: 'kisiselbilgiler', label: 'Kişisel Bilgiler', icon: '👤' },
  { id: 'hedefler', label: 'Hedeflerim & Takip', icon: '🎯' },
  { id: 'aliskanlik', label: 'Alışkanlıklarım', icon: '🔥' },
  { id: 'konumerkezi', label: 'Konu & Program Merkezi', icon: '🧠' },
  { id: 'calisma', label: 'Çalışmalarım', icon: '⏱️' },
  { id: 'motivasyon', label: 'Motivasyon', icon: '⭐' },
  { id: 'yazilinotlari', label: 'Yazılı Notlarım', icon: '✍️' },
  { id: 'denemeler', label: 'Deneme Sonuçlarım', icon: '📊' },
  { id: 'testlerim', label: 'Testlerim', icon: '📝' },
];

export function formatCleanDate(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTR(dateVal) {
  if (!dateVal) return '-';
  if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    const [y, m, d] = dateVal.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function getCurrentWeekKey() {
  const now = new Date();
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getCurrentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getCurrentWeekDates() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
}

export function getDaysInCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const dates = [];
  for (let i = 1; i <= daysInMonth; i += 1) {
    dates.push({
      dayNum: i,
      dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`,
    });
  }
  return {
    year,
    month,
    monthName: now.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
    offset,
    dates,
  };
}

export function normalizeWeeklyProgram(raw) {
  if (Array.isArray(raw)) {
    return DAYS.map((day) => {
      const found = raw.find((r) => r?.day === day);
      return { day, items: Array.isArray(found?.items) ? found.items : [] };
    });
  }
  if (raw && typeof raw === 'object') {
    return DAYS.map((day) => ({
      day,
      items: Array.isArray(raw[day]) ? raw[day] : [],
    }));
  }
  return DAYS.map((day) => ({ day, items: [] }));
}

export function processWeeklyProgramWeekChange(progObj, savedWeekKey = null) {
  const currWeek = getCurrentWeekKey();
  const base = normalizeWeeklyProgram(progObj);
  const prevWeek = savedWeekKey || (progObj && typeof progObj === 'object' ? progObj._weekKey : null);
  if (prevWeek && prevWeek !== currWeek) {
    const reset = base.map((dayObj) => ({
      day: dayObj.day,
      items: (dayObj.items || [])
        .filter((t) => t?.isRecurring === true || !t?.specificDate)
        .map((t) => ({ ...t, done: false })),
    }));
    return { program: reset, changed: true, weekKey: currWeek };
  }
  return { program: base, changed: !prevWeek, weekKey: currWeek };
}

export function normalizeHabitDays(rawDays) {
  if (Array.isArray(rawDays)) {
    return DAYS.map((_, idx) => Boolean(rawDays[idx]));
  }
  if (rawDays && typeof rawDays === 'object') {
    return DAYS.map((dayName, idx) => Boolean(rawDays[dayName] ?? rawDays[idx] ?? rawDays[String(idx)]));
  }
  return Array(7).fill(false);
}

export function computeHabitStreak(habit) {
  const days = normalizeHabitDays(habit?.days);
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i]) streak += 1;
    else break;
  }
  return streak;
}

export function checkGoalPeriodExpired(goal, today, weekKey, monthKey) {
  if (!goal) return false;
  if (goal.type === 'Günlük') {
    const targetDay = goal.periodKey || (goal.updatedAt ? String(goal.updatedAt).slice(0, 10) : null);
    return !targetDay || targetDay !== today;
  }
  if (goal.type === 'Haftalık') {
    return !goal.periodKey || goal.periodKey !== weekKey;
  }
  if (goal.type === 'Aylık') {
    return !goal.periodKey || goal.periodKey !== monthKey;
  }
  return false;
}

export function createPeriodKey(type) {
  if (type === 'Günlük') return getTurkeyToday();
  if (type === 'Haftalık') return getCurrentWeekKey();
  if (type === 'Aylık') return getCurrentMonthKey();
  return 'ozel';
}

export function getGreetingName(name) {
  return String(name || 'Öğrenci').trim().split(/\s+/)[0] || 'Öğrenci';
}

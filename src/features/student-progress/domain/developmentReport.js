import { getTurkeyYMD, getTurkeyWeekRange } from '../../../utils/dateHelpers';
import {
  addDaysYMD,
  getStudySessionYMD,
  getStudySessionDurationMinutes
} from '../../../utils/studySessionStats';

/**
 * Haftalık Gelişim Karnesi hesaplamaları.
 * Veriler mevcut submissions / mockExams / studySessions / readingLogs /
 * goals kaynaklarından türetilir; ayrı bir snapshot tablosu gerekmez.
 */

const DAY_KEYS = ['Pzt', 'Sal', 'Çar', 'Prş', 'Cum', 'Cmt', 'Paz'];

// Küçük örneklemde yüzde göstermek yanıltıcı olur; bu eşiklerin altında
// rapor yüzdeleri null döner ve arayüz "Yeterli veri yok" durumunu gösterir.
export const MIN_ACCURACY_SAMPLE = 10;
export const MIN_SUBJECT_ACCURACY_SAMPLE = 10;
export const MIN_EXAM_ACCURACY_SAMPLE = 10;
export const MIN_PERSISTENCE_SAMPLE = 3;
export const MIN_PLAN_ADHERENCE_SAMPLE = 3;
const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık'
];

const CANONICAL_SUBJECTS = [
  { key: 'Matematik', aliases: ['matematik', 'geometri', 'math'] },
  { key: 'Türkçe', aliases: ['türkçe', 'turkce', 'paragraf', 'edebiyat', 'dil bilgisi'] },
  { key: 'Fen Bilimleri', aliases: ['fen', 'fizik', 'kimya', 'biyoloji'] },
  { key: 'Sosyal Bilgiler', aliases: ['sosyal', 'inkılap', 'inkilap', 'tarih', 'coğrafya', 'vatandaşlık'] },
  { key: 'İngilizce', aliases: ['ingilizce', 'yabancı dil', 'english'] },
  { key: 'Din Kültürü', aliases: ['din', 'ahlak'] },
  { key: 'Felsefe', aliases: ['felsefe', 'mantık', 'mantik'] }
];

export function normalizeReportSubject(rawName) {
  const raw = String(rawName || '').trim();
  if (!raw) return 'Genel';
  const lower = raw.toLocaleLowerCase('tr-TR');
  const found = CANONICAL_SUBJECTS.find((c) => c.aliases.some((a) => lower.includes(a)));
  if (found) return found.key;
  if (lower.includes('genel') || lower.includes('karma')) return 'Genel';
  return raw;
}

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12);
}

function diffDaysYMD(fromYMD, toYMD) {
  const a = parseYMD(fromYMD);
  const b = parseYMD(toYMD);
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

export function formatWeekRangeLabel(startYMD, endYMD) {
  const s = parseYMD(startYMD);
  const e = parseYMD(endYMD);
  const sd = s.getDate();
  const ed = e.getDate();
  const sm = MONTHS_TR[s.getMonth()];
  const em = MONTHS_TR[e.getMonth()];
  const sy = s.getFullYear();
  const ey = e.getFullYear();
  if (sy === ey && s.getMonth() === e.getMonth()) {
    return `${sd} – ${ed} ${sm} ${sy}`;
  }
  if (sy === ey) {
    return `${sd} ${sm} – ${ed} ${em} ${sy}`;
  }
  return `${sd} ${sm} ${sy} – ${ed} ${em} ${ey}`;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function createAccumulator() {
  return {
    questions: 0,
    correct: 0,
    wrong: 0,
    blank: 0,
    studyMinutes: 0,
    sessionCount: 0,
    examCount: 0,
    examNetTotal: 0,
    examCorrect: 0,
    examWrong: 0,
    examBlank: 0,
    readingPages: 0,
    mistakesFixed: 0,
    mistakesRepeated: 0,
    activeDays: new Set(),
    dayMap: new Map(),
    subjects: new Map()
  };
}

function getDayBucket(acc, ymd) {
  let bucket = acc.dayMap.get(ymd);
  if (!bucket) {
    bucket = {
      questions: 0,
      studyMinutes: 0,
      sessionCount: 0,
      readingPages: 0,
      examCount: 0
    };
    acc.dayMap.set(ymd, bucket);
  }
  return bucket;
}

function getSubjectBucket(acc, rawSubject) {
  const subject = normalizeReportSubject(rawSubject);
  let bucket = acc.subjects.get(subject);
  if (!bucket) {
    bucket = {
      subject,
      questions: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      minutes: 0,
      sessionCount: 0,
      examCount: 0
    };
    acc.subjects.set(subject, bucket);
  }
  return bucket;
}

function addQuestions(acc, ymd, { q, c, w, b, subject }) {
  const questions = Math.max(0, Number(q) || 0);
  const correct = Math.max(0, Number(c) || 0);
  const wrong = Math.max(0, Number(w) || 0);
  const blank = Math.max(0, Number(b) || 0);
  if (questions <= 0 && correct <= 0 && wrong <= 0) return;

  acc.questions += questions;
  acc.correct += correct;
  acc.wrong += wrong;
  acc.blank += blank;
  getDayBucket(acc, ymd).questions += questions;
  if (questions > 0 || correct > 0 || wrong > 0) acc.activeDays.add(ymd);

  const sb = getSubjectBucket(acc, subject);
  sb.questions += questions;
  sb.correct += correct;
  sb.wrong += wrong;
  sb.blank += blank;
}

function extractSubmissionQuestionCount(s) {
  const explicit = Number(s.totalQuestions ?? s.questionCount ?? 0);
  if (explicit > 0) return explicit;
  if (Array.isArray(s.answers) && s.answers.length > 0) return s.answers.length;
  if (Array.isArray(s.studentAnswers) && s.studentAnswers.length > 0) return s.studentAnswers.length;
  const c = Number(s.correctCount ?? s.correct_count ?? 0);
  const w = Number(s.wrongCount ?? s.wrong_count ?? 0);
  const e = Number(
    s.blankCount ?? s.emptyCount ?? s.empty_count ?? s.blank_count ?? s.emptyAnswerCount ?? 0
  );
  return c + w + e;
}

function getMockExamTotals(m) {
  let c = Number(m.totalCorrect ?? m.correctCount ?? 0);
  let w = Number(m.totalWrong ?? m.wrongCount ?? 0);
  let e = Number(m.totalEmpty ?? m.emptyCount ?? m.blankCount ?? 0);
  if (m.scores && typeof m.scores === 'object' && Object.keys(m.scores).length > 0) {
    let sc = 0;
    let sw = 0;
    let se = 0;
    Object.values(m.scores).forEach((scVal) => {
      sc += Number(scVal?.d ?? scVal?.c ?? scVal?.correct ?? 0);
      sw += Number(scVal?.y ?? scVal?.w ?? scVal?.wrong ?? 0);
      se += Number(scVal?.b ?? scVal?.e ?? scVal?.empty ?? 0);
    });
    if (sc + sw + se > 0) {
      c = sc;
      w = sw;
      e = se;
    }
  }
  const explicitQ = Number(m.totalQuestions ?? m.questionCount ?? 0);
  const q = c + w + e > 0 ? c + w + e : explicitQ > 0 ? explicitQ : 0;
  return { q, c, w, e };
}

function getMockExamNet(m, totals) {
  const rawNet = Number(
    m.totalNet ?? m.netScore ?? m.net ?? m.totalNetScore ?? NaN
  );
  if (Number.isFinite(rawNet)) return Math.max(0, rawNet);
  return Math.max(0, (Number(totals.c) || 0) - (Number(totals.w) || 0) * 0.25);
}

function buildRecommendations({ data, targets, isCurrentWeek, elapsedDays }) {
  const recs = [];
  const { acc, accuracyPct } = data;

  if (!data.hasActivity) {
    recs.push({
      id: 'start-focus',
      tone: 'indigo',
      title: 'Küçük bir odak oturumuyla başla',
      text: 'Çalışma Odası’nda 20 dakikalık bir Pomodoro başlat. İlk oturum kaydın bu haftalık karnene otomatik eklenecek.',
      actionLabel: 'Çalışma Odası',
      actionPath: '/student/study-room'
    });
    recs.push({
      id: 'set-goal',
      tone: 'emerald',
      title: 'Haftalık hedefini belirle',
      text: 'Soru veya çalışma süresi hedefi eklediğinde karne ilerlemeni hedefine göre ölçer ve yönlendirir.',
      actionLabel: 'Hedeflerim',
      actionPath: '/student/goals'
    });
    recs.push({
      id: 'first-test',
      tone: 'violet',
      title: 'İlk testini çöz',
      text: 'Kısa bir test çözerek ders bazlı doğruluk ve gelişim grafiğini oluşturmaya başla.',
      actionLabel: 'Görevler',
      actionPath: '/student-v2'
    });
    return recs.slice(0, 3);
  }

  // 1. Zayıf ders önerisi
  const subjectCandidates = Array.from(acc.subjects.values())
    .filter((s) => s.correct + s.wrong >= MIN_SUBJECT_ACCURACY_SAMPLE)
    .map((s) => ({
      ...s,
      accuracyPct: Math.round((s.correct / Math.max(1, s.correct + s.wrong)) * 100)
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.questions - a.questions);

  const weakest = subjectCandidates[0];
  if (weakest && weakest.accuracyPct < 75) {
    recs.push({
      id: `weak-${weakest.subject}`,
      tone: 'rose',
      title: `${weakest.subject} dersinde doğruluğu yükselt`,
      text: `${weakest.subject} bu hafta %${weakest.accuracyPct} doğrulukla çalışıldı (${weakest.questions} soru). Kısa bir konu tekrarının ardından 10–15 soruluk bir set çöz.`,
      actionLabel: weakest.wrong > 0 ? 'Hata defteri' : 'Çalışma Odası',
      actionPath: weakest.wrong > 0 ? '/wrong-answers' : '/student/study-room'
    });
  }

  // 1b. Tekrar eden hatalar: tekrar çözümde yine yanlış yapılan sorular
  if ((data.mistakesRepeated || 0) >= 2) {
    recs.push({
      id: 'repeat-mistakes',
      tone: 'rose',
      title: 'Tekrar eden hataları kapat',
      text: `Bu hafta tekrar çalışmalarında ${data.mistakesRepeated} soruyu yine yanlış yaptın. Yanlışlarını hata nedenine göre ayır, aynı konudan kısa bir tekrar seti çöz.`,
      actionLabel: 'Hata defteri',
      actionPath: '/wrong-answers'
    });
  }

  // 1c. Plan uyumu: geciken veya yarıda kalan haftalık plan görevleri
  const plan = data.planAdherence;
  if (
    isCurrentWeek &&
    plan &&
    plan.hasPlan &&
    (plan.overdue >= 2 || (plan.dueTotal >= 3 && (plan.duePct ?? 100) < 60))
  ) {
    recs.push({
      id: 'plan-adherence',
      tone: 'sky',
      title: 'Planındaki eksik görevleri kapat',
      text:
        plan.overdue > 0
          ? `Bu hafta planındaki ${plan.dueTotal} görevden ${plan.dueCompleted} tanesi tamamlandı; ${plan.overdue} görev gecikmede. Kalan ${plan.remaining} görevi öncelik sırasına koy.`
          : `Bu hafta planındaki ${plan.dueTotal} görevin ${plan.dueCompleted} tanesi tamamlandı. Bugün kalan görevleri bitirerek plan uyumunu yükselt.`,
      actionLabel: 'Planı aç',
      actionPath: '/student-v2'
    });
  }

  // 2. Genel doğruluk düşükse hata defteri
  if (accuracyPct != null && accuracyPct < 70 && acc.correct + acc.wrong >= MIN_ACCURACY_SAMPLE) {
    recs.push({
      id: 'accuracy',
      tone: 'amber',
      title: 'Yanlış ve boşlarını hata defteriyle kapat',
      text: `Bu hafta genel doğruluğun %${accuracyPct}. Yanlış ve boş sorularını tekrar çözmek netini en hızlı yükselten adım olur.`,
      actionLabel: 'Hata defteri',
      actionPath: '/wrong-answers'
    });
  }

  // 3. Soru hedefi
  if (acc.questions < targets.questionTarget * 0.75) {
    const remaining = targets.questionTarget - acc.questions;
    const daysLeft = isCurrentWeek ? Math.max(1, 7 - elapsedDays + 1) : 7;
    recs.push({
      id: 'question-volume',
      tone: 'indigo',
      title: 'Soru sayını hedefe yaklaştır',
      text: `Bu hafta ${acc.questions} soru çözdün; hedefin ${targets.questionTarget}. Günde yaklaşık ${Math.ceil(remaining / daysLeft)} soruyla hedefe ulaşabilirsin.`,
      actionLabel: 'Çalışma Odası',
      actionPath: '/student/study-room'
    });
  }

  // 4. Düzen / çalışma süresi
  if (acc.activeDays.size < 3 || acc.studyMinutes < 60) {
    recs.push({
      id: 'routine',
      tone: 'emerald',
      title: 'Düzenli kısa oturumlar kur',
      text: `Bu hafta ${acc.activeDays.size} aktif gün ve ${acc.studyMinutes} dk çalışma var. 25 dakikalık kısa odak oturumlarını haftaya yaymak istikrarı artırır.`,
      actionLabel: 'Çalışma Odası',
      actionPath: '/student/study-room'
    });
  }

  // 5. Deneme önerisi
  if (acc.examCount === 0) {
    recs.push({
      id: 'exam',
      tone: 'violet',
      title: 'Bir denemeyle seviyeni ölç',
      text: 'Bu hafta deneme kaydın yok. Kısa bir deneme çözerek net ortalamanı ve dersler arası farkı net gör.',
      actionLabel: 'Denemelerim',
      actionPath: '/student/exams'
    });
  }

  // 6. Okuma kaydı
  if (acc.readingPages === 0) {
    recs.push({
      id: 'reading',
      tone: 'sky',
      title: 'Okumayı da karneye ekle',
      text: 'Bu hafta okuma kaydı görünmüyor. 10–15 sayfalık kısa bir okuma oturumu bile haftalık gelişimine katkı sağlar.',
      actionLabel: 'Okuma takibi',
      actionPath: '/student/reading'
    });
  }

  // 7. Olumlu pekiştirme / sonraki adım
  if (recs.length < 2) {
    let bestSubject = null;
    if (subjectCandidates.length > 0) {
      bestSubject = [...subjectCandidates].sort(
        (a, b) => b.accuracyPct - a.accuracyPct || b.questions - a.questions
      )[0];
    }
    if (accuracyPct != null && accuracyPct >= 80) {
      recs.push({
        id: 'celebrate',
        tone: 'emerald',
        title: 'Bu tempoyu koru',
        text: `%${accuracyPct} doğrulukla güçlü bir hafta geçirdin${
          bestSubject ? `; özellikle ${bestSubject.subject} dersinde iyi gidiyorsun` : ''
        }. Zorluk seviyesini kademeli artırarak ilerlemeyi sürdür.`,
        actionLabel: 'Hedeflerim',
        actionPath: '/student/goals'
      });
    } else {
      recs.push({
        id: 'next-step',
        tone: 'indigo',
        title: 'Bir sonraki adımı planla',
        text: 'Bu haftanın verileri kaydedildi. Önümüzdeki hafta için soru ve süre hedefini güncelleyerek karşılaştırmayı takip et.',
        actionLabel: 'Hedeflerim',
        actionPath: '/student/goals'
      });
    }
  }

  if (recs.length < 2) {
    recs.push({
      id: 'review',
      tone: 'amber',
      title: 'Haftayı kısaca gözden geçir',
      text: 'En çok zorlandığın konu başlığını not al ve haftaya o konuyla başla.',
      actionLabel: 'Hata defteri',
      actionPath: '/wrong-answers'
    });
  }

  return recs.slice(0, 3);
}

/**
 * Belirli bir hafta (weekOffset: 0 bu hafta, 1 geçen hafta...) için
 * haftalık gelişim karnesi üretir.
 */
export function buildWeeklyDevelopmentReport({
  studentId = null,
  submissions = [],
  mockExams = [],
  studySessions = [],
  readingLogs = [],
  goalTrackingData = null,
  planStats = null,
  leitnerEvents = [],
  weekOffset = 0,
  today = new Date()
} = {}) {
  const safeOffset = Math.max(0, Math.floor(Number(weekOffset) || 0));
  const todayYMD = getTurkeyYMD(today);
  const refDate = parseYMD(addDaysYMD(todayYMD, -safeOffset * 7));
  const { startYMD, endYMD } = getTurkeyWeekRange(refDate);
  const isCurrentWeek = safeOffset === 0;

  const prevRefDate = parseYMD(addDaysYMD(todayYMD, -(safeOffset + 1) * 7));
  const { startYMD: prevStartYMD, endYMD: prevEndYMD } = getTurkeyWeekRange(prevRefDate);

  const current = createAccumulator();
  const previous = createAccumulator();
  const targetAcc = (ymd) => {
    if (ymd >= startYMD && ymd <= endYMD) return current;
    if (ymd >= prevStartYMD && ymd <= prevEndYMD) return previous;
    return null;
  };

  const countedSubmissionIds = new Set();
  (submissions || []).forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const key = String(s.id || s.submissionId || s.supabaseId || `${s.testId}_${s.submittedAt}`);
    if (countedSubmissionIds.has(key)) return;
    countedSubmissionIds.add(key);

    const ymd = getTurkeyYMD(s.submittedAt || s.completedAt || s.createdAt || s.date);
    const acc = targetAcc(ymd);
    if (!acc) return;
    if (studentId) {
      const sid = String(s.studentId ?? s.userId ?? s.student_id ?? '');
      if (sid && sid !== String(studentId)) return;
    }

    const q = Math.max(1, extractSubmissionQuestionCount(s));
    const c = Number(s.correctCount ?? s.correct_count ?? 0);
    const w = Number(s.wrongCount ?? s.wrong_count ?? 0);
    const e = Number(
      s.blankCount ?? s.emptyCount ?? s.empty_count ?? s.blank_count ?? s.emptyAnswerCount ?? 0
    );
    addQuestions(acc, ymd, {
      q,
      c,
      w,
      b: e,
      subject: s.subjectName || s.subject || s.ders || 'Genel'
    });
  });

  const countedMockIds = new Set();
  (mockExams || []).forEach((m) => {
    if (!m) return;
    const key = String(m.id || `mock_${m.title || ''}_${m.date || m.createdAt || ''}`);
    if (countedMockIds.has(key)) return;
    countedMockIds.add(key);

    const ymd = getTurkeyYMD(m.date || m.createdAt || m.submittedAt || m.completedAt);
    const acc = targetAcc(ymd);
    if (!acc) return;

    const totals = getMockExamTotals(m);
    const q = totals.q > 0 ? totals.q : 1;
    const net = getMockExamNet(m, totals);

    addQuestions(acc, ymd, {
      q,
      c: totals.c,
      w: totals.w,
      b: totals.e,
      subject: m.subjectName || m.subject || 'Genel Deneme'
    });

    acc.examCount += 1;
    acc.examNetTotal += net;
    acc.examCorrect += totals.c;
    acc.examWrong += totals.w;
    acc.examBlank += totals.e;
    getDayBucket(acc, ymd).examCount += 1;
    acc.activeDays.add(ymd);

    // Mock sınavın ders bazlı puan dökümü varsa derslere de yansıt.
    if (m.scores && typeof m.scores === 'object' && Object.keys(m.scores).length > 0) {
      Object.entries(m.scores).forEach(([subjectName, sc]) => {
        if (!sc || typeof sc !== 'object') return;
        const scC = Number(sc.d ?? sc.c ?? sc.correct ?? 0);
        const scW = Number(sc.y ?? sc.w ?? sc.wrong ?? 0);
        const scB = Number(sc.b ?? sc.e ?? sc.empty ?? 0);
        if (scC + scW + scB <= 0) return;
        const sb = getSubjectBucket(acc, subjectName);
        sb.examCount += 1;
      });
    }
  });

  (studySessions || []).forEach((session) => {
    if (!session || session.completed === false) return;
    if (studentId) {
      const sid = String(session.studentId ?? session.student_id ?? session.userId ?? '');
      if (sid && sid !== String(studentId)) return;
    }
    const ymd = getStudySessionYMD(session);
    if (!ymd) return;
    const acc = targetAcc(ymd);
    if (!acc) return;

    const mins = getStudySessionDurationMinutes(session);
    if (mins > 0) {
      acc.studyMinutes += mins;
      acc.sessionCount += 1;
      acc.activeDays.add(ymd);
      const day = getDayBucket(acc, ymd);
      day.studyMinutes += mins;
      day.sessionCount += 1;

      const sb = getSubjectBucket(acc, session.subject || 'Genel');
      sb.minutes += mins;
      sb.sessionCount += 1;
    }

    // Optik test oturumları aynı zamanda submission olarak kaydedilir;
    // soru sayısını iki kez saymamak için yalnızca manuel soru modu eklenir.
    const source = String(session.source || '');
    const sessionQuestions = Number(session.questionsSolved ?? session.questions_solved ?? 0) || 0;
    if (source !== 'optical_quiz' && sessionQuestions > 0) {
      const sb = getSubjectBucket(acc, session.subject || 'Genel');
      acc.questions += sessionQuestions;
      sb.questions += sessionQuestions;
      acc.activeDays.add(ymd);
      getDayBucket(acc, ymd).questions += sessionQuestions;
    }
  });

  (readingLogs || []).forEach((log) => {
    if (!log) return;
    const ymd = getTurkeyYMD(log.date || log.timestamp || log.createdAt);
    const acc = targetAcc(ymd);
    if (!acc) return;
    const pages = Number(log.pagesRead ?? log.pages ?? 0) || 0;
    if (pages <= 0) return;
    acc.readingPages += pages;
    acc.activeDays.add(ymd);
    getDayBucket(acc, ymd).readingPages += pages;
  });

  // Aralıklı tekrar (Leitner) doğrulamaları: haftaya göre çözülen / tekrarlanan hata
  (leitnerEvents || []).forEach((ev) => {
    if (!ev) return;
    const ymd = ev.ymd || (ev.date ? getTurkeyYMD(ev.date) : null);
    if (!ymd) return;
    const acc = targetAcc(ymd);
    if (!acc) return;
    if (ev.isCorrect) acc.mistakesFixed += 1;
    else acc.mistakesRepeated += 1;
    acc.activeDays.add(ymd);
  });

  const summarize = (acc) => {
    const answered = acc.correct + acc.wrong;
    const accuracySufficient = answered >= MIN_ACCURACY_SAMPLE;
    const accuracyPct = accuracySufficient
      ? Math.round((acc.correct / answered) * 100)
      : null;
    const examAnswered = acc.examCorrect + acc.examWrong;
    const examAccuracySufficient = examAnswered >= MIN_EXAM_ACCURACY_SAMPLE;
    const examAccuracyPct = examAccuracySufficient
      ? Math.round((acc.examCorrect / examAnswered) * 100)
      : null;
    return {
      questions: acc.questions,
      correct: acc.correct,
      wrong: acc.wrong,
      blank: acc.blank,
      studyMinutes: acc.studyMinutes,
      sessionCount: acc.sessionCount,
      activeDays: acc.activeDays.size,
      accuracyPct,
      accuracySample: answered,
      accuracySufficient,
      accuracyRemaining: Math.max(0, MIN_ACCURACY_SAMPLE - answered),
      examCount: acc.examCount,
      examNetTotal: round1(acc.examNetTotal),
      examNetAvg: acc.examCount > 0 ? round1(acc.examNetTotal / acc.examCount) : null,
      examAccuracyPct,
      examAccuracySample: examAnswered,
      examAccuracySufficient,
      examAccuracyRemaining: Math.max(0, MIN_EXAM_ACCURACY_SAMPLE - examAnswered),
      readingPages: acc.readingPages,
      mistakesFixed: acc.mistakesFixed,
      mistakesRepeated: acc.mistakesRepeated,
      _acc: acc
    };
  };

  const currentSummary = summarize(current);
  const prevSummary = summarize(previous);

  const numericDelta = (cur, prev) => {
    if (cur == null || prev == null) return null;
    const diff = round1(cur - prev);
    return {
      diff,
      pct: prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same'
    };
  };
  const pointDelta = (cur, prev) => {
    if (cur == null || prev == null) return null;
    const diff = Math.round(cur - prev);
    return {
      diff,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same'
    };
  };

  const differences = {
    questions: numericDelta(currentSummary.questions, prevSummary.questions),
    studyMinutes: numericDelta(currentSummary.studyMinutes, prevSummary.studyMinutes),
    activeDays: numericDelta(currentSummary.activeDays, prevSummary.activeDays),
    accuracyPct: pointDelta(currentSummary.accuracyPct, prevSummary.accuracyPct),
    examNetAvg: numericDelta(currentSummary.examNetAvg, prevSummary.examNetAvg),
    readingPages: numericDelta(currentSummary.readingPages, prevSummary.readingPages),
    mistakesFixed: numericDelta(currentSummary.mistakesFixed, prevSummary.mistakesFixed),
    mistakesRepeated: numericDelta(currentSummary.mistakesRepeated, prevSummary.mistakesRepeated)
  };

  // Hedefler: görsel haftalık/günlük hedeflerden türet, yoksa önerilen varsayılan.
  const getGoalTarget = (type) => {
    const visualGoals = (goalTrackingData?.visualGoals || []).filter((g) => g.type === type);
    if (visualGoals.length === 0) return null;
    const weekly = visualGoals.find((g) => g.period === 'Haftalık');
    if (weekly && Number(weekly.target) > 0) {
      return { value: Math.round(Number(weekly.target)), source: 'goal' };
    }
    const daily = visualGoals.find((g) => g.period === 'Günlük');
    if (daily && Number(daily.target) > 0) {
      return { value: Math.round(Number(daily.target) * 7), source: 'goal' };
    }
    const monthly = visualGoals.find((g) => g.period === 'Aylık');
    if (monthly && Number(monthly.target) > 0) {
      return { value: Math.round(Number(monthly.target) / 4), source: 'goal' };
    }
    return null;
  };

  const questionGoal = getGoalTarget('Soru');
  const minuteGoal = getGoalTarget('Dakika');
  const targets = {
    questionTarget: Math.max(1, questionGoal?.value || 150),
    questionTargetSource: questionGoal ? 'goal' : 'default',
    studyMinuteTarget: Math.max(1, minuteGoal?.value || 300),
    studyMinuteTargetSource: minuteGoal ? 'goal' : 'default'
  };

  // 7 günlük günlük seri (Pazartesi → Pazar)
  const elapsedDays = isCurrentWeek
    ? Math.min(7, Math.max(1, diffDaysYMD(startYMD, todayYMD) + 1))
    : 7;

  const daily = [];
  for (let i = 0; i < 7; i += 1) {
    const ymd = addDaysYMD(startYMD, i);
    const bucket = current.dayMap.get(ymd) || {
      questions: 0,
      studyMinutes: 0,
      sessionCount: 0,
      readingPages: 0,
      examCount: 0
    };
    const d = parseYMD(ymd);
    daily.push({
      ymd,
      dayKey: DAY_KEYS[i],
      dayName: DAY_KEYS[i],
      dateLabel: `${d.getDate()}.${d.getMonth() + 1}`,
      isToday: isCurrentWeek && ymd === todayYMD,
      isFuture: ymd > todayYMD,
      questions: bucket.questions,
      studyMinutes: bucket.studyMinutes,
      sessionCount: bucket.sessionCount,
      readingPages: bucket.readingPages,
      examCount: bucket.examCount,
      hasActivity:
        bucket.questions > 0 ||
        bucket.studyMinutes > 0 ||
        bucket.sessionCount > 0 ||
        bucket.readingPages > 0 ||
        bucket.examCount > 0
    });
  }

  // Ders gelişimi
  const prevSubjects = prevSummary._acc.subjects;
  const subjects = Array.from(current.subjects.values())
    .map((s) => {
      const prev = prevSubjects.get(s.subject) || {
        questions: 0,
        correct: 0,
        wrong: 0,
        minutes: 0,
        sessionCount: 0,
        examCount: 0
      };
      const answered = s.correct + s.wrong;
      const prevAnswered = prev.correct + prev.wrong;
      const accuracyPct =
        answered >= MIN_SUBJECT_ACCURACY_SAMPLE
          ? Math.round((s.correct / answered) * 100)
          : null;
      const prevAccuracyPct =
        prevAnswered >= MIN_SUBJECT_ACCURACY_SAMPLE
          ? Math.round((prev.correct / prevAnswered) * 100)
          : null;
      return {
        subject: s.subject,
        questions: s.questions,
        correct: s.correct,
        wrong: s.wrong,
        blank: s.blank,
        minutes: s.minutes,
        sessionCount: s.sessionCount,
        accuracyPct,
        accuracySample: answered,
        prevQuestions: prev.questions,
        prevMinutes: prev.minutes,
        prevAccuracyPct,
        prevAccuracySample: prevAnswered,
        questionDelta: s.questions - prev.questions,
        minuteDelta: s.minutes - prev.minutes,
        accuracyDelta:
          accuracyPct != null && prevAccuracyPct != null ? accuracyPct - prevAccuracyPct : null,
        hasData: s.questions > 0 || s.minutes > 0 || s.examCount > 0
      };
    })
    .filter((s) => s.hasData)
    .sort((a, b) => {
      const scoreA = a.minutes + a.questions * 1.5;
      const scoreB = b.minutes + b.questions * 1.5;
      return scoreB - scoreA;
    });

  // Hedef ve plan uyumu (yalnızca bu hafta için anlamlı)
  let goalPct = null;
  const visualGoals = goalTrackingData?.visualGoals || [];
  const measurableGoals = visualGoals.filter((g) => Number(g.target) > 0);
  if (isCurrentWeek && measurableGoals.length > 0) {
    const totalPct = measurableGoals.reduce((sum, g) => {
      const pct = Math.min(100, ((Number(g.effectiveCurrent ?? g.current) || 0) / Number(g.target)) * 100);
      return sum + pct;
    }, 0);
    goalPct = Math.round(totalPct / measurableGoals.length);
  }
  let planPct = null;
  let planAdherence = null;
  let planSufficient = false;
  if (isCurrentWeek && planStats && Number(planStats.total) > 0) {
    const planTotal = Number(planStats.total) || 0;
    const planCompleted = Number(planStats.completed) || 0;
    const hasDueStats = planStats.dueTotal !== undefined && planStats.duePct !== undefined;
    const planDueTotal = hasDueStats ? Number(planStats.dueTotal) || 0 : planTotal;
    const rawPlanPct = hasDueStats
      ? planStats.duePct
      : Math.round((planCompleted / planTotal) * 100);
    planSufficient =
      planDueTotal >= MIN_PLAN_ADHERENCE_SAMPLE && rawPlanPct != null && Number.isFinite(Number(rawPlanPct));
    planPct = planSufficient
      ? Math.max(0, Math.min(100, Math.round(rawPlanPct)))
      : null;
    planAdherence = hasDueStats
      ? planStats
      : {
          total: planTotal,
          completed: planCompleted,
          pct: planPct,
          remaining: Math.max(0, planTotal - planCompleted),
          dueTotal: planTotal,
          dueCompleted: planCompleted,
          duePct: planPct,
          overdue: Math.max(0, planTotal - planCompleted),
          hasPlan: true
        };
  }

  const clampScore = (n) => Math.max(0, Math.min(100, Math.round(n)));
  const activePct = Math.round((currentSummary.activeDays / elapsedDays) * 100);
  const rhythmParts = [clampScore(activePct)];
  if (goalPct != null) rhythmParts.push(clampScore(goalPct));
  const rhythmScore = clampScore(rhythmParts.reduce((a, b) => a + b, 0) / rhythmParts.length);
  const repeatSample = currentSummary.mistakesFixed + currentSummary.mistakesRepeated;
  const persistenceSufficient = repeatSample >= MIN_PERSISTENCE_SAMPLE;
  const planInsufficient = (planAdherence?.dueTotal || 0) > 0 && planPct == null;

  const dimensions = [
    {
      key: 'questions',
      label: 'Soru Çözümü',
      score: clampScore((currentSummary.questions / targets.questionTarget) * 100),
      value: currentSummary.questions,
      target: targets.questionTarget,
      unit: 'soru',
      caption:
        targets.questionTargetSource === 'goal'
          ? 'Haftalık soru hedefine göre'
          : 'Haftalık önerilen 150 soruya göre',
      tone: 'indigo'
    },
    {
      key: 'time',
      label: 'Çalışma Süresi',
      score: clampScore((currentSummary.studyMinutes / targets.studyMinuteTarget) * 100),
      value: currentSummary.studyMinutes,
      target: targets.studyMinuteTarget,
      unit: 'dk',
      caption:
        targets.studyMinuteTargetSource === 'goal'
          ? 'Haftalık süre hedefine göre'
          : 'Haftalık önerilen 5 saate göre',
      tone: 'emerald'
    },
    {
      key: 'accuracy',
      label: 'Doğruluk',
      score: currentSummary.accuracyPct,
      value: currentSummary.accuracyPct,
      target: 100,
      unit: '%',
      insufficient: !currentSummary.accuracySufficient,
      caption: currentSummary.accuracySufficient
        ? `${currentSummary.correct} doğru · ${currentSummary.wrong} yanlış`
        : currentSummary.accuracySample > 0
          ? `${currentSummary.accuracySample} cevap · en az ${MIN_ACCURACY_SAMPLE} soru gerekli`
          : 'Henüz soru çözülmedi',
      tone: 'sky'
    },
    {
      key: 'exam',
      label: 'Deneme Performansı',
      score: currentSummary.examAccuracyPct,
      value: currentSummary.examNetAvg,
      target: null,
      unit: 'net',
      insufficient: !currentSummary.examAccuracySufficient,
      caption:
        currentSummary.examCount > 0
          ? currentSummary.examAccuracySufficient
            ? `${currentSummary.examCount} deneme · %${currentSummary.examAccuracyPct} doğruluk`
            : `${currentSummary.examCount} deneme · doğruluk için yeterli veri yok`
          : 'Bu hafta deneme yok',
      tone: 'amber'
    },
    {
      key: 'persistence',
      label: 'Kalıcılık',
      score: persistenceSufficient
        ? clampScore((currentSummary.mistakesFixed / repeatSample) * 100)
        : null,
      value: currentSummary.mistakesFixed,
      target: repeatSample,
      unit: 'hata',
      insufficient: repeatSample > 0 && !persistenceSufficient,
      caption:
        repeatSample > 0
          ? persistenceSufficient
            ? `${currentSummary.mistakesFixed} hata tekrar doğru çözüldü`
            : `${currentSummary.mistakesFixed} doğru · ${currentSummary.mistakesRepeated} tekrar yanlış · en az ${MIN_PERSISTENCE_SAMPLE} tekrar gerekli`
          : 'Bu hafta tekrar çözümü yok',
      tone: 'rose'
    },
    {
      key: 'rhythm',
      label: 'Düzen & Hedef',
      score: rhythmScore,
      value: currentSummary.activeDays,
      target: elapsedDays,
      unit: 'gün',
      caption:
        goalPct != null
          ? `Aktif gün + hedef uyumu %${goalPct}`
          : `${currentSummary.activeDays}/${elapsedDays} aktif gün`,
      tone: 'fuchsia'
    },
    {
      key: 'plan',
      label: 'Plan Uyumu',
      score: planPct,
      value: planAdherence?.dueCompleted ?? null,
      target: planAdherence?.dueTotal ?? null,
      unit: 'görev',
      insufficient: planInsufficient,
      caption:
        planPct == null
          ? planInsufficient
            ? `Plan uyumu için en az ${MIN_PLAN_ADHERENCE_SAMPLE} zamanı gelen görev gerekli`
            : isCurrentWeek
              ? 'Bu hafta plan görevi yok'
              : 'Plan verisi yalnız bu hafta için'
          : (planAdherence?.overdue || 0) > 0
            ? `${planAdherence.overdue} görev gecikmede · ${planAdherence.dueCompleted}/${planAdherence.dueTotal} tamamlandı`
            : `${planAdherence.dueCompleted}/${planAdherence.dueTotal} plan görevi tamamlandı`,
      tone: 'violet'
    }
  ];

  const hasActivity =
    currentSummary.questions > 0 ||
    currentSummary.studyMinutes > 0 ||
    currentSummary.sessionCount > 0 ||
    currentSummary.examCount > 0 ||
    currentSummary.readingPages > 0 ||
    currentSummary.mistakesFixed > 0 ||
    currentSummary.mistakesRepeated > 0;

  const recommendations = buildRecommendations({
    data: {
      acc: current,
      accuracyPct: currentSummary.accuracyPct,
      hasActivity,
      mistakesFixed: currentSummary.mistakesFixed,
      mistakesRepeated: currentSummary.mistakesRepeated,
      planAdherence
    },
    targets,
    isCurrentWeek,
    elapsedDays
  });

  return {
    weekOffset: safeOffset,
    isCurrentWeek,
    range: {
      startYMD,
      endYMD,
      label: formatWeekRangeLabel(startYMD, endYMD)
    },
    prevRange: {
      startYMD: prevStartYMD,
      endYMD: prevEndYMD,
      label: formatWeekRangeLabel(prevStartYMD, prevEndYMD)
    },
    elapsedDays,
    hasData: hasActivity,
    hasAnyActivity: hasActivity || prevSummary.questions > 0 || prevSummary.studyMinutes > 0,
    metrics: {
      questions: currentSummary.questions,
      correct: currentSummary.correct,
      wrong: currentSummary.wrong,
      blank: currentSummary.blank,
      studyMinutes: currentSummary.studyMinutes,
      sessionCount: currentSummary.sessionCount,
      activeDays: currentSummary.activeDays,
      accuracyPct: currentSummary.accuracyPct,
      accuracySample: currentSummary.accuracySample,
      accuracySufficient: currentSummary.accuracySufficient,
      accuracyRemaining: currentSummary.accuracyRemaining,
      examCount: currentSummary.examCount,
      examNetAvg: currentSummary.examNetAvg,
      examAccuracyPct: currentSummary.examAccuracyPct,
      examAccuracySample: currentSummary.examAccuracySample,
      examAccuracySufficient: currentSummary.examAccuracySufficient,
      examAccuracyRemaining: currentSummary.examAccuracyRemaining,
      readingPages: currentSummary.readingPages,
      mistakesFixed: currentSummary.mistakesFixed,
      mistakesRepeated: currentSummary.mistakesRepeated,
      goalPct,
      planPct,
      planSufficient
    },
    previous: {
      questions: prevSummary.questions,
      studyMinutes: prevSummary.studyMinutes,
      activeDays: prevSummary.activeDays,
      accuracyPct: prevSummary.accuracyPct,
      examCount: prevSummary.examCount,
      examNetAvg: prevSummary.examNetAvg,
      readingPages: prevSummary.readingPages,
      mistakesFixed: prevSummary.mistakesFixed,
      mistakesRepeated: prevSummary.mistakesRepeated
    },
    differences,
    targets,
    planAdherence,
    daily,
    subjects,
    dimensions,
    recommendations
  };
}

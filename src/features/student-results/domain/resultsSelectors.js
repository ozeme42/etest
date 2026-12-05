import {
  Ruler,
  TestTube2,
  BookCopy,
  Globe,
  MessageSquare,
  Trophy,
  BookOpen,
  Home,
  BarChart3,
  TrendingUp,
  Table
} from 'lucide-react';
import { isExamBook } from '../../../utils/testResolver';
import { getTurkeyYMD } from '../../../utils/dateHelpers';

export const SUBJECTS = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'İngilizce',
  'Genel Testler'
];

export const TAB_DEFS = [
  { key: 'overview', label: 'Genel Bakış', shortLabel: 'Genel', icon: Home },
  { key: 'periodic', label: 'Günlük / Aylık Soru Analizi', shortLabel: 'Soru Analizi', icon: BarChart3 },
  { key: 'subjects', label: 'Ders & Konu', shortLabel: 'Dersler', icon: BookOpen },
  { key: 'trend', label: 'Zaman Trendi', shortLabel: 'Trend', icon: TrendingUp },
  { key: 'all', label: 'Tüm Sonuçlar', shortLabel: 'Tüm Liste', icon: Table }
];

export function getSubjectTheme(subjKey) {
  const themes = {
    Matematik: {
      color: '#3b82f6',
      icon: Ruler,
      pillClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
      selectedClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/50'
    },
    'Fen Bilimleri': {
      color: '#10b981',
      icon: TestTube2,
      pillClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      selectedClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/50'
    },
    Türkçe: {
      color: '#f97316',
      icon: BookCopy,
      pillClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25',
      selectedClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/50'
    },
    'Sosyal Bilgiler': {
      color: '#a855f7',
      icon: Globe,
      pillClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
      selectedClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/50'
    },
    İngilizce: {
      color: '#f43f5e',
      icon: MessageSquare,
      pillClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
      selectedClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/50'
    },
    'Genel Testler': {
      color: '#6366f1',
      icon: Trophy,
      pillClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
      selectedClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/50'
    },
    Diğer: {
      color: '#94a3b8',
      icon: BookOpen,
      pillClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25',
      selectedClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/40'
    }
  };
  return themes[subjKey] || themes.Diğer;
}

export const TYPE_CONFIG = {
  physicalExam: {
    label: '📊 Deneme Sınavı',
    badgeClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25'
  },
  homework: {
    label: '📝 Ödev',
    badgeClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25'
  },
  book: {
    label: '📚 Kitap Testi',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
  },
  individual: {
    label: '⚡ Bireysel',
    badgeClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25'
  }
};

export function getItemScore(s) {
  if (!s) return 0;
  if (typeof s.computedScore === 'number' && !Number.isNaN(s.computedScore) && s.computedScore > 0) {
    return s.computedScore;
  }
  if (
    typeof s.scorePercentage === 'number' &&
    !Number.isNaN(s.scorePercentage) &&
    s.scorePercentage > 0
  ) {
    return s.scorePercentage;
  }
  const c = Number(s.correctCount) || 0;
  const w = Number(s.wrongCount) || 0;
  const b = Number(s.blankCount ?? s.emptyCount) || 0;
  const tot = c + w + b || Number(s.totalQuestions) || 0;
  if (tot > 0) return Math.min(100, Math.max(0, Math.round((c / tot) * 100)));
  const raw = Number(s.score);
  if (!Number.isNaN(raw) && raw > 0) return Math.min(100, Math.round(raw));
  return 0;
}

export function computeOverallStats(studentSubmissions = []) {
  const eligibleSubs = studentSubmissions.filter(
    (s) => !s.isPendingApproval && !s.isPendingEval && !s.isRejected
  );
  const total = eligibleSubs.length;
  if (total === 0) {
    return {
      total: 0,
      avgScore: 0,
      maxScore: 0,
      totalQ: 0,
      totalCorrect: 0,
      weakSubjects: 0,
      completedCount: 0
    };
  }

  let sumScore = 0;
  let max = 0;
  let totalQ = 0;
  let totalCorrect = 0;

  eligibleSubs.forEach((s) => {
    sumScore += s.computedScore || 0;
    if ((s.computedScore || 0) > max) max = s.computedScore || 0;
    totalQ += s.totalQuestions || 0;
    totalCorrect += s.correctCount || 0;
  });

  const successRate =
    totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : Math.round(sumScore / total);

  const subjectAvgs = {};
  eligibleSubs.forEach((s) => {
    if (!subjectAvgs[s.subjectKey]) subjectAvgs[s.subjectKey] = { sum: 0, count: 0 };
    subjectAvgs[s.subjectKey].sum += s.computedScore || 0;
    subjectAvgs[s.subjectKey].count++;
  });

  const weakSubjects = Object.values(subjectAvgs).filter(
    (v) => v.count > 0 && v.sum / v.count < 60
  ).length;

  return {
    total,
    avgScore: successRate,
    maxScore: Math.round(max),
    totalQ,
    totalCorrect,
    weakSubjects,
    completedCount: eligibleSubs.filter((s) => s.status !== 'pending_evaluation').length
  };
}

export function computeRadarData(studentSubmissions = []) {
  const map = {};
  SUBJECTS.forEach((s) => {
    map[s] = { sum: 0, count: 0, totalQ: 0, totalCorrect: 0, totalWrong: 0, totalBlank: 0 };
  });

  studentSubmissions.forEach((s) => {
    if (map[s.subjectKey]) {
      map[s.subjectKey].sum += s.computedScore || 0;
      map[s.subjectKey].count++;
      map[s.subjectKey].totalQ += s.totalQuestions || 0;
      map[s.subjectKey].totalCorrect += s.correctCount || 0;
      map[s.subjectKey].totalWrong += s.wrongCount || 0;
      map[s.subjectKey].totalBlank += s.emptyCount || s.blankCount || 0;
    }
  });

  return SUBJECTS.map((s) => {
    const entry = map[s];
    const avg =
      entry.totalQ > 0
        ? Math.round((entry.totalCorrect / entry.totalQ) * 100)
        : entry.count > 0
        ? Math.round(entry.sum / entry.count)
        : 0;

    let short = s;
    if (s === 'Fen Bilimleri') short = 'Fen Bil.';
    else if (s === 'Sosyal Bilgiler') short = 'Sosyal';
    else if (s === 'Genel Testler') short = 'Genel Test';

    const subjectWithPct = entry.count > 0 ? `${short} (%${avg})` : short;

    return {
      subject: short,
      fullSubject: s,
      subjectWithPct,
      value: avg,
      count: entry.count,
      totalQ: entry.totalQ,
      totalCorrect: entry.totalCorrect,
      totalWrong: entry.totalWrong,
      totalBlank: entry.totalBlank,
      theme: getSubjectTheme(s)
    };
  });
}

export function computeTypeBreakdown(studentSubmissions = []) {
  const counts = { physicalExam: 0, homework: 0, book: 0, individual: 0 };
  studentSubmissions.forEach((s) => {
    counts[s.typeKey] = (counts[s.typeKey] || 0) + 1;
  });
  return [
    { name: 'Ödevler', value: counts.homework, fill: '#f97316' },
    { name: 'Kitap Testleri', value: counts.book, fill: '#10b981' },
    { name: 'Denemeler', value: counts.physicalExam, fill: '#8b5cf6' },
    { name: 'Bireysel', value: counts.individual, fill: '#64748b' }
  ].filter((item) => item.value > 0);
}

export function computeSubjectBreakdown(studentSubmissions = []) {
  const map = {};
  studentSubmissions.forEach((s) => {
    const subj = s.subjectKey;
    if (!map[subj]) {
      map[subj] = {
        subj,
        tests: [],
        topics: {},
        totalQ: 0,
        totalCorrect: 0,
        totalWrong: 0,
        totalBlank: 0,
        sumScore: 0
      };
    }
    map[subj].tests.push(s);
    map[subj].totalQ += s.totalQuestions || 0;
    map[subj].totalCorrect += s.correctCount || 0;
    map[subj].totalWrong += s.wrongCount || 0;
    map[subj].totalBlank += s.blankCount || 0;
    map[subj].sumScore += s.computedScore || 0;

    const topicName = s.topicName || s.testName || s.testTitle || 'Genel Konu';
    if (!map[subj].topics[topicName]) {
      map[subj].topics[topicName] = {
        name: topicName,
        totalQ: 0,
        correctQ: 0,
        wrongQ: 0,
        blankQ: 0,
        testCount: 0
      };
    }
    map[subj].topics[topicName].totalQ += s.totalQuestions || 0;
    map[subj].topics[topicName].correctQ += s.correctCount || 0;
    map[subj].topics[topicName].wrongQ += s.wrongCount || 0;
    map[subj].topics[topicName].blankQ += s.blankCount || 0;
    map[subj].topics[topicName].testCount++;
  });

  return Object.values(map)
    .map((entry) => {
      const testCount = entry.tests.length;
      const avgScore =
        entry.totalQ > 0
          ? Math.round((entry.totalCorrect / entry.totalQ) * 100)
          : testCount > 0
          ? Math.round(entry.sumScore / testCount)
          : 0;

      const topicArray = Object.values(entry.topics)
        .map((t) => ({
          ...t,
          accuracy: t.totalQ > 0 ? Math.round((t.correctQ / t.totalQ) * 100) : 0
        }))
        .sort((a, b) => b.accuracy - a.accuracy);

      return { ...entry, avgScore, topicArray };
    })
    .sort((a, b) => b.totalQ - a.totalQ);
}

export function computeTrendData(studentSubmissions = []) {
  const list = [...studentSubmissions].reverse();
  return list.map((s, idx) => {
    const d = s.submittedAt
      ? new Date(s.submittedAt).toLocaleDateString('tr-TR', { month: 'short', day: 'numeric' })
      : `#${idx + 1}`;
    return {
      name: d,
      title: s.testTitle,
      ders: s.subjectKey,
      'Başarı %': s.computedScore,
      Doğru: s.correctCount,
      Yanlış: s.wrongCount,
      Boş: s.blankCount
    };
  });
}

export function filterAndSortSubmissions({
  studentSubmissions = [],
  searchQuery = '',
  subjectFilter = 'all',
  typeFilter = 'all',
  startDate = '',
  endDate = '',
  tableSortBy = 'date_desc'
}) {
  const q = (searchQuery || '').trim().toLowerCase();

  const filteredSubs = studentSubmissions.filter((s) => {
    let titleMatch = true;
    if (q) {
      const fullSearchTarget =
        `${s.testTitle || ''} ${s.bookTitle || ''} ${s.testName || ''} ${s.title || ''} ${s.subjectName || ''} ${s.subjectKey || ''} ${s.unitTopic || ''} ${s.topicName || ''}`.toLowerCase();
      titleMatch = fullSearchTarget.includes(q);
    }

    let subjectMatch = true;
    if (subjectFilter && subjectFilter !== 'all') {
      const sf = subjectFilter.toLowerCase();
      const sSubj = String(s.subjectKey || s.subjectName || s.subject || '').toLowerCase();
      const sFull = String(s.testTitle || s.bookTitle || '').toLowerCase();
      subjectMatch = sSubj.includes(sf) || sFull.includes(sf) || s.subjectKey === subjectFilter;
    }

    let typeMatch = true;
    if (typeFilter && typeFilter !== 'all') {
      if (typeFilter === 'homework') {
        typeMatch =
          s.typeKey === 'homework' ||
          s.sourceType === 'homework' ||
          Boolean(s.hwId || s.homeworkId);
      } else if (typeFilter === 'book') {
        typeMatch =
          s.typeKey === 'book' ||
          s.sourceType === 'book' ||
          Boolean(s.bookTitle || s.bookId || s.bookTestId);
      } else if (typeFilter === 'physicalExam') {
        typeMatch =
          s.typeKey === 'physicalExam' || s.sourceType === 'physicalExam' || Boolean(s.isExam);
      } else if (typeFilter === 'individual') {
        typeMatch =
          s.typeKey === 'individual' ||
          s.sourceType === 'individual' ||
          (!s.hwId && !s.bookTitle && !s.isExam);
      } else {
        typeMatch = s.typeKey === typeFilter;
      }
    }

    let dateMatch = true;
    if (startDate || endDate) {
      const rawDate = s.date || s.submittedAt || s.createdAt;
      const itemYMD = getTurkeyYMD(rawDate);
      if (startDate && itemYMD < startDate) dateMatch = false;
      if (endDate && itemYMD > endDate) dateMatch = false;
    }

    return titleMatch && subjectMatch && typeMatch && dateMatch;
  });

  const sortedSubs = [...filteredSubs].sort((a, b) => {
    const scoreA = getItemScore(a);
    const scoreB = getItemScore(b);
    const totQA =
      (Number(a.correctCount) || 0) +
        (Number(a.wrongCount) || 0) +
        (Number(a.blankCount ?? a.emptyCount) || 0) ||
      Number(a.totalQuestions) ||
      0;
    const totQB =
      (Number(b.correctCount) || 0) +
        (Number(b.wrongCount) || 0) +
        (Number(b.blankCount ?? b.emptyCount) || 0) ||
      Number(b.totalQuestions) ||
      0;
    const dateA = new Date(a.submittedAt || a.date || a.createdAt || 0).getTime();
    const dateB = new Date(b.submittedAt || b.date || b.createdAt || 0).getTime();
    const titleA = String(a.testTitle || a.bookTitle || a.title || '');
    const titleB = String(b.testTitle || b.bookTitle || b.title || '');

    switch (tableSortBy) {
      case 'score_desc':
        return scoreB !== scoreA ? scoreB - scoreA : dateB - dateA;
      case 'score_asc':
        return scoreA !== scoreB ? scoreA - scoreB : dateB - dateA;
      case 'questions_desc':
        return totQB !== totQA ? totQB - totQA : dateB - dateA;
      case 'questions_asc':
        return totQA !== totQB ? totQA - totQB : dateB - dateA;
      case 'date_asc':
        return dateA - dateB;
      case 'name_asc':
        return titleA.localeCompare(titleB, 'tr');
      case 'name_desc':
        return titleB.localeCompare(titleA, 'tr');
      case 'date_desc':
      default:
        return dateB - dateA;
    }
  });

  return { filteredSubs, sortedSubs };
}

export function computeTableTotals(filteredSubs = []) {
  const count = filteredSubs.length;
  const evaluatedSubs = filteredSubs.filter(
    (s) => !s.isPendingEvaluation && (!s.isOpenEnded || s.isEvaluated)
  );
  const totalC = evaluatedSubs.reduce((sum, s) => sum + (Number(s.correctCount) || 0), 0);
  const totalW = evaluatedSubs.reduce((sum, s) => sum + (Number(s.wrongCount) || 0), 0);
  const totalB = evaluatedSubs.reduce(
    (sum, s) => sum + (Number(s.blankCount ?? s.emptyCount) || 0),
    0
  );
  const totalQ = totalC + totalW + totalB;
  const totalNet = Number(
    evaluatedSubs
      .reduce((sum, s) => sum + (Number(s.netScore ?? s.net ?? s.totalNet) || 0), 0)
      .toFixed(2)
  );
  const overallSuccess = totalQ > 0 ? Math.round((totalC / totalQ) * 100) : 0;

  return {
    count,
    totalQ,
    totalC,
    totalW,
    totalB,
    totalNet,
    overallSuccess,
    pendingCount: filteredSubs.length - evaluatedSubs.length
  };
}

export function computeTopTopics(subjectBreakdown = []) {
  const allTopics = [];
  subjectBreakdown.forEach((sb) => {
    sb.topicArray.forEach((t) => {
      allTopics.push({ ...t, subject: sb.subj });
    });
  });
  const valid = allTopics.filter((t) => t.totalQ >= 3);
  const topBestTopics = [...valid].sort((a, b) => b.accuracy - a.accuracy).slice(0, 4);
  const topWeakTopics = [...valid]
    .filter((t) => t.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);
  return { topBestTopics, topWeakTopics };
}

export function computeChartSeriesForSubject(
  subjectBreakdown = [],
  radarData = [],
  selectedSubjFilter = 'all'
) {
  const subjectBarData = subjectBreakdown.map((sb) => ({
    name: sb.subj,
    fullName: sb.subj,
    'Başarı %': sb.avgScore,
    'Soru Sayısı': sb.totalQ,
    totalQ: sb.totalQ,
    Doğru: sb.totalCorrect,
    Yanlış: sb.totalWrong,
    Boş: sb.totalBlank,
    totalCorrect: sb.totalCorrect,
    totalWrong: sb.totalWrong,
    totalBlank: sb.totalBlank,
    barColor: getSubjectTheme(sb.subj).color
  }));

  const subjectPieData = subjectBreakdown
    .filter((sb) => (sb.totalQ || 0) > 0)
    .map((sb) => ({
      name: sb.subj,
      fullName: sb.subj,
      value: sb.totalQ,
      totalQ: sb.totalQ,
      'Soru Sayısı': sb.totalQ,
      'Başarı %': sb.avgScore,
      avgScore: sb.avgScore,
      correctQ: sb.totalCorrect,
      wrongQ: sb.totalWrong,
      blankQ: sb.totalBlank,
      Doğru: sb.totalCorrect,
      Yanlış: sb.totalWrong,
      Boş: sb.totalBlank,
      color: getSubjectTheme(sb.subj).color
    }));

  const activeSubjectObj =
    selectedSubjFilter === 'all'
      ? null
      : subjectBreakdown.find((sb) => sb.subj === selectedSubjFilter) || null;

  const activeSubjectBarData =
    selectedSubjFilter === 'all' || !activeSubjectObj
      ? subjectBarData
      : (activeSubjectObj.topicArray || []).map((t) => ({
          name: t.name,
          fullName: t.name,
          'Başarı %': t.accuracy,
          'Soru Sayısı': t.totalQ,
          totalQ: t.totalQ,
          Doğru: t.correctQ,
          Yanlış: t.wrongQ,
          Boş: t.blankQ,
          totalCorrect: t.correctQ,
          totalWrong: t.wrongQ,
          totalBlank: t.blankQ,
          barColor:
            t.accuracy >= 70
              ? '#10b981'
              : t.accuracy >= 50
              ? getSubjectTheme(selectedSubjFilter).color || '#6366f1'
              : '#ef4444'
        }));

  const activeRadarData =
    selectedSubjFilter === 'all' || !activeSubjectObj
      ? radarData
      : (activeSubjectObj.topicArray || []).map((t) => ({
          subject: t.name.length > 15 ? `${t.name.substring(0, 13)}…` : t.name,
          fullName: t.name,
          name: t.name,
          value: t.accuracy,
          'Başarı %': t.accuracy,
          'Soru Sayısı': t.totalQ,
          totalQ: t.totalQ,
          Doğru: t.correctQ,
          Yanlış: t.wrongQ,
          Boş: t.blankQ,
          totalCorrect: t.correctQ,
          totalWrong: t.wrongQ,
          totalBlank: t.blankQ
        }));

  const topicColors = [
    '#6366f1',
    '#0ea5e9',
    '#10b981',
    '#f59e0b',
    '#ec4899',
    '#8b5cf6',
    '#14b8a6',
    '#f97316',
    '#3b82f6'
  ];

  const activePieData =
    selectedSubjFilter === 'all' || !activeSubjectObj
      ? subjectPieData
      : (activeSubjectObj.topicArray || [])
          .filter((t) => (t.totalQ || 0) > 0)
          .map((t, idx) => ({
            name: t.name,
            fullName: t.name,
            value: t.totalQ,
            totalQ: t.totalQ,
            'Soru Sayısı': t.totalQ,
            'Başarı %': t.accuracy,
            avgScore: t.accuracy,
            correctQ: t.correctQ,
            wrongQ: t.wrongQ,
            blankQ: t.blankQ,
            Doğru: t.correctQ,
            Yanlış: t.wrongQ,
            Boş: t.blankQ,
            color: topicColors[idx % topicColors.length]
          }));

  return {
    activeSubjectObj,
    activeSubjectBarData,
    activeRadarData,
    activePieData
  };
}

export function resolveReviewRoute(s, studentId) {
  if (!s) return null;
  const matchingBook = s.matchedBook;

  const isHtmlOrDigital = Boolean(
    s.isHtml ||
      s.formatType === 'html' ||
      s.contentType === 'html' ||
      s.type === 'html' ||
      s.htmlPayload ||
      s.raw_data?.htmlPayload ||
      s.raw_data?.contentType === 'html' ||
      s.raw_data?.formatType === 'html' ||
      s.sourceType === 'questionBank' ||
      s.metadata?.sourceType === 'questionBank' ||
      s.metadata?.contentType === 'html'
  );

  const isPhysical =
    !isHtmlOrDigital &&
    (s.type === 'physicalExam' ||
      s.typeKey === 'physicalExam' ||
      s.isPhysicalExam ||
      s.isPhysical ||
      s.contentType === 'physicalExam' ||
      isExamBook(s) ||
      isExamBook(matchingBook));

  if (isPhysical) {
    return {
      path: `/physical-exam/${s.hwId || s.bookId || s.testId || s.id}?studentId=${studentId || ''}&submissionId=${s.submissionId || s.id || ''}`,
      state: { from: `/student/results?studentId=${studentId || ''}`, submission: s }
    };
  }

  const targetSubId =
    s.supabaseId || s.submissionId || s.realId || s.id || s.bookTestId || s.testId || s.hwId;
  return {
    path: `/review/${targetSubId}?studentId=${studentId || ''}`,
    state: { from: `/student/results?studentId=${studentId || ''}`, submission: s }
  };
}

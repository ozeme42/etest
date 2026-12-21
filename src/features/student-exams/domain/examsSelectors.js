import { isHomeworkForStudent, isExamBook } from '../../../utils/testResolver';
import { toUUID } from '../../../services/supabaseService';

export const DEFAULT_EXAM_SUBJECTS = {
  Türkçe: { d: '', y: '', b: '', net: '' },
  Matematik: { d: '', y: '', b: '', net: '' },
  'Fen Bilimleri': { d: '', y: '', b: '', net: '' },
  İngilizce: { d: '', y: '', b: '', net: '' },
  'Sosyal Bilgiler/İnkılap Tarihi': { d: '', y: '', b: '', net: '' },
  'Din Kültürü ve Ahlak Bilgisi': { d: '', y: '', b: '', net: '' }
};

export const EXAM_PALETTES = [
  { from: '#8b5cf6', to: '#a78bfa', shadow: 'rgba(139,92,246,0.28)' },
  { from: '#6366f1', to: '#818cf8', shadow: 'rgba(99,102,241,0.28)' },
  { from: '#ec4899', to: '#f472b6', shadow: 'rgba(236,72,153,0.28)' },
  { from: '#0ea5e9', to: '#38bdf8', shadow: 'rgba(14,165,233,0.28)' },
  { from: '#10b981', to: '#34d399', shadow: 'rgba(16,185,129,0.28)' },
  { from: '#f59e0b', to: '#fbbf24', shadow: 'rgba(245,158,11,0.28)' }
];

export const getExamPalette = (i) => EXAM_PALETTES[i % EXAM_PALETTES.length];

export function computeAssignedExamBooks({ homeworks = [], books = [], bookTests = [], submissions = [], currentUser, grades = [] }) {
  const studentId = currentUser?.id;

  const bookAssignments = (homeworks || []).filter((hw) => {
    const isTarget = isHomeworkForStudent(hw, currentUser, grades);
    if (!isTarget) return false;
    const isDirectExam =
      hw.type === 'physicalExam' ||
      hw.contentType === 'physicalExam' ||
      hw.isPhysical ||
      isExamBook(hw) ||
      (hw.subjects && hw.subjects.length > 0);
    const book = hw.bookId ? (books || []).find((b) => String(b.id) === String(hw.bookId)) : null;
    return Boolean(isDirectExam || (book && isExamBook(book)) || isExamBook(hw));
  });

  const studentSubmissions = (submissions || []).filter((s) => {
    if (
      String(s.studentId) !== String(studentId) ||
      s.status === 'in_progress' ||
      s.status === 'draft'
    ) {
      return false;
    }
    const isHwSub = Boolean(
      s.hwId ||
        s.homeworkId ||
        s.isHomework ||
        String(s.testId || '').startsWith('hw_') ||
        String(s.id || '').startsWith('hw_')
    );
    if (isHwSub) {
      const hwId = s.hwId || s.homeworkId || s.testId || s.id;
      const exists = (homeworks || []).some(
        (h) =>
          String(h.id) === String(hwId) ||
          String(h.id) === String(s.hwId) ||
          String(h.id) === String(s.testId)
      );
      if (!exists) return false;
    }
    return true;
  });

  const bookMap = {};
  bookAssignments.forEach((hw) => {
    const book = (books || []).find((b) => String(b.id) === String(hw.bookId) && isExamBook(b));
    const bookKey = book ? String(book.id) : `hw_${hw.id}`;
    const bookTitle = book ? book.title : hw.title;
    const bookSubjects = book ? book.subjects : hw.subjects;

    if (!bookMap[bookKey]) {
      bookMap[bookKey] = {
        ...(book || {}),
        id: book ? book.id : hw.id,
        hwId: hw.id,
        title: bookTitle,
        subjects: bookSubjects,
        assignedHomeworks: [],
        allAssignedTestIds: new Set(),
        allSolvedTestIds: new Set()
      };
    }
    bookMap[bookKey].assignedHomeworks.push(hw);
    if (hw.id) bookMap[bookKey].hwId = hw.id;

    let hwTestIdsRaw = [];
    const hasTestDueDates =
      hw.testDueDates &&
      typeof hw.testDueDates === 'object' &&
      Object.keys(hw.testDueDates).length > 0;

    if (hasTestDueDates) {
      hwTestIdsRaw = Object.entries(hw.testDueDates)
        .filter(([, dStr]) => dStr && String(dStr).trim() !== '')
        .map(([tId]) => tId);
    } else if (Array.isArray(hw.tests) && hw.tests.length > 0) {
      hwTestIdsRaw = hw.tests;
    } else if (hw.title?.includes('(Tüm Kitap Görevi)') && book) {
      hwTestIdsRaw = (bookTests || [])
        .filter((bt) => String(bt.bookId) === String(book.id))
        .map((bt) => bt.id);
    }
    hwTestIdsRaw.forEach((id) => bookMap[bookKey].allAssignedTestIds.add(String(id)));

    const hwDirectSub = (hw.submissions || []).find((s) => String(s.studentId) === String(studentId));
    const evalDirectSub = studentSubmissions.find(
      (s) => String(s.hwId) === String(hw.id) || String(s.testId) === String(hw.id)
    );
    if (hwDirectSub || evalDirectSub) {
      hwTestIdsRaw.forEach((id) => bookMap[bookKey].allSolvedTestIds.add(String(id)));
      bookMap[bookKey].allSolvedTestIds.add(String(hw.id));
    }

    studentSubmissions.forEach((s) => {
      const candidateFields = [
        s.testId,
        s.realTestId,
        s.bookTestId,
        s.metadata?.realTestId,
        s.metadata?.bookTestId,
        s.metadata?.realId,
        s.hwId,
        ...(Array.isArray(s.bookTestIds) ? s.bookTestIds : [])
      ];

      candidateFields.forEach((field) => {
        if (field == null) return;
        const raw = String(field);
        const uuid = toUUID(field);
        if (raw === String(hw.id) || (uuid && String(toUUID(hw.id)) === String(uuid))) {
          hwTestIdsRaw.forEach((id) => bookMap[bookKey].allSolvedTestIds.add(String(id)));
          bookMap[bookKey].allSolvedTestIds.add(raw);
        }
        hwTestIdsRaw.forEach((id) => {
          const strId = String(id);
          const uuidId = toUUID(id);
          if (strId === raw || (uuid && String(uuidId) === String(uuid))) {
            bookMap[bookKey].allSolvedTestIds.add(strId);
          }
        });
      });
    });

    if (hw.dueDate) {
      const d = new Date(hw.dueDate);
      if (!bookMap[bookKey].targetDueDate || d > bookMap[bookKey].targetDueDate) {
        bookMap[bookKey].targetDueDate = d;
      }
    }
  });

  Object.values(bookMap).forEach((b) => {
    b.totalAssignedTests = b.allAssignedTestIds.size;
    b.totalSolvedTests = Math.min(b.allSolvedTestIds.size, b.allAssignedTestIds.size);
    if (b.targetDueDate) {
      b.remainingDays = Math.max(0, Math.ceil((b.targetDueDate.getTime() - Date.now()) / 86400000));
    }

    const bestSubsByHwOrTest = new Map();

    b.assignedHomeworks.forEach((hw) => {
      const hwSub = (hw.submissions || []).find((s) => String(s.studentId) === String(studentId));
      if (hwSub) {
        bestSubsByHwOrTest.set(String(hw.id), {
          id: `hw_${hw.id}`,
          hwId: hw.id,
          testId: hw.id,
          correctCount: hwSub.correctCount ?? hwSub.subjectStats?.totalCorrect ?? 0,
          wrongCount: hwSub.wrongCount ?? hwSub.subjectStats?.totalWrong ?? 0,
          blankCount: hwSub.blankCount ?? hwSub.subjectStats?.totalBlank ?? 0,
          score: hwSub.score ?? hwSub.subjectStats?.totalNet ?? 0,
          totalNet: hwSub.score ?? hwSub.subjectStats?.totalNet ?? null,
          subjectStats: hwSub.subjectStats,
          studentAnswers: hwSub.studentAnswers,
          submittedAt: hwSub.submittedAt
        });
      }
    });

    studentSubmissions.forEach((s) => {
      const candidates = [
        s.testId,
        s.bookTestId,
        s.homeworkId,
        s.hwId,
        s.realTestId,
        s.id,
        s.metadata?.realTestId,
        s.metadata?.hwId,
        ...(Array.isArray(s.bookTestIds) ? s.bookTestIds : [])
      ];

      let belongs = false;
      let matchedHwId = null;
      candidates.forEach((field) => {
        if (!field) return;
        const strF = String(field);
        if (b.allAssignedTestIds.has(strF)) belongs = true;
        b.assignedHomeworks.forEach((hw) => {
          if (
            String(hw.id) === strF ||
            String(toUUID(hw.id)) === strF ||
            String(hw.id) === String(toUUID(strF))
          ) {
            belongs = true;
            matchedHwId = String(hw.id);
          }
        });
      });

      if (belongs) {
        const key = matchedHwId || String(s.realTestId || s.testId || s.bookTestId || b.id);
        const ex = bestSubsByHwOrTest.get(key);
        const sScore = Number(s.score ?? s.computedScore ?? (s.correctCount || 0));
        const exScore = Number(ex?.score ?? ex?.computedScore ?? (ex?.correctCount || 0));
        if (
          !ex ||
          sScore > exScore ||
          (sScore === exScore && new Date(s.submittedAt || 0) > new Date(ex.submittedAt || 0))
        ) {
          bestSubsByHwOrTest.set(key, s);
        }
      }
    });

    let totalCorrect = 0;
    let totalWrong = 0;
    let totalBlank = 0;
    let totalNetSum = 0;
    let hasExplicitNet = false;

    bestSubsByHwOrTest.forEach((sub) => {
      totalCorrect += sub.correctCount ?? sub.correct_count ?? 0;
      totalWrong += sub.wrongCount ?? sub.wrong_count ?? 0;
      totalBlank += sub.blankCount ?? sub.empty_count ?? 0;
      if (sub.subjectStats?.totalNet !== undefined && sub.subjectStats.totalNet !== null) {
        totalNetSum += Number(sub.subjectStats.totalNet);
        hasExplicitNet = true;
      } else if (sub.totalNet !== undefined && sub.totalNet !== null) {
        totalNetSum += Number(sub.totalNet);
        hasExplicitNet = true;
      } else if (typeof sub.score === 'number' && sub.score <= 100) {
        totalNetSum += sub.score;
        hasExplicitNet = true;
      }
    });

    b.totalCorrect = totalCorrect;
    b.totalWrong = totalWrong;
    b.totalBlank = totalBlank;
    b.bestSubsByKey = Object.fromEntries(bestSubsByHwOrTest);

    const hasDirectHwSub = b.assignedHomeworks.some((hw) =>
      (hw.submissions || []).some((s) => String(s.studentId) === String(studentId))
    );
    const hasEvalSub =
      bestSubsByHwOrTest.size > 0 && (totalCorrect > 0 || totalWrong > 0 || totalBlank > 0);
    const isCompleted =
      hasDirectHwSub ||
      hasEvalSub ||
      (b.totalAssignedTests > 0 && b.allSolvedTestIds.size >= b.totalAssignedTests);

    b.progressPct = isCompleted
      ? 100
      : b.totalAssignedTests > 0
      ? Math.round((b.totalSolvedTests / b.totalAssignedTests) * 100)
      : 0;
    b.isCompleted = isCompleted;
    b.penaltyRatio = /lgs|bursluluk/i.test(b.title) ? 3 : 4;
    b.net = hasExplicitNet
      ? parseFloat(totalNetSum.toFixed(2))
      : parseFloat((totalCorrect - totalWrong / b.penaltyRatio).toFixed(2));
  });

  return Object.values(bookMap);
}

export function computeAllExamsList(studentMockExams = [], assignedBooks = []) {
  const list = [];
  studentMockExams.forEach((mock) => {
    if (mock.approvalStatus === 'rejected') return;
    const mScores = mock.scores || {};
    const d = Object.values(mScores).reduce((s, v) => s + (Number(v.d) || 0), 0);
    const y = Object.values(mScores).reduce((s, v) => s + (Number(v.y) || 0), 0);
    const b = Object.values(mScores).reduce((s, v) => s + (Number(v.b) || 0), 0);
    list.push({
      id: mock.id,
      type: 'mock',
      title: mock.title,
      date: mock.date || mock.createdAt?.slice(0, 10),
      d,
      y,
      b,
      net: Number(mock.totalNet || 0),
      isCompleted: true,
      scores: mock.scores,
      original: mock
    });
  });

  assignedBooks.forEach((book) => {
    const bestSubs = Object.values(book.bestSubsByKey || {});
    const primaryHw = book.assignedHomeworks?.[0];
    const isPhysical =
      primaryHw?.type === 'physicalExam' ||
      primaryHw?.contentType === 'physicalExam' ||
      primaryHw?.subjects?.length > 0 ||
      book.bookType === 'exam';

    list.push({
      id: book.id,
      hwId: book.hwId || primaryHw?.id,
      type: 'book',
      isPhysical,
      title: book.title,
      date: primaryHw?.createdAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      d: book.totalCorrect,
      y: book.totalWrong,
      b: book.totalBlank,
      net: book.net,
      isCompleted: book.isCompleted || book.progressPct >= 100,
      progressPct: book.progressPct,
      remainingDays: book.remainingDays,
      subjects: book.subjects || primaryHw?.subjects || [],
      assignedHomeworks: book.assignedHomeworks,
      bestSubs,
      penaltyRatio: book.penaltyRatio,
      original: book
    });
  });

  return list.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function getExamSubjectScores(exam, studentId) {
  const result = {};
  if (!exam) return result;

  if (exam.type === 'mock' && exam.scores) {
    Object.entries(exam.scores).forEach(([sName, sc]) => {
      const d = Number(sc.d) || 0;
      const y = Number(sc.y) || 0;
      const b = Number(sc.b) || 0;
      const net =
        typeof sc.net === 'number' ? sc.net : parseFloat(sc.net || (d - y / 4).toFixed(2));
      result[sName] = { name: sName, d, y, b, net, totalQ: d + y + b };
    });
    return result;
  }

  if (exam.type === 'book') {
    const origBook = exam.original || {};
    const primaryHw = (exam.assignedHomeworks && exam.assignedHomeworks[0]) || {};
    const declaredSubjects = exam.subjects || origBook.subjects || primaryHw.subjects || [];
    let rawStats = null;
    let studentAnswers = null;
    const answerKey = origBook.answerKey || primaryHw.answerKey || {};

    (exam.bestSubs || []).forEach((sub) => {
      if (sub.subjectStats) rawStats = sub.subjectStats;
      if (sub.studentAnswers) studentAnswers = sub.studentAnswers;
    });

    if (!rawStats && primaryHw.submissions) {
      const hwSub = primaryHw.submissions.find((s) => String(s.studentId) === String(studentId));
      if (hwSub) {
        if (hwSub.subjectStats) rawStats = hwSub.subjectStats;
        if (hwSub.studentAnswers) studentAnswers = hwSub.studentAnswers;
      }
    }

    const penalty = exam.penaltyRatio || 3;
    const addStatItem = (sName, correct, wrong, blank, netVal, countVal) => {
      if (
        !sName ||
        ['totalCorrect', 'totalWrong', 'totalBlank', 'totalNet'].includes(sName)
      ) {
        return;
      }
      const d = Number(correct) || 0;
      const y = Number(wrong) || 0;
      const b = Number(blank) || 0;
      const net =
        netVal !== undefined && netVal !== null
          ? Number(netVal)
          : parseFloat((d - y / penalty).toFixed(2));
      result[sName] = {
        name: sName,
        d,
        y,
        b,
        net: parseFloat(net.toFixed(2)),
        totalQ: countVal || d + y + b
      };
    };

    if (Array.isArray(rawStats)) {
      rawStats.forEach((item) => {
        if (item?.name) {
          addStatItem(
            item.name,
            item.correct ?? item.d,
            item.wrong ?? item.y,
            item.blank ?? item.b,
            item.net,
            item.count
          );
        }
      });
    } else if (rawStats && typeof rawStats === 'object') {
      const innerStats = rawStats.subjectStats || rawStats;
      if (Array.isArray(innerStats)) {
        innerStats.forEach((item) => {
          if (item?.name) {
            addStatItem(
              item.name,
              item.correct ?? item.d,
              item.wrong ?? item.y,
              item.blank ?? item.b,
              item.net,
              item.count
            );
          }
        });
      } else {
        Object.entries(innerStats).forEach(([sName, sData]) => {
          if (typeof sData === 'object' && sData !== null) {
            addStatItem(
              sData.name || sName,
              sData.correct ?? sData.d ?? sData.correctCount,
              sData.wrong ?? sData.y ?? sData.wrongCount,
              sData.blank ?? sData.b ?? sData.blankCount,
              sData.net,
              sData.count
            );
          }
        });
      }
    }

    declaredSubjects.forEach((sub) => {
      const sName = typeof sub === 'string' ? sub : sub.name || 'Genel';
      if (!result[sName]) {
        const subAnswers = studentAnswers?.[sName] || [];
        const subKey = answerKey?.[sName] || [];
        const qCount =
          Number(sub.count || sub.questionCount) ||
          Math.max(subAnswers.length, subKey.length, 0);

        if (subAnswers.length > 0 || subKey.length > 0) {
          let d = 0;
          let y = 0;
          let b = 0;
          const limit = Math.max(qCount, subAnswers.length, subKey.length);
          for (let i = 0; i < limit; i++) {
            const ans = subAnswers[i];
            const correct = subKey[i];
            if (!ans) b++;
            else if (ans === correct) d++;
            else y++;
          }
          result[sName] = {
            name: sName,
            d,
            y,
            b,
            net: Math.max(0, parseFloat((d - y / penalty).toFixed(2))),
            totalQ: limit
          };
        } else {
          result[sName] = { name: sName, d: 0, y: 0, b: 0, net: 0, totalQ: qCount };
        }
      }
    });

    if (Object.keys(result).length === 0 && (exam.d || exam.y || exam.b || exam.net)) {
      result['Genel Sınav'] = {
        name: 'Genel Sınav',
        d: exam.d || 0,
        y: exam.y || 0,
        b: exam.b || 0,
        net: Number(exam.net) || 0,
        totalQ: (exam.d || 0) + (exam.y || 0) + (exam.b || 0)
      };
    }
  }

  return result;
}

export function computeOverallExamStats(
  allExamsList = [],
  assignedBooks = [],
  studentMockExams = [],
  studentId
) {
  let totalD = 0;
  let totalY = 0;
  let totalB = 0;
  let totalNet = 0;
  let maxNet = 0;
  const subMap = {};
  const completedExams = allExamsList.filter((e) => e.isCompleted || e.d > 0 || e.y > 0);

  completedExams.forEach((exam) => {
    totalD += exam.d || 0;
    totalY += exam.y || 0;
    totalB += exam.b || 0;
    const n = parseFloat(exam.net || 0);
    totalNet += n;
    if (n > maxNet) maxNet = n;

    const examSubs = getExamSubjectScores(exam, studentId);
    Object.entries(examSubs).forEach(([sName, sc]) => {
      if (!sc || (sc.totalQ === 0 && sc.d === 0 && sc.y === 0 && sc.b === 0)) return;
      if (!subMap[sName]) {
        subMap[sName] = { name: sName, net: 0, count: 0, d: 0, y: 0, b: 0, totalQ: 0 };
      }
      subMap[sName].net += sc.net || 0;
      subMap[sName].d += sc.d || 0;
      subMap[sName].y += sc.y || 0;
      subMap[sName].b += sc.b || 0;
      subMap[sName].totalQ += sc.totalQ || sc.d + sc.y + sc.b;
      subMap[sName].count++;
    });
  });

  const totalQ = totalD + totalY + totalB;
  return {
    total: allExamsList.length,
    completedCount: completedExams.length,
    avgNet: completedExams.length > 0 ? (totalNet / completedExams.length).toFixed(1) : '0',
    maxNet: maxNet.toFixed(1),
    successRate: totalQ > 0 ? Math.round((totalD / totalQ) * 100) : 0,
    totalD,
    totalY,
    totalB,
    totalQ,
    lastDate: completedExams.length > 0 ? completedExams[0].date : '—',
    subjects: Object.values(subMap).sort((a, b) => b.net - a.net),
    bookCount: assignedBooks.length,
    mockCount: studentMockExams.length
  };
}

export function computeExamCharts(allExamsList = [], chartMetric = 'Toplam Net', studentId) {
  const examChartData = allExamsList.slice(0, 15).map((exam, idx) => {
    const d = exam.d || 0;
    const y = exam.y || 0;
    const b = exam.b || 0;
    const totalQ = d + y + b;
    const net = typeof exam.net === 'number' ? exam.net : parseFloat(exam.net || 0);
    return {
      id: exam.id,
      hwId: exam.hwId,
      type: exam.type,
      name:
        exam.title?.length > 14 ? `${exam.title.slice(0, 12)}…` : exam.title || `Deneme ${idx + 1}`,
      fullName: exam.title,
      date: exam.date,
      Doğru: d,
      Yanlış: y,
      Boş: b,
      totalQ,
      net: parseFloat(net.toFixed(2)),
      rate: totalQ > 0 ? Math.round((d / totalQ) * 100) : 0,
      isCompleted: exam.isCompleted,
      original: exam
    };
  });

  const subMap = {};
  const completedExams = allExamsList.filter((e) => e.isCompleted || e.d > 0 || e.y > 0);
  completedExams.forEach((exam) => {
    const examSubs = getExamSubjectScores(exam, studentId);
    Object.entries(examSubs).forEach(([sName, sc]) => {
      if (!sc || (sc.totalQ === 0 && sc.d === 0 && sc.y === 0 && sc.b === 0)) return;
      if (!subMap[sName]) {
        subMap[sName] = {
          name: sName,
          fullName: sName,
          Doğru: 0,
          Yanlış: 0,
          Boş: 0,
          net: 0,
          totalQ: 0,
          examCount: 0
        };
      }
      subMap[sName].Doğru += sc.d || 0;
      subMap[sName].Yanlış += sc.y || 0;
      subMap[sName].Boş += sc.b || 0;
      subMap[sName].net += sc.net || 0;
      subMap[sName].totalQ += sc.totalQ || sc.d + sc.y + sc.b;
      subMap[sName].examCount += 1;
    });
  });

  const examSubjectChartData = Object.values(subMap)
    .map((item) => {
      const totalQ = item.totalQ || item.Doğru + item.Yanlış + item.Boş;
      return {
        ...item,
        totalQ,
        rate: totalQ > 0 ? Math.round((item.Doğru / totalQ) * 100) : 0,
        avgNet: item.examCount > 0 ? parseFloat((item.net / item.examCount).toFixed(2)) : 0,
        net: parseFloat(item.net.toFixed(2))
      };
    })
    .sort((a, b) => b.totalQ - a.totalQ);

  const trendData = [...completedExams].reverse().map((exam) => {
    let net = exam.net;
    if (chartMetric !== 'Toplam Net') {
      const examSubs = getExamSubjectScores(exam, studentId);
      net = examSubs[chartMetric] ? examSubs[chartMetric].net : 0;
    }
    return {
      name: exam.title?.length > 14 ? `${exam.title.slice(0, 12)}…` : exam.title,
      fullName: exam.title,
      date: exam.date,
      Net: parseFloat(net !== undefined && net !== null ? Number(net).toFixed(2) : 0)
    };
  });

  return { examChartData, examSubjectChartData, trendData };
}

/**
 * Deneme analizleri için hedef net, trend ve ders bazlı kayıp içgörüleri üretir.
 * Veri yoksa güvenli boş sonuç döner; bileşenler bu durumu boş durum olarak gösterir.
 */
export function computeExamInsights({
  allExamsList = [],
  overallStats = null,
  targetNet = null,
  studentId
} = {}) {
  const safeTarget =
    typeof targetNet === 'number' && Number.isFinite(targetNet) && targetNet > 0
      ? targetNet
      : null;

  const completedExams = (allExamsList || [])
    .filter((e) => e.isCompleted || e.d > 0 || e.y > 0)
    .slice()
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const subjects = (overallStats?.subjects || [])
    .map((sub) => {
      const totalQ = sub.totalQ || 0;
      const d = sub.d || 0;
      const y = sub.y || 0;
      const b = sub.b || 0;
      const count = sub.count || 0;
      return {
        ...sub,
        d,
        y,
        b,
        totalQ,
        accuracy: totalQ > 0 ? Math.round((d / totalQ) * 100) : 0,
        wrongPct: totalQ > 0 ? Math.round((y / totalQ) * 100) : 0,
        blankPct: totalQ > 0 ? Math.round((b / totalQ) * 100) : 0,
        avgNet: count > 0 ? parseFloat((sub.net / count).toFixed(1)) : 0,
        avgWrong: count > 0 ? parseFloat((y / count).toFixed(1)) : 0,
        avgBlank: count > 0 ? parseFloat((b / count).toFixed(1)) : 0,
        avgLoss: count > 0 ? parseFloat(((y + b) / count).toFixed(1)) : 0
      };
    })
    .filter((sub) => sub.totalQ > 0 || sub.d > 0 || sub.y > 0 || sub.b > 0)
    .sort((a, b) => b.totalQ - a.totalQ);

  if (completedExams.length === 0) {
    return {
      hasData: false,
      completedCount: 0,
      targetNet: safeTarget,
      targetGap: null,
      targetReached: false,
      targetProgressPct: safeTarget ? 0 : null,
      latestExam: null,
      latestNet: null,
      prevNet: null,
      trendDelta: null,
      trendDirection: 'flat',
      recentDelta: null,
      recentCount: 0,
      subjects,
      weakestSubject: null,
      strongestSubject: null,
      latestSubjectLoss: null,
      latestBestSubject: null
    };
  }

  const latestExam = completedExams[0];
  const latestNet = parseFloat(latestExam.net || 0);
  const prevExam = completedExams[1] || null;
  const prevNet = prevExam ? parseFloat(prevExam.net || 0) : null;
  const trendDelta = prevExam ? parseFloat((latestNet - prevNet).toFixed(2)) : null;

  let targetGap = null;
  let targetReached = false;
  let targetProgressPct = null;
  if (safeTarget != null) {
    targetGap = parseFloat((latestNet - safeTarget).toFixed(2));
    targetReached = targetGap >= 0;
    targetProgressPct = Math.max(
      0,
      Math.min(100, Math.round((latestNet / safeTarget) * 100))
    );
  }

  const weakestSubject =
    subjects.length > 0
      ? [...subjects].sort((a, b) => a.accuracy - b.accuracy || b.avgLoss - a.avgLoss)[0]
      : null;
  const strongestSubject =
    subjects.length > 0 ? [...subjects].sort((a, b) => b.accuracy - a.accuracy)[0] : null;

  const latestSubs = getExamSubjectScores(latestExam, studentId);
  let latestSubjectLoss = null;
  let latestBestSubject = null;
  Object.values(latestSubs).forEach((sc) => {
    if (!sc) return;
    const totalQ = sc.totalQ || (sc.d || 0) + (sc.y || 0) + (sc.b || 0);
    if (totalQ === 0 && !sc.d && !sc.y && !sc.b) return;
    const d = sc.d || 0;
    const y = sc.y || 0;
    const b = sc.b || 0;
    const row = {
      name: sc.name,
      d,
      y,
      b,
      totalQ,
      net: sc.net || 0,
      lost: y + b,
      accuracy: totalQ > 0 ? Math.round((d / totalQ) * 100) : 0
    };
    if (!latestSubjectLoss || row.lost > latestSubjectLoss.lost) latestSubjectLoss = row;
    if (!latestBestSubject || row.accuracy > latestBestSubject.accuracy) {
      latestBestSubject = row;
    }
  });

  const recent = completedExams.slice(0, 3);
  let recentDelta = null;
  if (recent.length >= 2) {
    const newestNet = parseFloat(recent[0].net || 0);
    const oldestNet = parseFloat(recent[recent.length - 1].net || 0);
    recentDelta = parseFloat((newestNet - oldestNet).toFixed(2));
  }

  return {
    hasData: true,
    completedCount: completedExams.length,
    targetNet: safeTarget,
    targetGap,
    targetReached,
    targetProgressPct,
    latestExam,
    latestNet,
    prevNet,
    trendDelta,
    trendDirection: trendDelta == null ? 'flat' : trendDelta > 0 ? 'up' : trendDelta < 0 ? 'down' : 'flat',
    recentDelta,
    recentCount: recent.length,
    subjects,
    weakestSubject,
    strongestSubject,
    latestSubjectLoss,
    latestBestSubject
  };
}

export function computeExamMistakeStats({
  allExamsList = [],
  submissions = [],
  homeworks = [],
  overallStats,
  studentId
}) {
  const studentIdStr = String(studentId || '');
  const studentUuidStr = String(toUUID(studentId) || '');

  const reasonDefs = {
    '⚡ İşlem Hatası': { key: '⚡ İşlem Hatası', color: '#d97706', count: 0 },
    '⚠️ Dikkat Kaybı': { key: '⚠️ Dikkat Kaybı', color: '#e11d48', count: 0 },
    '📖 Formül / Bilgi': { key: '📖 Formül / Bilgi', color: '#0284c7', count: 0 },
    '🧠 Konu Eksiği': { key: '🧠 Konu Eksiği', color: '#7c3aed', count: 0 },
    '⏱️ Zaman Yetmedi': { key: '⏱️ Zaman Yetmedi', color: '#db2777', count: 0 }
  };

  const matchReason = (raw) =>
    Object.keys(reasonDefs).find(
      (rk) =>
        raw.includes(rk) ||
        rk.includes(raw) ||
        (raw.includes('İşlem') && rk.includes('İşlem')) ||
        (raw.includes('Dikkat') && rk.includes('Dikkat')) ||
        (raw.includes('Formül') && rk.includes('Formül')) ||
        (raw.includes('Konu') && rk.includes('Konu')) ||
        (raw.includes('Zaman') && rk.includes('Zaman'))
    );

  const validExamIdSet = new Set();
  allExamsList.forEach((e) => {
    [e.id, e.hwId].forEach((val) => {
      if (!val) return;
      validExamIdSet.add(String(val));
      const u = toUUID(val);
      if (u) validExamIdSet.add(String(u));
    });
    (e.assignedHomeworks || []).forEach((ah) => {
      if (!ah.id) return;
      validExamIdSet.add(String(ah.id));
      const u = toUUID(ah.id);
      if (u) validExamIdSet.add(String(u));
    });
  });

  const isKeyForExam = (k) => {
    if (!k) return false;
    const lower = k.toLowerCase();
    if (lower.includes('deneme') || lower.includes('hazir_bulunusluk') || lower.includes('hazır')) {
      return true;
    }
    for (const id of validExamIdSet) {
      if (id && k.includes(id)) return true;
    }
    return false;
  };

  const questionsList = [];
  const countedKeys = new Set();

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('mistake_reasons_') || !isKeyForExam(k)) continue;
      const valStr = localStorage.getItem(k);
      if (!valStr) continue;
      try {
        const parsed = JSON.parse(valStr);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([subKey, reason]) => {
            if (!reason || typeof reason !== 'string') return;
            const dedupeKey = `${k}_${subKey}`;
            if (countedKeys.has(dedupeKey)) return;
            countedKeys.add(dedupeKey);
            const matchedKey = matchReason(reason);
            if (matchedKey) {
              reasonDefs[matchedKey].count++;
              questionsList.push({
                id: dedupeKey,
                subject: subKey.includes('_') ? subKey.split('_')[0] : 'Deneme',
                qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
                reason: matchedKey,
                def: reasonDefs[matchedKey]
              });
            }
          });
        }
      } catch {}
    }
  } catch {}

  (submissions || []).forEach((sub) => {
    const isMatch =
      String(sub.studentId) === studentIdStr ||
      (studentUuidStr && String(sub.studentId) === studentUuidStr);
    if (!isMatch || sub.status === 'in_progress' || sub.status === 'draft') return;
    const isExam =
      sub.type === 'physicalExam' ||
      sub.contentType === 'physicalExam' ||
      sub.isPhysical ||
      validExamIdSet.has(String(sub.testId)) ||
      validExamIdSet.has(String(sub.hwId)) ||
      validExamIdSet.has(String(sub.id));
    if (!isExam || !sub.mistakeReasons || typeof sub.mistakeReasons !== 'object') return;

    Object.entries(sub.mistakeReasons).forEach(([subKey, reason]) => {
      if (!reason || typeof reason !== 'string') return;
      const dedupeKey = `sub_${sub.id || sub.testId}_${subKey}`;
      if (countedKeys.has(dedupeKey)) return;
      countedKeys.add(dedupeKey);
      const matchedKey = matchReason(reason);
      if (matchedKey) {
        reasonDefs[matchedKey].count++;
        questionsList.push({
          id: dedupeKey,
          examTitle: sub.testTitle || sub.title || 'Deneme',
          subject: subKey.includes('_') ? subKey.split('_')[0] : 'Deneme',
          qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
          reason: matchedKey,
          def: reasonDefs[matchedKey]
        });
      }
    });
  });

  (homeworks || []).forEach((hw) => {
    if (!validExamIdSet.has(String(hw.id)) && hw.type !== 'physicalExam') return;
    (hw.submissions || []).forEach((hs) => {
      const isMatch =
        String(hs.studentId) === studentIdStr ||
        (studentUuidStr && String(hs.studentId) === studentUuidStr);
      if (!isMatch || !hs.mistakeReasons || typeof hs.mistakeReasons !== 'object') return;
      Object.entries(hs.mistakeReasons).forEach(([subKey, reason]) => {
        if (!reason || typeof reason !== 'string') return;
        const dedupeKey = `hw_${hw.id}_${subKey}`;
        if (countedKeys.has(dedupeKey)) return;
        countedKeys.add(dedupeKey);
        const matchedKey = matchReason(reason);
        if (matchedKey) {
          reasonDefs[matchedKey].count++;
          questionsList.push({
            id: dedupeKey,
            examTitle: hw.title || 'Deneme',
            subject: subKey.includes('_') ? subKey.split('_')[0] : hw.subject || 'Deneme',
            qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
            reason: matchedKey,
            def: reasonDefs[matchedKey]
          });
        }
      });
    });
  });

  const totalWrongAndBlank = (overallStats?.totalY || 0) + (overallStats?.totalB || 0);
  const totalClassified = Object.values(reasonDefs).reduce((acc, r) => acc + r.count, 0);
  return {
    reasonDefs,
    totalWrongAndBlank,
    totalClassified,
    unclassifiedCount: Math.max(0, totalWrongAndBlank - totalClassified),
    questionsList
  };
}

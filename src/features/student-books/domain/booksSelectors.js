import { toUUID } from '../../../services/supabaseService';
import { isDeletedItem } from '../../../services/unifiedResultAdapter';
import {
  isHomeworkForStudent,
  isSubmissionMatchingBookTest,
  isExamBook,
  isStandardOrMixedBook,
  createCompositeTestKey,
  getSubmissionCompositeKey,
  sortBookTestsInOrder
} from '../../../utils/testResolver';

const normClean = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();

/**
 * Returns book rank metadata from completion percentage.
 */
export function getBookRank(pct = 0) {
  if (pct >= 100) return { level: 5, label: '👑 Şampiyon', tone: 'emerald' };
  if (pct >= 75) return { level: 4, label: '⚡ Efsane', tone: 'violet' };
  if (pct >= 50) return { level: 3, label: '🛡️ Usta', tone: 'sky' };
  if (pct >= 25) return { level: 2, label: '⚔️ Çırak', tone: 'amber' };
  return { level: 1, label: '🌱 Başlangıç', tone: 'indigo' };
}

/**
 * Filters homeworks belonging to standard/tracked books for the active student.
 */
export function filterBookAssignments({ homeworks = [], activeStudent, grades = [] }) {
  if (!activeStudent) return [];
  return homeworks.filter((hw) => {
    if (!hw || isExamBook(hw)) return false;
    const raw = hw.raw_data || {};
    const isBookHw =
      hw.isBookAssignment ||
      raw.isBookAssignment ||
      hw.bookId ||
      raw.bookId ||
      hw.sourceType === 'trackedBook' ||
      hw.title?.includes('(Tüm Kitap') ||
      hw.title?.includes('(Kendi Eklediğim)');
    if (!isBookHw) return false;
    return isHomeworkForStudent(hw, activeStudent, grades);
  });
}

/**
 * Collects and deduplicates submissions for the student across EvaluationContext and HomeworkContext.
 */
export function filterBookStudentSubmissions({ submissions = [], homeworks = [], allStudentIds }) {
  const seenSubKeys = new Set();
  const list = [];

  (submissions || []).forEach((s) => {
    if (!s || isDeletedItem(s)) return;
    const sId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
    const isMatch = allStudentIds.has(sId) || (toUUID(sId) && allStudentIds.has(toUUID(sId)));
    if (!isMatch || s.status === 'in_progress' || s.status === 'draft') return;
    if (
      s.isManual &&
      (s.approvalStatus === 'pending' ||
        s.approvalStatus === 'rejected' ||
        s.isApproved === false ||
        s.status === 'pending_approval' ||
        s.status === 'rejected')
    ) {
      return;
    }

    list.push(s);
    if (s.id) seenSubKeys.add(String(s.id));
    if (s.test_id) seenSubKeys.add(`test_${s.test_id}`);
    if (s.testId) seenSubKeys.add(`test_${s.testId}`);
    if (s.bookTestId) seenSubKeys.add(`test_${s.bookTestId}`);
  });

  (homeworks || []).forEach((hw) => {
    const hwSubs = hw.submissions || hw.raw_data?.submissions || [];
    (hwSubs || []).forEach((sub) => {
      if (!sub || isDeletedItem(sub)) return;
      const sId = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
      const isMatch = allStudentIds.has(sId) || (toUUID(sId) && allStudentIds.has(toUUID(sId)));
      if (!isMatch || sub.status === 'in_progress' || sub.status === 'draft') return;

      const subId = sub.id ? String(sub.id) : null;
      const subTId = sub.testId ? `test_${sub.testId}` : sub.test_id ? `test_${sub.test_id}` : null;
      const subBtId = sub.bookTestId ? `test_${sub.bookTestId}` : null;

      if ((subId && seenSubKeys.has(subId)) || (subTId && seenSubKeys.has(subTId)) || (subBtId && seenSubKeys.has(subBtId))) {
        return;
      }

      list.push(sub);
      if (subId) seenSubKeys.add(subId);
      if (subTId) seenSubKeys.add(subTId);
      if (subBtId) seenSubKeys.add(subBtId);
    });
  });

  return list;
}

/**
 * Computes assigned/owned books with multi-level O(1) submission matching and stats.
 */
export function buildAssignedBooksWithStats({
  bookAssignments = [],
  books = [],
  bookTests = [],
  studentSubmissions = [],
  allStudentIds,
  isStudentUser = true,
  selectedStudentId = null
}) {
  const bookMap = {};
  const getNormKey = (b) =>
    `${String(b.title || '').trim().toLowerCase().replace(/\s+/g, ' ')}___${String(b.publisher || '').trim().toLowerCase().replace(/\s+/g, ' ')}`;

  if (!isStudentUser && !selectedStudentId) {
    books.filter(isStandardOrMixedBook).forEach((b) => {
      const k = getNormKey(b);
      if (!bookMap[k]) bookMap[k] = { ...b, assignedHomeworks: [] };
    });
  }

  bookAssignments.forEach((hw) => {
    const raw = hw.raw_data || {};
    if (isExamBook(hw)) return;
    const targetBookId = String(hw.bookId || raw.bookId || '');

    let book = books.find((b) => {
      if (!isStandardOrMixedBook(b)) return false;
      const bId = String(b.id || '');
      return (
        targetBookId &&
        (bId === targetBookId ||
          toUUID(bId) === targetBookId ||
          bId === toUUID(targetBookId) ||
          (toUUID(bId) && toUUID(bId) === toUUID(targetBookId)))
      );
    });

    if (!book && hw.title) {
      const cleanTitle = hw.title
        .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
        .replace(/\s*\(Tüm Kitap\)/gi, '')
        .replace(/\s*\(Kendi Eklediğim\)/gi, '')
        .trim()
        .toLowerCase();
      book = books.find((b) => {
        const bT = String(b.title || '').toLowerCase().trim();
        return isStandardOrMixedBook(b) && (cleanTitle.includes(bT) || bT.includes(cleanTitle));
      });
    }

    if (!book && Array.isArray(hw.tests) && hw.tests.length > 0) {
      const matchedBt = bookTests.find((bt) => hw.tests.includes(bt.id) || (toUUID(bt.id) && hw.tests.includes(toUUID(bt.id))));
      if (matchedBt) {
        const mBId = String(matchedBt.bookId || matchedBt.book_id || '');
        book = books.find((b) => (String(b.id) === mBId || (toUUID(b.id) && toUUID(b.id) === toUUID(mBId))) && isStandardOrMixedBook(b));
      }
    }

    if (book) {
      const k = getNormKey(book);
      if (!bookMap[k]) bookMap[k] = { ...book, assignedHomeworks: [] };
      bookMap[k].assignedHomeworks.push(hw);
      if (hw.dueDate) {
        const dueDate = new Date(hw.dueDate);
        if (!bookMap[k].targetDueDate || dueDate > bookMap[k].targetDueDate) bookMap[k].targetDueDate = dueDate;
      }
    }
  });

  books.filter(isStandardOrMixedBook).forEach((b) => {
    const isOwner = (b.studentId && allStudentIds.has(String(b.studentId))) || (b.userId && allStudentIds.has(String(b.userId)));
    const isCreator = b.createdBy && allStudentIds.has(String(b.createdBy));
    const isDirect =
      (Array.isArray(b.assignedStudents) && b.assignedStudents.some((sid) => allStudentIds.has(String(sid)))) ||
      (Array.isArray(b.targetIds) && b.targetIds.some((tid) => allStudentIds.has(String(tid))));
    if (isOwner || isCreator || isDirect) {
      const k = getNormKey(b);
      if (!bookMap[k]) bookMap[k] = { ...b, assignedHomeworks: [] };
    }
  });

  // Pre-index submissions
  const solvedSubsMap = new Map();
  studentSubmissions.forEach((s) => {
    const compKey = getSubmissionCompositeKey(s);
    const score = Number(s.score || s.computedScore || (s.correct_count ?? s.correctCount ?? s.correct ?? 0));
    if (compKey) {
      const existing = solvedSubsMap.get(compKey);
      const exScore = Number(existing?.score || existing?.computedScore || (existing?.correct_count ?? existing?.correctCount ?? existing?.correct ?? 0));
      if (!existing || score >= exScore) solvedSubsMap.set(compKey, s);
    }

    const sBId = String(s.bookId || s.metadata?.bookId || '');
    const sTopicId = String(s.topicId || s.topic_id || s.metadata?.topicId || '').trim();
    const sTopicName = normClean(s.unitTopic || s.unit || s.unitName || s.topic || s.topicName || s.metadata?.unitTopic || s.metadata?.topicName || '');
    const sTopicNum = sTopicName.match(/(\d+)/)?.[1] || '';

    const matchIds = [s.testId, s.test_id, s.bookTestId, s.realTestId, s.metadata?.testId, s.metadata?.bookTestId, s.metadata?.realTestId];
    if (Array.isArray(s.bookTestIds)) matchIds.push(...s.bookTestIds);

    matchIds.forEach((id) => {
      if (!id) return;
      const strId = String(id);
      const cleanId = strId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      const u = toUUID(strId);

      if (!solvedSubsMap.has(strId)) solvedSubsMap.set(strId, s);
      if (cleanId && !solvedSubsMap.has(cleanId)) solvedSubsMap.set(cleanId, s);
      if (u && !solvedSubsMap.has(u)) solvedSubsMap.set(u, s);

      if (sBId) {
        if (sTopicId) {
          solvedSubsMap.set(`${sBId}:::top_${sTopicId}:::${strId}`, s);
          solvedSubsMap.set(`${sBId}:::top_${sTopicId}:::${cleanId}`, s);
        }
        if (sTopicName) {
          solvedSubsMap.set(`${sBId}:::top_${sTopicName}:::${strId}`, s);
          solvedSubsMap.set(`${sBId}:::top_${sTopicName}:::${cleanId}`, s);
        }
        if (sTopicNum) {
          solvedSubsMap.set(`${sBId}:::u${sTopicNum}:::${strId}`, s);
          solvedSubsMap.set(`${sBId}:::u${sTopicNum}:::${cleanId}`, s);
        }
        solvedSubsMap.set(`${sBId}:::${strId}`, s);
        if (cleanId && cleanId !== strId) solvedSubsMap.set(`${sBId}:::${cleanId}`, s);
        if (u) solvedSubsMap.set(`${sBId}:::${u}`, s);

        const sBUuid = toUUID(sBId);
        if (sBUuid && sBUuid !== sBId) {
          solvedSubsMap.set(`${sBUuid}:::${strId}`, s);
          if (cleanId && cleanId !== strId) solvedSubsMap.set(`${sBUuid}:::${cleanId}`, s);
        }
      }
    });
  });

  // Pre-index bookTests by bookId AND build global testId -> bookId map in O(T)
  const bookTestsByBookId = new Map();
  const globalTestIdToBookId = new Map();
  bookTests.forEach((bt) => {
    const bId = String(bt.bookId || bt.book_id || '');
    if (!bId) return;
    const bUuid = toUUID(bId);
    if (!bookTestsByBookId.has(bId)) bookTestsByBookId.set(bId, []);
    bookTestsByBookId.get(bId).push(bt);
    if (bUuid && bUuid !== bId) {
      if (!bookTestsByBookId.has(bUuid)) bookTestsByBookId.set(bUuid, []);
      bookTestsByBookId.get(bUuid).push(bt);
    }
    const btIdStr = String(bt.id || '');
    if (btIdStr) {
      const btClean = btIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      globalTestIdToBookId.set(btIdStr, bId);
      if (btClean) globalTestIdToBookId.set(btClean, bId);
      const btU = toUUID(btIdStr);
      if (btU) globalTestIdToBookId.set(btU, bId);
    }
  });

  return Object.values(bookMap).map((b) => {
    const bId = String(b.id);
    const bUuid = String(toUUID(b.id) || '');
    const rawSubjects = b.subjects && b.subjects.length > 0 ? b.subjects : b.raw_data?.subjects || [];
    const subjects = rawSubjects.filter((s) => s && s.name);

    const dedup = new Map();
    const testsForBook = bookTestsByBookId.get(bId) || (bUuid ? bookTestsByBookId.get(bUuid) : null) || [];
    testsForBook.forEach((t) => {
      const key = `${String(t.subjectId || t.subject_id || 'direct').trim().toLowerCase()}___${String(t.topicId || t.topic_id || 'direct').trim().toLowerCase()}___${String(t.name || t.title || '').trim().toLowerCase()}`;
      if (!dedup.has(key)) dedup.set(key, t);
    });
    const testsInBook = sortBookTestsInOrder(Array.from(dedup.values()), b);
    const totalBookTests = testsInBook.length > 0 ? testsInBook.length : b.total_tests || b.totalTests || 1;

    const bookTestIdsSet = new Set();
    testsInBook.forEach((t) => {
      const idStr = String(t.id);
      bookTestIdsSet.add(idStr);
      bookTestIdsSet.add(idStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, ''));
      const u = toUUID(idStr);
      if (u) bookTestIdsSet.add(u);
    });
    const bookSubjectNamesSet = new Set(subjects.map((s) => normClean(s.name)).filter(Boolean));

    const bookSubs = studentSubmissions.filter((s) => {
      const sBId = String(s.bookId || s.metadata?.bookId || '');
      if (sBId) return sBId === bId || (bUuid && toUUID(sBId) === bUuid);
      const sTestId = String(s.testId || s.test_id || s.bookTestId || s.realTestId || s.metadata?.testId || '');
      const sClean = sTestId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      if (sTestId && (bookTestIdsSet.has(sTestId) || bookTestIdsSet.has(sClean))) return true;
      // Never leak a submission whose testId explicitly belongs to a different tracked book
      const knownOwnerBookId = (sTestId && globalTestIdToBookId.get(sTestId)) || (sClean && globalTestIdToBookId.get(sClean));
      if (knownOwnerBookId && knownOwnerBookId !== bId && (!bUuid || toUUID(knownOwnerBookId) !== bUuid)) {
        return false;
      }
      const sBookTitle = normClean(s.bookTitle || s.metadata?.bookTitle || '');
      if (sBookTitle) return normClean(b.title).includes(sBookTitle);
      const sSubj = normClean(s.subject || s.subjectName || s.metadata?.subject || s.metadata?.subjectName || s.lesson || '');
      return Boolean(sSubj && bookSubjectNamesSet.has(sSubj));
    });

    const subjectsMap = new Map();
    const topicsMap = new Map();
    subjects.forEach((s) => {
      subjectsMap.set(String(s.id), s);
      (s.topics || []).forEach((tp) => topicsMap.set(String(tp.id), tp));
    });

    const matchedSubByTestId = new Map();
    const unmatchedSubs = new Set(bookSubs);

    const contextualTests = testsInBook.map((t) => {
      const tSubjId = String(t.subject_id || t.subjectId || '');
      const tTopId = String(t.topic_id || t.topicId || '');
      const parentSubj = tSubjId ? subjectsMap.get(tSubjId) : null;
      const parentTopic = tTopId ? topicsMap.get(tTopId) || (parentSubj?.topics || []).find((tp) => String(tp.id) === tTopId) : null;

      const ctxTest = {
        ...t,
        subject: parentSubj?.name || t.subject || t.subjectName || '',
        subjectName: parentSubj?.name || t.subject || t.subjectName || '',
        unit: parentTopic?.name || t.unit || t.unitName || '',
        unitName: parentTopic?.name || t.unit || t.unitName || '',
        bookId: b.id,
        bookTitle: b.title
      };

      const tIdStr = String(t.id);
      const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      const tUuid = toUUID(tIdStr);
      const tCompKey = createCompositeTestKey(b.title, ctxTest.subject, ctxTest.unit, t.name || t.title);
      const bTopicName = normClean(ctxTest.unit || parentTopic?.name || '');
      const bTopicNum = bTopicName.match(/(\d+)/)?.[1] || '';

      const candidate =
        (tCompKey && solvedSubsMap.get(tCompKey)) ||
        solvedSubsMap.get(`${bId}:::${tIdStr}`) ||
        solvedSubsMap.get(`${bId}:::${tCleanId}`) ||
        (tUuid ? solvedSubsMap.get(`${bId}:::${tUuid}`) : null) ||
        (bUuid ? solvedSubsMap.get(`${bUuid}:::${tIdStr}`) : null) ||
        (bUuid ? solvedSubsMap.get(`${bUuid}:::${tCleanId}`) : null) ||
        solvedSubsMap.get(tIdStr) ||
        solvedSubsMap.get(tCleanId) ||
        (tTopId && solvedSubsMap.get(`${bId}:::top_${tTopId}:::${tIdStr}`)) ||
        (bTopicName && solvedSubsMap.get(`${bId}:::top_${bTopicName}:::${tIdStr}`)) ||
        (bTopicNum && solvedSubsMap.get(`${bId}:::u${bTopicNum}:::${tIdStr}`));

      if (candidate && isSubmissionMatchingBookTest(candidate, ctxTest, testsInBook, books)) {
        matchedSubByTestId.set(t.id, candidate);
        unmatchedSubs.delete(candidate);
      }

      return ctxTest;
    });

    if (unmatchedSubs.size > 0) {
      for (const sub of Array.from(unmatchedSubs)) {
        const found = contextualTests.find((t) => !matchedSubByTestId.has(t.id) && isSubmissionMatchingBookTest(sub, t, testsInBook, books));
        if (found) {
          matchedSubByTestId.set(found.id, sub);
          unmatchedSubs.delete(sub);
        }
      }
    }

    let totalCorrect = 0;
    let totalWrong = 0;
    let totalBlank = 0;
    let totalSolvedTests = 0;
    let nextIncompleteTest = null;

    contextualTests.forEach((ctxTest) => {
      const sub = matchedSubByTestId.get(ctxTest.id);
      if (sub) {
        totalSolvedTests++;
        totalCorrect += Number(sub.correct_count ?? sub.correctCount ?? sub.correct ?? 0);
        totalWrong += Number(sub.wrong_count ?? sub.wrongCount ?? sub.wrong ?? 0);
        totalBlank += Number(sub.empty_count ?? sub.blankCount ?? sub.blank ?? 0);
      } else if (!nextIncompleteTest) {
        nextIncompleteTest = ctxTest;
      }
    });

    const remainingDays = b.targetDueDate ? Math.max(0, Math.ceil((b.targetDueDate.getTime() - Date.now()) / 86400000)) : undefined;
    const totalQuestions = totalCorrect + totalWrong + totalBlank;
    const successRate = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const progressPct = totalBookTests > 0 ? Math.min(100, Math.round((totalSolvedTests / totalBookTests) * 100)) : 0;
    const primarySubject = subjects[0]?.name || b.subject || b.title || 'Genel';
    const testList = contextualTests.map((t) => ({
      id: t.id,
      name: t.name || t.title || 'Test',
      subject: t.subject || t.subjectName || '',
      unit: t.unit || t.unitName || '',
      questionCount: Number(t.questionCount || t.question_count || 0) || 0,
      solved: matchedSubByTestId.has(t.id)
    }));

    return {
      ...b,
      primarySubject,
      testList,
      nextIncompleteTest,
      remainingDays,
      totalAssignedTests: totalBookTests,
      totalBookTests,
      totalSolvedTests,
      totalCorrect,
      totalWrong,
      totalBlank,
      successRate,
      progressPct
    };
  });
}

/**
 * Computes overall KPI summary across all assigned books.
 */
export function computeOverallBookStats(assignedBooks = []) {
  let totalD = 0;
  let totalY = 0;
  let totalB = 0;
  let totalAssigned = 0;
  let totalSolved = 0;

  assignedBooks.forEach((b) => {
    totalD += b.totalCorrect || 0;
    totalY += b.totalWrong || 0;
    totalB += b.totalBlank || 0;
    totalAssigned += b.totalAssignedTests || 0;
    totalSolved += b.totalSolvedTests || 0;
  });

  const totalQ = totalD + totalY + totalB;
  const completedBooks = assignedBooks.filter((b) => b.progressPct >= 100).length;
  const urgentBooks = assignedBooks.filter((b) => b.remainingDays !== undefined && b.remainingDays <= 5 && b.progressPct < 100).length;

  return {
    totalD,
    totalY,
    totalB,
    totalQ,
    successRate: totalQ > 0 ? Math.round((totalD / totalQ) * 100) : 0,
    progressRate: totalAssigned > 0 ? Math.round((totalSolved / totalAssigned) * 100) : 0,
    totalAssigned,
    totalSolved,
    totalBooks: assignedBooks.length,
    completedBooks,
    urgentBooks,
    totalXp: totalSolved * 25 + completedBooks * 100
  };
}

/**
 * Builds book-level and subject-level chart data for Grafikler tab.
 */
export function buildBooksChartsData({ assignedBooks = [], bookTests = [], studentSubmissions = [], homeworks = [], allStudentIds }) {
  const bookChartData = assignedBooks.map((b) => {
    const d = b.totalCorrect || 0;
    const y = b.totalWrong || 0;
    const bl = b.totalBlank || 0;
    const totalQ = d + y + bl;
    return {
      id: b.id,
      name: b.title?.length > 18 ? `${b.title.slice(0, 16)}…` : b.title,
      fullName: b.title,
      Doğru: d,
      Yanlış: y,
      Boş: bl,
      rate: b.successRate || (totalQ > 0 ? Math.round((d / totalQ) * 100) : 0),
      totalQ,
      progress: b.progressPct || 0,
      solvedTests: b.totalSolvedTests || 0,
      totalAssignedTests: b.totalAssignedTests || 0
    };
  });

  const subsByTestId = new Map();
  const indexSub = (id, s) => {
    if (!id) return;
    const str = String(id);
    if (!subsByTestId.has(str)) subsByTestId.set(str, []);
    subsByTestId.get(str).push(s);
    const cl = str.replace(/^bt_/, '').replace(/^q_/, '');
    if (cl !== str) {
      if (!subsByTestId.has(cl)) subsByTestId.set(cl, []);
      subsByTestId.get(cl).push(s);
    }
    const u = toUUID(str);
    if (u) {
      if (!subsByTestId.has(u)) subsByTestId.set(u, []);
      subsByTestId.get(u).push(s);
    }
  };

  studentSubmissions.forEach((s) => {
    [s.testId, s.realTestId, s.bookTestId, s.metadata?.realTestId, s.metadata?.bookTestId, ...(s.bookTestIds || [])].forEach((id) =>
      indexSub(id, s)
    );
  });

  homeworks.forEach((hw) => {
    (hw.submissions || []).forEach((s) => {
      const sid = String(s.studentId || s.student_id || s.userId || s.user_id || '');
      const isMatch = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
      if (!isMatch || s.status === 'in_progress' || s.status === 'draft') return;
      indexSub(s.testId || s.bookTestId || s.realTestId, s);
    });
  });

  const subMap = {};
  assignedBooks.forEach((b) => {
    (b.subjects || []).forEach((s) => {
      const sName = typeof s === 'string' ? s : s?.name;
      if (sName && sName.trim() !== '' && !subMap[sName]) {
        subMap[sName] = {
          id: `sub_${sName}`,
          name: sName,
          fullName: sName,
          Doğru: 0,
          Yanlış: 0,
          Boş: 0,
          totalQ: 0,
          rate: 0,
          totalSolvedTests: 0,
          totalAssignedTests: Number(s.testCount) || 0
        };
      }
    });

    bookTests
      .filter((bt) => String(bt.bookId) === String(b.id))
      .forEach((t) => {
        const subObj = (b.subjects || []).find((s) => String(s.id) === String(t.subjectId) || String(s.name) === String(t.subjectName));
        let subjectName = subObj?.name || t.name || 'Genel';
        if (/^test\s*\d+/i.test(subjectName) && b.subjects?.length > 0) {
          subjectName = b.subjects[0]?.name || subjectName;
        }
        if (!subMap[subjectName]) {
          subMap[subjectName] = {
            id: `sub_${subjectName}`,
            name: subjectName,
            fullName: subjectName,
            Doğru: 0,
            Yanlış: 0,
            Boş: 0,
            totalQ: 0,
            rate: 0,
            totalSolvedTests: 0,
            totalAssignedTests: 0
          };
        }
        subMap[subjectName].totalAssignedTests++;

        const tIdStr = String(t.id);
        const solvedSubs =
          subsByTestId.get(tIdStr) ||
          subsByTestId.get(tIdStr.replace(/^bt_/, '').replace(/^q_/, '')) ||
          (toUUID(tIdStr) ? subsByTestId.get(toUUID(tIdStr)) : null) ||
          [];

        if (solvedSubs.length > 0) {
          subMap[subjectName].totalSolvedTests++;
          const bestSub = solvedSubs.reduce((prev, curr) => ((curr.score || 0) > (prev.score || 0) ? curr : prev), solvedSubs[0]);
          if (bestSub) {
            subMap[subjectName].Doğru += Number(bestSub.correctCount ?? bestSub.correct_count ?? bestSub.correct ?? 0);
            subMap[subjectName].Yanlış += Number(bestSub.wrongCount ?? bestSub.wrong_count ?? bestSub.wrong ?? 0);
            subMap[subjectName].Boş += Number(bestSub.emptyCount ?? bestSub.blankCount ?? bestSub.blank ?? 0);
          }
        }
      });
  });

  const subjectChartData = Object.values(subMap)
    .map((item) => {
      const totalQ = item.Doğru + item.Yanlış + item.Boş;
      return {
        ...item,
        totalQ,
        rate: totalQ > 0 ? Math.round((item.Doğru / totalQ) * 100) : 0,
        progress: item.totalAssignedTests > 0 ? Math.round((item.totalSolvedTests / item.totalAssignedTests) * 100) : 0
      };
    })
    .sort((a, b) => b.totalQ - a.totalQ);

  return { bookChartData, subjectChartData };
}

/**
 * Aggregates mistake diagnostic reasons across localStorage, submissions, and homeworks.
 */
export function buildBookMistakeStats({ submissions = [], homeworks = [], allStudentIds, totalWrongAndBlank = 0 }) {
  const reasonDefs = {
    '⚡ İşlem Hatası': { key: '⚡ İşlem Hatası', tone: 'amber', count: 0 },
    '⚠️ Dikkat Kaybı': { key: '⚠️ Dikkat Kaybı', tone: 'rose', count: 0 },
    '📖 Formül / Bilgi': { key: '📖 Formül / Bilgi', tone: 'sky', count: 0 },
    '🧠 Konu Eksiği': { key: '🧠 Konu Eksiği', tone: 'violet', count: 0 },
    '⏱️ Zaman Yetmedi': { key: '⏱️ Zaman Yetmedi', tone: 'fuchsia', count: 0 }
  };

  const questionsList = [];
  const countedKeys = new Set();

  const matchReason = (reason) =>
    Object.keys(reasonDefs).find(
      (rk) =>
        reason.includes(rk) ||
        rk.includes(reason) ||
        (reason.includes('İşlem') && rk.includes('İşlem')) ||
        (reason.includes('Dikkat') && rk.includes('Dikkat')) ||
        (reason.includes('Formül') && rk.includes('Formül')) ||
        (reason.includes('Konu') && rk.includes('Konu')) ||
        (reason.includes('Zaman') && rk.includes('Zaman'))
    );

  const collect = (reasonsObj, prefix, bookTitle, fallbackSubj) => {
    if (!reasonsObj || typeof reasonsObj !== 'object') return;
    Object.entries(reasonsObj).forEach(([subKey, reason]) => {
      if (!reason || typeof reason !== 'string') return;
      const dedupeKey = `${prefix}_${subKey}`;
      if (countedKeys.has(dedupeKey)) return;
      countedKeys.add(dedupeKey);
      const matched = matchReason(reason);
      if (matched) {
        reasonDefs[matched].count++;
        questionsList.push({
          id: dedupeKey,
          bookTitle,
          subject: subKey.includes('_') ? subKey.split('_')[0] : fallbackSubj,
          qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
          reason: matched,
          tone: reasonDefs[matched].tone
        });
      }
    });
  };

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || (!k.startsWith('mistake_reasons_') && !k.startsWith('book_mistake_reasons_'))) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        collect(JSON.parse(raw), k, 'Kitap Testi', 'Soru');
      } catch {}
    }
  } catch {}

  submissions.forEach((sub) => {
    const sid = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
    const isMatch = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
    if (!isMatch || sub.status === 'in_progress' || sub.status === 'draft') return;
    collect(sub.mistakeReasons, `sub_${sub.id || sub.testId}`, sub.testTitle || sub.bookTitle || 'Kitap Testi', sub.testTitle || 'Soru');
  });

  homeworks.forEach((hw) => {
    (hw.submissions || []).forEach((hs) => {
      const sid = String(hs.studentId || hs.student_id || hs.userId || hs.user_id || '');
      const isMatch = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
      if (!isMatch) return;
      collect(hs.mistakeReasons, `hw_${hw.id}`, hw.title || 'Ödev / Test', hw.subject || 'Soru');
    });
  });

  const sortedReasons = Object.values(reasonDefs).sort((a, b) => b.count - a.count);
  const totalClassified = sortedReasons.reduce((acc, r) => acc + r.count, 0);

  return {
    sortedReasons,
    totalWrongAndBlank,
    totalClassified,
    unclassifiedCount: Math.max(0, totalWrongAndBlank - totalClassified),
    topReason: sortedReasons[0]?.count > 0 ? sortedReasons[0] : null,
    questionsList
  };
}

import { DERSLIG_5_SUBJECTS } from '../../../data/derslig5Curriculum';
import {
  DERSLIG_5_ROADMAP_ID,
  readRoadmapTopicStatus
} from '../../../services/studyRoadmapService';
import { canonicalSubjectKey } from '../../../utils/dersligPoolHelpers';
import {
  isStandardOrMixedBook,
  sortBookTestsInOrder
} from '../../../utils/testResolver';
import { toUUID } from '../../../services/supabaseService';
import { isDeletedItem } from '../../../services/unifiedResultAdapter';
import { getTurkeyToday } from '../../../utils/dateHelpers';

export const MATRIX_MIN_QUESTIONS = 20;

export const MATRIX_LEVELS = {
  starting: {
    key: 'starting',
    label: 'Başlangıç',
    shortLabel: 'Başlangıç',
    hint: 'En az 20 soru çöz, seviye netleşsin',
    tone: 'sky',
    reviewDays: 10
  },
  weak: {
    key: 'weak',
    label: 'Zayıf',
    shortLabel: 'Zayıf (<%60)',
    hint: 'Eksik! Konu tekrarı + 1 ek test (7 gün)',
    tone: 'rose',
    reviewDays: 7
  },
  developing: {
    key: 'developing',
    label: 'Gelişiyor',
    shortLabel: 'Gelişiyor (%60–84)',
    hint: '1 pekiştirme testi + yanlış tekrarı (14 gün)',
    tone: 'amber',
    reviewDays: 14
  },
  mastered: {
    key: 'mastered',
    label: 'Ustalık',
    shortLabel: 'Ustalık (≥%85)',
    hint: 'Tamam ✓ (30 gün sonra kısa tekrar)',
    tone: 'emerald',
    reviewDays: 30
  }
};

const JS_DAY_TO_KEY = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];

export function getTodayDayKey() {
  try {
    const todayYMD = getTurkeyToday(); // YYYY-MM-DD
    const [y, m, d] = String(todayYMD).split('-').map(Number);
    if (y && m && d) {
      return JS_DAY_TO_KEY[new Date(y, m - 1, d, 12).getDay()] || 'Pzt';
    }
  } catch {}
  return JS_DAY_TO_KEY[new Date().getDay()] || 'Pzt';
}

function extractLeadingNumber(str = '') {
  const m = String(str || '').trim().match(/^(\d{1,2})\s*[.\-)]/);
  return m ? Number(m[1]) : null;
}

function getCleanSubjects(book) {
  const raw =
    Array.isArray(book?.subjects) && book.subjects.length > 0
      ? book.subjects
      : Array.isArray(book?.raw_data?.subjects)
        ? book.raw_data.subjects
        : [];
  return raw.filter((s) => s && s.__meta !== true && s.id !== '__book_meta__');
}

function getBookTestsForBook(book, bookTests = []) {
  const bId = String(book?.id || '');
  const bUuid = toUUID(bId);
  const directMap = new Map();

  (bookTests || []).forEach((t) => {
    if (!t) return;
    const tbId = String(t.bookId || t.book_id || '');
    if (tbId !== bId && (!bUuid || toUUID(tbId) !== bUuid)) return;
    const key = String(t.id);
    if (!directMap.has(key)) directMap.set(key, t);
  });

  // Also include embedded topic tests if missing from flat list
  getCleanSubjects(book).forEach((sub) => {
    (sub.topics || []).forEach((tp) => {
      (tp.tests || []).forEach((et) => {
        if (!et || !et.id) return;
        const key = String(et.id);
        if (!directMap.has(key)) {
          directMap.set(key, {
            ...et,
            bookId: bId,
            subjectId: et.subjectId || et.subject_id || sub.id,
            topicId: et.topicId || et.topic_id || tp.id
          });
        }
      });
    });
  });

  return sortBookTestsInOrder(Array.from(directMap.values()), book);
}

function getSubmissionCounts(sub) {
  const correct = Math.max(0, Number(sub?.correctCount ?? sub?.correct_count ?? sub?.correct ?? 0) || 0);
  const wrong = Math.max(0, Number(sub?.wrongCount ?? sub?.wrong_count ?? sub?.wrong ?? 0) || 0);
  const blank = Math.max(0, Number(sub?.emptyCount ?? sub?.empty_count ?? sub?.blankCount ?? sub?.blank ?? 0) || 0);
  return { correct, wrong, blank, total: correct + wrong + blank };
}

function loadTopicStatusMap(studentId, coachingProfile) {
  const merged = {};
  try {
    const raw = localStorage.getItem(`etest_derslig5_progress_${studentId || 'guest'}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') Object.assign(merged, parsed);
    }
  } catch {}
  const remoteMap =
    coachingProfile?.dersligTopicStatusMap ||
    coachingProfile?.extraData?.dersligTopicStatusMap ||
    coachingProfile?.extra_data?.dersligTopicStatusMap;
  if (remoteMap && typeof remoteMap === 'object') {
    Object.assign(merged, remoteMap);
  }
  return merged;
}

export function computeMasteryLevel(totalQuestions, accuracyPct) {
  if (totalQuestions < MATRIX_MIN_QUESTIONS || accuracyPct === null) {
    return MATRIX_LEVELS.starting;
  }
  if (accuracyPct < 60) return MATRIX_LEVELS.weak;
  if (accuracyPct < 85) return MATRIX_LEVELS.developing;
  return MATRIX_LEVELS.mastered;
}

/**
 * Builds the complete Subject -> Official Theme Matrix for a student.
 * Joins:
 *  - DERSLIG_5_SUBJECTS (6 subjects, 39 themes, 296 sub-topics)
 *  - Student's topic study ticks (coachingProfile.dersligTopicStatusMap + localStorage)
 *  - Active tracked_books & tracked_book_tests matched by (canonicalSubjectKey, themeNumber)
 *  - Real student submissions matched strictly by testId / bookTestId / realTestId
 */
export function buildTopicMatrix({
  student,
  coachingProfile = null,
  books = [],
  bookTests = [],
  submissions = [],
  users = []
}) {
  const studentIds = new Set();
  const addId = (val) => {
    if (!val) return;
    const s = String(val).trim();
    if (!s) return;
    studentIds.add(s);
    const u = toUUID(s);
    if (u) studentIds.add(String(u));
  };
  if (student) {
    addId(student.id);
    addId(student.studentId);
    addId(student.student_id);
    const sName = String(student.name || '').trim().toLowerCase();
    const sEmail = String(student.email || '').trim().toLowerCase();
    (users || []).forEach((u) => {
      if (!u) return;
      if (
        (sName && String(u.name || '').trim().toLowerCase() === sName) ||
        (sEmail && String(u.email || '').trim().toLowerCase() === sEmail)
      ) {
        addId(u.id);
        addId(u.studentId);
        addId(u.student_id);
      }
    });
  }

  // 1. Index student's completed submissions strictly by test identifier
  const bestSubByTestId = new Map();
  (submissions || []).forEach((sub) => {
    if (!sub || isDeletedItem(sub)) return;
    if (sub.status === 'in_progress' || sub.status === 'draft') return;
    const sid = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
    const matchStudent =
      studentIds.has(sid) || (toUUID(sid) && studentIds.has(String(toUUID(sid))));
    if (!matchStudent) return;
    if (
      sub.isManual &&
      (sub.approvalStatus === 'pending' ||
        sub.approvalStatus === 'rejected' ||
        sub.isApproved === false ||
        sub.status === 'pending_approval' ||
        sub.status === 'rejected')
    ) {
      return;
    }

    const counts = getSubmissionCounts(sub);
    const meta =
      (Array.isArray(sub.answers) ? sub.answers.find((a) => a?.type === 'metadata') : null) ||
      sub.metadata ||
      {};
    const candidates = [
      sub.testId,
      sub.test_id,
      sub.bookTestId,
      sub.realTestId,
      meta?.bookTestId,
      meta?.realTestId,
      sub.metadata?.bookTestId,
      sub.metadata?.realTestId
    ].filter(Boolean);

    candidates.forEach((rawId) => {
      const idStr = String(rawId);
      const cleanId = idStr.replace(/^bt_|^tbt_|^q_/, '');
      const u = toUUID(idStr);
      [idStr, cleanId, u ? String(u) : null].filter(Boolean).forEach((k) => {
        const prev = bestSubByTestId.get(k);
        if (!prev || counts.correct >= getSubmissionCounts(prev).correct) {
          bestSubByTestId.set(k, sub);
        }
      });
    });
  });

  // 2. Index active books' tests by (canonicalSubjectKey, themeNumber)
  const testsByThemeBucket = new Map(); // `${canonSubj}::${num}` -> array of enriched tests
  const standardBooks = (books || []).filter(
    (b) => b && isStandardOrMixedBook(b) && !/akıllı/i.test(b.title || '') && b.title !== 'sdasd'
  );

  standardBooks.forEach((book) => {
    const cleanSubs = getCleanSubjects(book);
    const orderedTests = getBookTestsForBook(book, bookTests);

    cleanSubs.forEach((sub) => {
      const canon = canonicalSubjectKey(sub.name || sub.id || '');
      if (!canon) return;
      const topics = Array.isArray(sub.topics) ? sub.topics : [];
      topics.forEach((tp, tpIdx) => {
        if (!tp) return;
        const themeNum =
          extractLeadingNumber(tp.name) ||
          (typeof tp.order === 'number' && tp.order > 0 ? tp.order : tpIdx + 1);
        if (!themeNum) return;

        const bucketKey = `${canon}::${themeNum}`;
        if (!testsByThemeBucket.has(bucketKey)) testsByThemeBucket.set(bucketKey, []);
        const bucket = testsByThemeBucket.get(bucketKey);

        const tpIdStr = String(tp.id || '');
        const tpUuid = toUUID(tpIdStr);
        const matchingTests = orderedTests.filter((t) => {
          const ttId = String(t.topicId || t.topic_id || '');
          return ttId === tpIdStr || (tpUuid && toUUID(ttId) === tpUuid);
        });

        matchingTests.forEach((t) => {
          const tId = String(t.id || '');
          const tClean = tId.replace(/^bt_|^tbt_|^q_/, '');
          const tUuid = toUUID(tId);
          const matchedSub =
            bestSubByTestId.get(tId) ||
            (tClean ? bestSubByTestId.get(tClean) : null) ||
            (tUuid ? bestSubByTestId.get(String(tUuid)) : null) ||
            null;

          const counts = matchedSub ? getSubmissionCounts(matchedSub) : null;
          const graded = counts ? counts.correct + counts.wrong : 0;
          const pct = graded > 0 ? Math.round((counts.correct / graded) * 100) : null;

          bucket.push({
            id: tId,
            bookId: String(book.id),
            bookTitle: book.title || 'Kitap',
            bookPublisher: book.publisher || '',
            topicId: tpIdStr,
            topicName: tp.name || '',
            name: t.name || t.title || 'Test',
            questionCount: Number(t.questionCount ?? t.question_count ?? 20) || 20,
            isOpenEnded: Boolean(
              t.isOpenEnded || t.is_open_ended || t.questionType === 'acik_uclu'
            ),
            isCompleted: Boolean(matchedSub),
            correct: counts ? counts.correct : 0,
            wrong: counts ? counts.wrong : 0,
            blank: counts ? counts.blank : 0,
            totalAnswered: counts ? counts.total : 0,
            accuracyPct: pct
          });
        });
      });
    });
  });

  // 3. Load student's Derslig / Roadmap study ticks
  const topicStatusMap = loadTopicStatusMap(student?.id, coachingProfile);

  // 4. Build final subjects -> themes matrix
  let grandTotalThemes = 0;
  let grandStudiedThemes = 0;
  let grandTotalSubTopics = 0;
  let grandStudiedSubTopics = 0;
  let grandWeakThemes = 0;
  let grandDevelopingThemes = 0;
  let grandMasteredThemes = 0;
  let grandStartingThemes = 0;
  let grandTotalQuestions = 0;
  let grandCorrect = 0;
  let grandWrong = 0;
  let grandBlank = 0;
  let grandSolvedTests = 0;
  let grandTotalTests = 0;

  const subjects = DERSLIG_5_SUBJECTS.map((subj) => {
    const canon = canonicalSubjectKey(subj.id || subj.name);
    let subjSubTotal = 0;
    let subjSubStudied = 0;
    let subjQuestions = 0;
    let subjCorrect = 0;
    let subjWrong = 0;
    let subjWeak = 0;

    const themes = (subj.themes || []).map((theme, tIdx) => {
      const themeNum = extractLeadingNumber(theme.name) || tIdx + 1;
      const subTopics = [];
      let studiedCount = 0;
      let studyingCount = 0;

      (theme.units || []).forEach((unit) => {
        (unit.topics || []).forEach((topicTitle, idx) => {
          const status =
            readRoadmapTopicStatus(topicStatusMap, DERSLIG_5_ROADMAP_ID, unit.id, idx) ||
            'pending';
          if (status === 'studied') studiedCount += 1;
          else if (status === 'studying') studyingCount += 1;
          subTopics.push({
            unitId: unit.id,
            unitName: unit.name,
            unitUrl: unit.url || '',
            index: idx,
            title: topicTitle,
            status
          });
        });
      });

      const totalSubTopics = subTopics.length;
      const studyPct = totalSubTopics > 0 ? Math.round((studiedCount / totalSubTopics) * 100) : 0;
      const studyStatus =
        studiedCount > 0 && studiedCount === totalSubTopics
          ? 'completed'
          : studiedCount > 0 || studyingCount > 0
            ? 'in_progress'
            : 'pending';

      const bucketKey = `${canon}::${themeNum}`;
      const matchedTests = testsByThemeBucket.get(bucketKey) || [];
      const solvedTestsList = matchedTests.filter((t) => t.isCompleted);
      const unsolvedTestsList = matchedTests.filter((t) => !t.isCompleted);

      const correct = solvedTestsList.reduce((a, t) => a + t.correct, 0);
      const wrong = solvedTestsList.reduce((a, t) => a + t.wrong, 0);
      const blank = solvedTestsList.reduce((a, t) => a + t.blank, 0);
      const totalQuestions = correct + wrong + blank;
      const graded = correct + wrong;
      const accuracyPct = graded > 0 ? Math.round((correct / graded) * 100) : null;
      const level = computeMasteryLevel(totalQuestions, accuracyPct);

      // Group tests by book for clean expandable view
      const booksMap = new Map();
      matchedTests.forEach((t) => {
        if (!booksMap.has(t.bookId)) {
          booksMap.set(t.bookId, {
            bookId: t.bookId,
            bookTitle: t.bookTitle,
            bookPublisher: t.bookPublisher,
            tests: []
          });
        }
        booksMap.get(t.bookId).tests.push(t);
      });

      const nextTopicToStudy = subTopics.find((st) => st.status !== 'studied') || null;
      const nextUnsolvedTest = unsolvedTestsList[0] || null;

      // Determine recommended single-click action
      let recommendedAction = 'solve';
      if (level.key === 'weak') recommendedAction = 'remedial';
      else if (studyStatus !== 'completed' && totalQuestions < MATRIX_MIN_QUESTIONS) {
        recommendedAction = 'study';
      } else if (level.key === 'mastered') {
        recommendedAction = 'review';
      } else if (!nextUnsolvedTest) {
        recommendedAction = 'review';
      }

      // Update aggregates
      grandTotalThemes += 1;
      if (studyStatus === 'completed') grandStudiedThemes += 1;
      grandTotalSubTopics += totalSubTopics;
      grandStudiedSubTopics += studiedCount;
      subjSubTotal += totalSubTopics;
      subjSubStudied += studiedCount;

      if (level.key === 'weak') {
        grandWeakThemes += 1;
        subjWeak += 1;
      } else if (level.key === 'developing') {
        grandDevelopingThemes += 1;
      } else if (level.key === 'mastered') {
        grandMasteredThemes += 1;
      } else {
        grandStartingThemes += 1;
      }

      grandTotalQuestions += totalQuestions;
      grandCorrect += correct;
      grandWrong += wrong;
      grandBlank += blank;
      grandSolvedTests += solvedTestsList.length;
      grandTotalTests += matchedTests.length;
      subjQuestions += totalQuestions;
      subjCorrect += correct;
      subjWrong += wrong;

      return {
        id: theme.id,
        number: themeNum,
        name: theme.name,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectEmoji: subj.emoji,
        subTopics,
        totalSubTopics,
        studiedCount,
        studyingCount,
        studyPct,
        studyStatus,
        tests: matchedTests,
        booksGrouped: Array.from(booksMap.values()),
        totalTests: matchedTests.length,
        solvedTests: solvedTestsList.length,
        correct,
        wrong,
        blank,
        totalQuestions,
        remainingForEval: Math.max(0, MATRIX_MIN_QUESTIONS - totalQuestions),
        accuracyPct,
        level,
        nextTopicToStudy,
        nextUnsolvedTest,
        recommendedAction
      };
    });

    const subjGraded = subjCorrect + subjWrong;
    return {
      id: subj.id,
      name: subj.name,
      emoji: subj.emoji,
      tone: subj.tone,
      themes,
      totalSubTopics: subjSubTotal,
      studiedSubTopics: subjSubStudied,
      studyPct: subjSubTotal > 0 ? Math.round((subjSubStudied / subjSubTotal) * 100) : 0,
      totalQuestions: subjQuestions,
      accuracyPct: subjGraded > 0 ? Math.round((subjCorrect / subjGraded) * 100) : null,
      weakCount: subjWeak
    };
  });

  const grandGraded = grandCorrect + grandWrong;
  return {
    subjects,
    stats: {
      totalThemes: grandTotalThemes,
      studiedThemes: grandStudiedThemes,
      totalSubTopics: grandTotalSubTopics,
      studiedSubTopics: grandStudiedSubTopics,
      studyPct: grandTotalSubTopics > 0 ? Math.round((grandStudiedSubTopics / grandTotalSubTopics) * 100) : 0,
      weakThemes: grandWeakThemes,
      developingThemes: grandDevelopingThemes,
      masteredThemes: grandMasteredThemes,
      startingThemes: grandStartingThemes,
      totalQuestions: grandTotalQuestions,
      correct: grandCorrect,
      wrong: grandWrong,
      blank: grandBlank,
      overallAccuracyPct: grandGraded > 0 ? Math.round((grandCorrect / grandGraded) * 100) : null,
      solvedTests: grandSolvedTests,
      totalTests: grandTotalTests
    }
  };
}
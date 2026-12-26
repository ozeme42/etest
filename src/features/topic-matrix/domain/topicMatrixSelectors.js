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
export const TOPIC_MATRIX_CONFIG_KEY = 'etest_topic_matrix_config_v1';
export const UNLINKED_TOPIC_VALUE = '__none__';

export const DEFAULT_TOPIC_MATRIX_CONFIG = {
  topicOverrides: {},
  pinnedTestsByTheme: {},
  bookPriority: [],
  excludedBooks: [],
  stageOrderBySubject: {},
  studySourcesByTheme: {},
  themeTitleOverrides: {},
  customSubTopicsByTheme: {},
  subTopicEditsByKey: {},
  subTopicOrderByTheme: {}
};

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

export function normalizeMatrixConfig(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_TOPIC_MATRIX_CONFIG };
  return {
    topicOverrides: raw.topicOverrides && typeof raw.topicOverrides === 'object' ? { ...raw.topicOverrides } : {},
    pinnedTestsByTheme: raw.pinnedTestsByTheme && typeof raw.pinnedTestsByTheme === 'object' ? { ...raw.pinnedTestsByTheme } : {},
    bookPriority: Array.isArray(raw.bookPriority) ? raw.bookPriority.map(String) : [],
    excludedBooks: Array.isArray(raw.excludedBooks) ? raw.excludedBooks.map(String) : [],
    stageOrderBySubject: raw.stageOrderBySubject && typeof raw.stageOrderBySubject === 'object' ? { ...raw.stageOrderBySubject } : {},
    studySourcesByTheme: raw.studySourcesByTheme && typeof raw.studySourcesByTheme === 'object' ? { ...raw.studySourcesByTheme } : {},
    themeTitleOverrides: raw.themeTitleOverrides && typeof raw.themeTitleOverrides === 'object' ? { ...raw.themeTitleOverrides } : {},
    customSubTopicsByTheme: raw.customSubTopicsByTheme && typeof raw.customSubTopicsByTheme === 'object' ? { ...raw.customSubTopicsByTheme } : {},
    subTopicEditsByKey: raw.subTopicEditsByKey && typeof raw.subTopicEditsByKey === 'object' ? { ...raw.subTopicEditsByKey } : {},
    subTopicOrderByTheme: raw.subTopicOrderByTheme && typeof raw.subTopicOrderByTheme === 'object' ? { ...raw.subTopicOrderByTheme } : {}
  };
}

export function loadTopicMatrixConfigLocal() {
  try {
    const raw = localStorage.getItem(TOPIC_MATRIX_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_TOPIC_MATRIX_CONFIG };
    return normalizeMatrixConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_TOPIC_MATRIX_CONFIG };
  }
}

export function saveTopicMatrixConfigLocal(config) {
  try {
    const norm = normalizeMatrixConfig(config);
    localStorage.setItem(TOPIC_MATRIX_CONFIG_KEY, JSON.stringify(norm));
    return norm;
  } catch {
    return normalizeMatrixConfig(config);
  }
}

const JS_DAY_TO_KEY = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];

export function getTodayDayKey() {
  try {
    const todayYMD = getTurkeyToday();
    const [y, m, d] = String(todayYMD).split('-').map(Number);
    if (y && m && d) {
      return JS_DAY_TO_KEY[new Date(y, m - 1, d, 12).getDay()] || 'Pzt';
    }
  } catch {}
  return JS_DAY_TO_KEY[new Date().getDay()] || 'Pzt';
}

export function makeTopicOverrideKey(bookId, topicId) {
  return `${String(bookId || '')}::${String(topicId || '')}`;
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

export function getEligibleMatrixBooks(books = []) {
  return (books || []).filter(
    (b) =>
      b &&
      isStandardOrMixedBook(b) &&
      !/akıllı/i.test(b.title || '') &&
      b.title !== 'sdasd'
  );
}

export function buildAllThemesLookup() {
  const byId = new Map();
  const bySubjAndNum = new Map();
  const flatList = [];
  DERSLIG_5_SUBJECTS.forEach((subj) => {
    const canon = canonicalSubjectKey(subj.id || subj.name);
    (subj.themes || []).forEach((theme, idx) => {
      const num = extractLeadingNumber(theme.name) || idx + 1;
      const entry = {
        id: theme.id,
        name: theme.name,
        number: num,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectCanon: canon,
        subjectEmoji: subj.emoji
      };
      byId.set(theme.id, entry);
      bySubjAndNum.set(`${canon}::${num}`, entry);
      flatList.push(entry);
    });
  });
  return { byId, bySubjAndNum, flatList };
}

export function buildTopicMatrix({
  student,
  coachingProfile = null,
  books = [],
  bookTests = [],
  submissions = [],
  users = [],
  matrixConfig = null
}) {
  const config = normalizeMatrixConfig(matrixConfig || loadTopicMatrixConfigLocal());
  const excludedSet = new Set(config.excludedBooks.map(String));
  const priorityIndexMap = new Map();
  config.bookPriority.forEach((id, idx) => priorityIndexMap.set(String(id), idx));
  const getBookRank = (bookId) => {
    const s = String(bookId);
    return priorityIndexMap.has(s) ? priorityIndexMap.get(s) : 9999;
  };

  const { byId: themesById, bySubjAndNum: themesBySubjAndNum } = buildAllThemesLookup();

  // 1. Collect student IDs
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

  // 2. Index student's completed submissions strictly by test identifier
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

  // Helper to enrich a test object with student submission stats
  const enrichTest = (t, book, tpIdStr = '', tpName = '') => {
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

    return {
      id: tId,
      bookId: String(book.id),
      bookTitle: book.title || 'Kitap',
      bookPublisher: book.publisher || '',
      topicId: tpIdStr,
      topicName: tpName,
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
    };
  };

  // 3. Build catalog of eligible books + map every book topic to its target themeId
  const standardBooks = getEligibleMatrixBooks(books).sort((a, b) => {
    const ra = getBookRank(a.id);
    const rb = getBookRank(b.id);
    if (ra !== rb) return ra - rb;
    return String(a.title || '').localeCompare(String(b.title || ''), 'tr');
  });

  const testsByThemeId = new Map(); // themeId -> enriched tests[]
  const topicLinksByThemeId = new Map(); // themeId -> topic link info[]
  const testLookupById = new Map(); // testId -> enriched test
  const availableBooksCatalog = []; // for modals
  const allBookTopics = []; // for EditMappingsModal ("Başka Kitap Konusu Ekle")

  standardBooks.forEach((book) => {
    const bId = String(book.id);
    const isExcluded = excludedSet.has(bId);
    const cleanSubs = getCleanSubjects(book);
    const orderedTests = getBookTestsForBook(book, bookTests);

    const catalogTopics = [];
    const subjectNames = [];
    const subjectCanons = new Set();

    cleanSubs.forEach((sub) => {
      const sName = sub.name || '';
      const canon = canonicalSubjectKey(sName || sub.id || '');
      if (sName) subjectNames.push(sName);
      if (canon) subjectCanons.add(canon);

      const topics = Array.isArray(sub.topics) ? sub.topics : [];
      topics.forEach((tp, tpIdx) => {
        if (!tp) return;
        const tpIdStr = String(tp.id || '');
        const tpUuid = toUUID(tpIdStr);
        const autoNum =
          extractLeadingNumber(tp.name) ||
          (typeof tp.order === 'number' && tp.order > 0 ? tp.order : tpIdx + 1);
        const autoTheme = canon && autoNum ? themesBySubjAndNum.get(`${canon}::${autoNum}`) : null;

        const overrideKey = makeTopicOverrideKey(bId, tpIdStr);
        const hasOverride = Object.prototype.hasOwnProperty.call(config.topicOverrides, overrideKey);
        const rawOverrideVal = hasOverride ? config.topicOverrides[overrideKey] : null;
        const targetThemeId = hasOverride
          ? (rawOverrideVal === UNLINKED_TOPIC_VALUE ? null : rawOverrideVal)
          : (autoTheme?.id || null);

        const matchingTests = orderedTests.filter((t) => {
          const ttId = String(t.topicId || t.topic_id || '');
          return ttId === tpIdStr || (tpUuid && toUUID(ttId) === tpUuid);
        });
        const enrichedList = matchingTests.map((t) => enrichTest(t, book, tpIdStr, tp.name || ''));
        enrichedList.forEach((et) => testLookupById.set(et.id, et));

        catalogTopics.push({
          id: tpIdStr,
          name: tp.name || 'Bölüm',
          subjectCanon: canon,
          subjectName: sName,
          overrideKey,
          autoThemeId: autoTheme?.id || null,
          targetThemeId,
          hasOverride,
          tests: enrichedList
        });

        allBookTopics.push({
          overrideKey,
          bookId: bId,
          bookTitle: book.title || 'Kitap',
          bookPublisher: book.publisher || '',
          isExcluded,
          topicId: tpIdStr,
          topicName: tp.name || 'Bölüm',
          subjectCanon: canon,
          subjectName: sName,
          autoThemeId: autoTheme?.id || null,
          targetThemeId,
          hasOverride,
          testCount: enrichedList.length
        });

        // Attach to target theme if book is not excluded AND topic is not unlinked
        if (!isExcluded && targetThemeId && themesById.has(targetThemeId)) {
          if (!topicLinksByThemeId.has(targetThemeId)) topicLinksByThemeId.set(targetThemeId, []);
          topicLinksByThemeId.get(targetThemeId).push({
            overrideKey,
            bookId: bId,
            bookTitle: book.title || 'Kitap',
            bookPublisher: book.publisher || '',
            topicId: tpIdStr,
            topicName: tp.name || 'Bölüm',
            autoThemeId: autoTheme?.id || null,
            targetThemeId,
            hasOverride,
            testCount: enrichedList.length
          });

          if (!testsByThemeId.has(targetThemeId)) testsByThemeId.set(targetThemeId, []);
          testsByThemeId.get(targetThemeId).push(...enrichedList);
        }
      });
    });

    // Also expose direct (topicless) tests in catalog (e.g. Çalışma Arkadaşım)
    const allEnrichedBookTests = orderedTests.map((t) => {
      const existing = testLookupById.get(String(t.id));
      if (existing) return existing;
      const en = enrichTest(t, book, String(t.topicId || t.topic_id || ''), '');
      testLookupById.set(en.id, en);
      return en;
    });

    availableBooksCatalog.push({
      id: bId,
      title: book.title || 'Kitap',
      publisher: book.publisher || '',
      subjectNames,
      subjectCanons: Array.from(subjectCanons),
      isExcluded,
      hasTopics: catalogTopics.length > 0,
      topics: catalogTopics,
      allTests: allEnrichedBookTests,
      totalTests: allEnrichedBookTests.length
    });
  });

  // 4. Merge pinned individual tests per theme (allows attaching Çalışma Arkadaşım or specific tests)
  const pinnedTestsResolvedByTheme = new Map();
  Object.entries(config.pinnedTestsByTheme || {}).forEach(([themeId, testIds]) => {
    if (!themesById.has(themeId) || !Array.isArray(testIds)) return;
    if (!testsByThemeId.has(themeId)) testsByThemeId.set(themeId, []);
    const bucket = testsByThemeId.get(themeId);
    const seenIds = new Set(bucket.map((x) => x.id));
    const resolvedPinned = [];

    testIds.forEach((tid) => {
      const found = testLookupById.get(String(tid));
      if (!found) return;
      resolvedPinned.push(found);
      if (!seenIds.has(found.id)) {
        seenIds.add(found.id);
        bucket.push({ ...found, isPinned: true });
      }
    });
    pinnedTestsResolvedByTheme.set(themeId, resolvedPinned);
  });

  // 5. Load student's study ticks
  const topicStatusMap = loadTopicStatusMap(student?.id, coachingProfile);

  // 6. Assemble subjects -> themes matrix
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
      const displayThemeName = String(config.themeTitleOverrides?.[theme.id] || '').trim() || theme.name;
      const allBuiltInAndCustom = [];
      const hiddenSubTopics = [];

      (theme.units || []).forEach((unit) => {
        (unit.topics || []).forEach((topicTitle, idx) => {
          const stKey = `${unit.id}__${idx}`;
          const editMeta = config.subTopicEditsByKey?.[stKey] || null;
          const status =
            readRoadmapTopicStatus(topicStatusMap, DERSLIG_5_ROADMAP_ID, unit.id, idx) ||
            'pending';
          const effectiveTitle = String(editMeta?.title || '').trim() || topicTitle;
          const item = {
            key: stKey,
            unitId: unit.id,
            unitName: unit.name,
            unitUrl: editMeta?.url ?? (unit.url || ''),
            note: editMeta?.note || '',
            index: idx,
            originalTitle: topicTitle,
            title: effectiveTitle,
            isCustom: false,
            hidden: Boolean(editMeta?.hidden),
            status
          };
          if (item.hidden) hiddenSubTopics.push(item);
          else allBuiltInAndCustom.push(item);
        });
      });

      const customList = Array.isArray(config.customSubTopicsByTheme?.[theme.id])
        ? config.customSubTopicsByTheme[theme.id]
        : [];
      customList.forEach((ct) => {
        if (!ct || !ct.id) return;
        const stKey = `${ct.id}__0`;
        const status =
          readRoadmapTopicStatus(topicStatusMap, DERSLIG_5_ROADMAP_ID, ct.id, 0) ||
          'pending';
        allBuiltInAndCustom.push({
          key: stKey,
          unitId: String(ct.id),
          unitName: 'Özel Konu',
          unitUrl: ct.url || '',
          note: ct.note || '',
          index: 0,
          originalTitle: ct.title || '',
          title: ct.title || 'Yeni Konu',
          isCustom: true,
          hidden: false,
          status
        });
      });

      const customStOrder = Array.isArray(config.subTopicOrderByTheme?.[theme.id])
        ? config.subTopicOrderByTheme[theme.id].map(String)
        : [];
      const subTopics = customStOrder.length > 0
        ? [...allBuiltInAndCustom].sort((a, b) => {
            const ia = customStOrder.indexOf(String(a.key));
            const ib = customStOrder.indexOf(String(b.key));
            const ra = ia === -1 ? Number.MAX_SAFE_INTEGER : ia;
            const rb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib;
            return ra - rb;
          })
        : allBuiltInAndCustom;

      let studiedCount = 0;
      let studyingCount = 0;
      subTopics.forEach((st) => {
        if (st.status === 'studied') studiedCount += 1;
        else if (st.status === 'studying') studyingCount += 1;
      });

      const totalSubTopics = subTopics.length;
      const studyPct = totalSubTopics > 0 ? Math.round((studiedCount / totalSubTopics) * 100) : 0;
      const studyStatus =
        studiedCount > 0 && studiedCount === totalSubTopics
          ? 'completed'
          : studiedCount > 0 || studyingCount > 0
            ? 'in_progress'
            : 'pending';

      const matchedTests = testsByThemeId.get(theme.id) || [];
      const topicLinks = topicLinksByThemeId.get(theme.id) || [];
      const pinnedTests = pinnedTestsResolvedByTheme.get(theme.id) || [];
      const studySources = Array.isArray(config.studySourcesByTheme?.[theme.id])
        ? config.studySourcesByTheme[theme.id]
        : [];

      const solvedTestsList = matchedTests.filter((t) => t.isCompleted);
      const unsolvedTestsList = matchedTests.filter((t) => !t.isCompleted);

      const correct = solvedTestsList.reduce((a, t) => a + t.correct, 0);
      const wrong = solvedTestsList.reduce((a, t) => a + t.wrong, 0);
      const blank = solvedTestsList.reduce((a, t) => a + t.blank, 0);
      const totalQuestions = correct + wrong + blank;
      const graded = correct + wrong;
      const accuracyPct = graded > 0 ? Math.round((correct / graded) * 100) : null;
      const level = computeMasteryLevel(totalQuestions, accuracyPct);

      // Group tests by book preserving configured bookPriority order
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
      const booksGrouped = Array.from(booksMap.values()).sort(
        (a, b) => getBookRank(a.bookId) - getBookRank(b.bookId)
      );

      const nextTopicToStudy = subTopics.find((st) => st.status !== 'studied') || null;
      const nextUnsolvedTest = unsolvedTestsList[0] || null;

      let recommendedAction = 'solve';
      if (level.key === 'weak') recommendedAction = 'remedial';
      else if (studyStatus !== 'completed' && totalQuestions < MATRIX_MIN_QUESTIONS) {
        recommendedAction = 'study';
      } else if (level.key === 'mastered' || !nextUnsolvedTest) {
        recommendedAction = 'review';
      }

      grandTotalThemes += 1;
      if (studyStatus === 'completed') grandStudiedThemes += 1;
      grandTotalSubTopics += totalSubTopics;
      grandStudiedSubTopics += studiedCount;
      subjSubTotal += totalSubTopics;
      subjSubStudied += studiedCount;

      if (level.key === 'weak') { grandWeakThemes += 1; subjWeak += 1; }
      else if (level.key === 'developing') grandDevelopingThemes += 1;
      else if (level.key === 'mastered') grandMasteredThemes += 1;
      else grandStartingThemes += 1;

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
        name: displayThemeName,
        originalName: theme.name,
        subjectId: subj.id,
        subjectCanon: canon,
        subjectName: subj.name,
        subjectEmoji: subj.emoji,
        subTopics,
        hiddenSubTopics,
        totalSubTopics,
        studiedCount,
        studyingCount,
        studyPct,
        studyStatus,
        tests: matchedTests,
        booksGrouped,
        topicLinks,
        pinnedTests,
        studySources,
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

    const customOrder = Array.isArray(config.stageOrderBySubject?.[canon])
      ? config.stageOrderBySubject[canon].map(String)
      : [];
    const orderedThemes = customOrder.length > 0
      ? [...themes].sort((a, b) => {
          const ia = customOrder.indexOf(String(a.id));
          const ib = customOrder.indexOf(String(b.id));
          const ra = ia === -1 ? Number.MAX_SAFE_INTEGER : ia;
          const rb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib;
          return ra - rb;
        })
      : themes;

    const subjGraded = subjCorrect + subjWrong;
    return {
      id: subj.id,
      canon,
      name: subj.name,
      emoji: subj.emoji,
      tone: subj.tone,
      themes: orderedThemes,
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
    availableBooksCatalog,
    allBookTopics,
    config,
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

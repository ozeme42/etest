import { toUUID } from './supabaseService';
import { getTurkeyYMD, extractItemDate } from '../utils/dateHelpers';
import { isExamBook, isStandardOrMixedBook } from '../utils/testResolver';
import { compareOpenEndedAnswers } from '../utils/answerEvaluation';

/**
 * 🛡️ UNIFIED RESULT ADAPTER (Single Source of Truth)
 * 
 * Standartlaştırılmış Çözüm ve Test Modeli:
 * Veri nereden gelirse gelsin (submissions tablosu, homeworks altındaki ödev testleri,
 * serbest kitap testleri veya deneme sınavları) tek bir standart modele dönüştürülür.
 */

let cachedDeletedIds = null;
let lastDeletedFetch = 0;

export function getCachedDeletedIds() {
  const now = Date.now();
  if (cachedDeletedIds && now - lastDeletedFetch < 3000) {
    return cachedDeletedIds;
  }
  cachedDeletedIds = new Set();
  const keys = [
    'eTestDeletedSubmissions',
    'eTestDeletedRecords',
    'eTestDeletedHomeworks',
    'eTestDeletedBooks',
    'deletedHomeworks',
    'deletedExams',
    'deletedSubmissions'
  ];
  keys.forEach(k => {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach(id => id && cachedDeletedIds.add(String(id)));
      }
    } catch {}
  });
  lastDeletedFetch = now;
  return cachedDeletedIds;
}

export function isDeletedItem(s) {
  if (!s) return true;
  const deletedIds = getCachedDeletedIds();
  if (deletedIds.size === 0) return false;

  const meta = (s.answers && Array.isArray(s.answers)) ? s.answers.find(a => a?.type === 'metadata') : (s.metadata || {});
  const candidates = [
    s.id,
    s.submissionId,
    s.supabaseId,
    s.originalSubmissionId,
    s.testId,
    s.test_id,
    s.bookId,
    s.book_id,
    s.hwId,
    s.homework_id,
    s.raw?.bookId,
    meta?.realId,
    meta?.submissionId,
    meta?.hwId,
    meta?.realTestId,
    meta?.bookId,
    meta?.book_id
  ];
  return candidates.some(c => {
    if (!c) return false;
    const strC = String(c);
    return deletedIds.has(strC) || (toUUID(strC) && deletedIds.has(String(toUUID(strC))));
  });
}

export function purgeTestCache(testId, studentId) {
  if (!testId) return;
  const tStr = String(testId);
  const tClean = tStr.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
  const sStr = studentId ? String(studentId) : '';

  try {
    // ⚠️ purgeTestCache sadece taslak yanıtları ve sayaçları temizler, testId'yi kalıcı silinmiş listesine eklemez!

    const patterns = [
      `draft_tracked_book_test_${tStr}_${sStr}`,
      `draft_tracked_book_test_${tClean}_${sStr}`,
      `draft_tracked_book_test_${tStr}`,
      `draft_tracked_book_test_${tClean}`,
      `draft_tracked_book_flagged_${tStr}_${sStr}`,
      `draft_tracked_book_flagged_${tClean}_${sStr}`,
      `draft_tracked_book_flagged_${tStr}`,
      `draft_tracked_book_flagged_${tClean}`,
      `mistake_reasons_${tStr}_${sStr}`,
      `mistake_reasons_${tClean}_${sStr}`,
      `mistake_reasons_bt_${tStr}_${sStr}`,
      `mistake_reasons_bt_${tClean}_${sStr}`,
      `mistake_reasons_${tStr}`,
      `mistake_reasons_${tClean}`,
      `sub_latest_${tStr}`,
      `sub_latest_${tClean}`,
      `quiz_answers_${tStr}`,
      `quiz_answers_${tClean}`,
      `quiz_draft_${tStr}`,
      `quiz_draft_${tClean}`,
      `draft_quiz_${tStr}_ans`,
      `draft_quiz_${tClean}_ans`,
      `draft_quiz_${tStr}_txt`,
      `draft_quiz_${tClean}_txt`,
      `draft_quiz_${tStr}_time`,
      `draft_quiz_${tClean}_time`
    ];

    patterns.forEach(k => {
      try {
        localStorage.removeItem(k);
        localStorage.removeItem(`${k}_time`);
      } catch {}
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('test-cache-purged', { detail: { testId: tStr, studentId: sStr } }));
    }
  } catch (e) {
    console.error('purgeTestCache error:', e);
  }
}

/**
 * Helper: Answer letter to 0-based index and vice-versa
 */
export function normalizeLetter(val) {
  if (val === null || val === undefined || val === '') return null;
  const str = String(val).trim().toUpperCase();
  if (['A', 'B', 'C', 'D', 'E'].includes(str)) return str;
  if (!isNaN(str) && Number(str) >= 0 && Number(str) <= 4) {
    return String.fromCharCode(65 + Number(str));
  }
  return null;
}

export function normalizeIndex(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  const str = String(val).trim().toUpperCase();
  if (['A', 'B', 'C', 'D', 'E'].includes(str)) {
    return str.charCodeAt(0) - 65;
  }
  const num = parseInt(str, 10);
  return !isNaN(num) && num >= 0 && num <= 4 ? num : null;
}

export function getSubjectKey(s) {
  if (!s) return 'Genel Testler';
  const rawKey = typeof s === 'string' ? s : (s.subjectKey || s.subjectName || s.subject || '');
  const rawTitle = typeof s === 'string' ? '' : (s.fullTitle || s.testTitle || s.testName || s.title || '');
  const t = (rawTitle + ' ' + rawKey).toLowerCase();

  if (t.includes('matematik') || t.includes('mat')) return 'Matematik';
  if (t.includes('fen')) return 'Fen Bilimleri';
  if (t.includes('türkçe') || t.includes('turkce') || t.includes('türk')) return 'Türkçe';
  if (t.includes('sosyal') || t.includes('inkılap') || t.includes('tarih')) return 'Sosyal Bilgiler';
  if (t.includes('ingilizce') || t.includes('english') || t.includes('ing')) return 'İngilizce';
  if (t.includes('din') || t.includes('ahlak')) return 'Din Kültürü';
  if (t.includes('deneme') || t.includes('genel')) return 'Genel Testler';

  if (rawKey && !rawKey.toLowerCase().includes('kitap') && rawKey !== 'Diğer') {
    return rawKey;
  }
  return 'Genel Testler';
}

/**
 * Helper: Normalizes any answer key format to a clean standard map { 1: 'A', 2: 'B', ... }
 */
export function normalizeAnswerKey(rawKey) {
  if (!rawKey) return {};
  const map = {};

  if (Array.isArray(rawKey)) {
    rawKey.forEach((k, idx) => {
      const qNo = idx + 1;
      const letter = normalizeLetter(k?.correctAnswer ?? k?.answer ?? k);
      if (letter) map[qNo] = letter;
    });
    return map;
  }

  if (typeof rawKey === 'object') {
    Object.entries(rawKey).forEach(([k, v]) => {
      const qNo = parseInt(k, 10);
      if (!isNaN(qNo)) {
        const letter = normalizeLetter(v?.correctAnswer ?? v?.answer ?? v);
        if (letter) map[qNo] = letter;
      }
    });
    return map;
  }

  return map;
}

/**
 * Helper: Normalizes student answers from any format (studentAnswers object or answers array)
 */
export function normalizeStudentAnswers(rawSub) {
  if (!rawSub) return {};
  if (typeof rawSub === 'object' && !Array.isArray(rawSub) && !rawSub.answers && !rawSub.studentAnswers && !rawSub.answersMap && !rawSub.studentAnswersMap && !rawSub.raw_data?.studentAnswers) {
    const directMap = {};
    Object.entries(rawSub).forEach(([k, v]) => {
      const qNo = parseInt(k, 10);
      if (!isNaN(qNo)) {
        const letter = normalizeLetter(v);
        if (letter) directMap[qNo] = letter;
      }
    });
    if (Object.keys(directMap).length > 0) return directMap;
  }
  const map = {};

  const raw = (rawSub && typeof rawSub === 'object') ? (rawSub.raw_data || rawSub.raw || {}) : {};
  const meta = (rawSub && Array.isArray(rawSub.answers)) ? (rawSub.answers.find(a => a?.type === 'metadata') || {}) : (rawSub.metadata || {});

  // 1. Check studentAnswers dictionary { "1": "A", "2": "C" }
  const rawMap = rawSub.studentAnswersMap || rawSub.studentAnswers || rawSub.student_answers || rawSub.answersMap ||
                 rawSub.questionAnswers || raw.questionAnswers ||
                 raw.studentAnswersMap || raw.studentAnswers || raw.student_answers || raw.answersMap ||
                 meta.studentAnswers || meta.studentAnswersMap;

  if (rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
    Object.entries(rawMap).forEach(([k, v]) => {
      const qNo = parseInt(k, 10);
      if (!isNaN(qNo)) {
        const letter = normalizeLetter(v);
        if (letter) map[qNo] = letter;
      }
    });
    if (Object.keys(map).length > 0) return map;
  }

  // 2. Check answers array [ { questionNo: 1, userAnswer: "A" } ] or primitive array
  const rawAnswers = Array.isArray(rawSub) ? rawSub : (
    Array.isArray(rawSub.answers) ? rawSub.answers : (
      Array.isArray(rawSub.questions) ? rawSub.questions : (
        Array.isArray(raw.answers) ? raw.answers : (
          Array.isArray(raw.questions) ? raw.questions : []
        )
      )
    )
  );

  if (Array.isArray(rawAnswers) && rawAnswers.length > 0) {
    rawAnswers.forEach((a, idx) => {
      if (a === null || a === undefined) return;
      if (typeof a === 'object' && a.type === 'metadata') return;
      const qNo = (typeof a === 'object') ? (a.questionNo || a.questionNoInSection || a.questionIndex || (idx + 1)) : (idx + 1);
      const rawAns = (typeof a === 'object') ? (a.userAnswer ?? a.selectedOption ?? a.userAnswerLetter ?? a.answerLetter ?? a.answer ?? a.userAnswerText) : a;
      const letter = normalizeLetter(rawAns);
      if (letter) map[qNo] = letter;
    });
    if (Object.keys(map).length > 0) return map;
  }

  // 3. Fallback: Check local storage drafts for this test & student
  const testId = String(rawSub.testId || rawSub.bookTestId || rawSub.realTestId || rawSub.id || '');
  const cleanTId = testId.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
  const studentId = String(rawSub.studentId || rawSub.userId || rawSub.student_id || '');
  
  if (testId && typeof localStorage !== 'undefined') {
    const keys = [
      `draft_tracked_book_test_${testId}_${studentId}`,
      `draft_tracked_book_test_${cleanTId}_${studentId}`,
      `draft_tracked_book_test_${testId}`,
      `draft_tracked_book_test_${cleanTId}`,
      `quiz_answers_${testId}`,
      `quiz_answers_${cleanTId}`,
      `sub_latest_${testId}`,
      `sub_latest_${cleanTId}`
    ];
    for (const k of keys) {
      try {
        const stored = localStorage.getItem(k);
        if (stored) {
          const parsed = JSON.parse(stored);
          const candidateMap = parsed?.studentAnswers || parsed?.answers || (typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null);
          if (candidateMap && typeof candidateMap === 'object') {
            Object.entries(candidateMap).forEach(([qk, qv]) => {
              const qNo = parseInt(qk, 10);
              if (!isNaN(qNo)) {
                const letter = normalizeLetter(typeof qv === 'object' ? qv?.userAnswer : qv);
                if (letter) map[qNo] = letter;
              }
            });
            if (Object.keys(map).length > 0) return map;
          }
        }
      } catch (e) {}
    }
  }

  return map;
}

/**
 * Core: Standardizes any test submission into a full UnifiedSubmission
 */
export function normalizeUnifiedSubmission(rawSub, { books = [], bookTests = [], homeworks = [] } = {}) {
  if (!rawSub) return null;

  const raw = rawSub.raw_data || {};
  const meta = (Array.isArray(rawSub.answers) ? rawSub.answers.find(a => a?.type === 'metadata') : null) || rawSub.metadata || {};

  // 1. Identify Test & Book
  const testIdCandidate = String(
    rawSub.testId || rawSub.realTestId || rawSub.bookTestId ||
    meta.realTestId || meta.bookTestId || meta.testId ||
    raw.testId || raw.realTestId || rawSub.id || ''
  );
  const cleanCandidate = testIdCandidate.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');

  let matchedBookTest = (bookTests || []).find(bt => {
    const btIdStr = String(bt.id);
    const cleanBtId = btIdStr.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
    return btIdStr === testIdCandidate ||
      toUUID(btIdStr) === testIdCandidate ||
      (cleanBtId.length >= 3 && cleanBtId === cleanCandidate) ||
      (btIdStr.length >= 6 && testIdCandidate.includes(btIdStr));
  });

  const matchedHw = (homeworks || []).find(h =>
    String(h.id) === String(rawSub.hwId || rawSub.homeworkId || rawSub.homework_id || raw.hwId || raw.homeworkId || raw.homework_id || meta.hwId) ||
    String(h.id) === testIdCandidate
  );

  const hwRawData = typeof matchedHw?.raw_data === 'string'
    ? (() => { try { return JSON.parse(matchedHw.raw_data); } catch { return {}; } })()
    : (matchedHw?.raw_data || {});

  const isPhysHw = Boolean(
    matchedHw && (
      matchedHw.type === 'physicalExam' ||
      matchedHw.contentType === 'physicalExam' ||
      matchedHw.isPhysical === true ||
      matchedHw.isPhysicalExam === true ||
      hwRawData.type === 'physicalExam' ||
      hwRawData.contentType === 'physicalExam' ||
      hwRawData.isPhysical === true ||
      hwRawData.isPhysicalExam === true ||
      isExamBook(matchedHw)
    )
  );

  const bookId = String(
    matchedBookTest?.book_id || matchedBookTest?.bookId ||
    rawSub.bookId || raw.bookId || matchedHw?.bookId || ''
  );

  let matchedBook = (books || []).find(b =>
    String(b.id) === bookId ||
    toUUID(b.id) === bookId ||
    (matchedHw?.title && b.title && matchedHw.title.toLowerCase().includes(b.title.toLowerCase())) ||
    (testIdCandidate && b.id && testIdCandidate.includes(String(b.id)))
  );

  if (!matchedBook && Array.isArray(books) && books.length > 0) {
    const rawTitleCandidates = [
      rawSub.bookTitle,
      rawSub.book_title,
      meta.bookTitle,
      meta.book_title,
      matchedHw?.bookTitle,
      matchedHw?.title,
      rawSub.title && String(rawSub.title).includes('—') ? String(rawSub.title).split('—')[0] : ''
    ]
      .map(v => normalizeBookTitleKey(v))
      .filter(Boolean);

    if (rawTitleCandidates.length > 0) {
      matchedBook = books.find(b => {
        const bookTitleKey = normalizeBookTitleKey(b?.title);
        return bookTitleKey && rawTitleCandidates.includes(bookTitleKey);
      }) || null;
    }
  }

  let matchedBookWasFallback = false;
  if (!matchedBook && (rawSub.type === 'book' || rawSub.typeKey === 'book' || rawSub.sourceType === 'trackedBook' || testIdCandidate.startsWith('tbt_') || testIdCandidate.startsWith('bt_'))) {
    matchedBook = (books || []).find(b => isStandardOrMixedBook(b)) || null;
    matchedBookWasFallback = Boolean(matchedBook);
  }

  let matchedSubject = (matchedBook?.subjects || []).find(s =>
    String(s.id) === String(matchedBookTest?.subject_id || matchedBookTest?.subjectId)
  ) || (books || []).flatMap(b => b.subjects || []).find(s =>
    String(s.id) === String(matchedBookTest?.subject_id || matchedBookTest?.subjectId)
  );

  if (!matchedSubject && matchedBook) {
    const subjMatch = testIdCandidate.match(/subj_(\d+)/);
    if (subjMatch && matchedBook.subjects && matchedBook.subjects[parseInt(subjMatch[1], 10)]) {
      matchedSubject = matchedBook.subjects[parseInt(subjMatch[1], 10)];
    } else if (matchedBook.subjects && matchedBook.subjects.length > 0) {
      matchedSubject = matchedBook.subjects[0];
    }
  }

  let matchedTopic = (matchedSubject?.topics || []).find(t =>
    String(t.id) === String(matchedBookTest?.topic_id || matchedBookTest?.topicId)
  );

  if (!matchedTopic && matchedSubject) {
    const topMatch = testIdCandidate.match(/top_subj_\d+_(\d+)/) || testIdCandidate.match(/top_\w+_(\d+)/);
    if (topMatch && matchedSubject.topics && matchedSubject.topics[parseInt(topMatch[1], 10) - 1]) {
      matchedTopic = matchedSubject.topics[parseInt(topMatch[1], 10) - 1];
    } else if (matchedSubject.topics && matchedSubject.topics.length > 0) {
      matchedTopic = matchedSubject.topics[0];
    }
  }

  // Deep search in books tree if not found
  if (books && Array.isArray(books)) {
    for (const b of books) {
      if (!b.subjects || !Array.isArray(b.subjects)) continue;
      for (const s of b.subjects) {
        if (s.tests && Array.isArray(s.tests)) {
          const ft = s.tests.find(t => {
            const tIdStr = String(t.id);
            const cleanTId = tIdStr.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
            return tIdStr === testIdCandidate || (cleanTId.length >= 3 && cleanTId === cleanCandidate) || (tIdStr.length >= 6 && testIdCandidate.includes(tIdStr));
          });
          if (ft) {
            if (!matchedBookTest) matchedBookTest = { ...ft, bookId: b.id, subjectId: s.id };
            if (!matchedBook) matchedBook = b;
            if (!matchedSubject) matchedSubject = s;
            break;
          }
        }
        if (s.topics && Array.isArray(s.topics)) {
          for (const tp of s.topics) {
            if (tp.tests && Array.isArray(tp.tests)) {
              const ft = tp.tests.find(t => {
                const tIdStr = String(t.id);
                const cleanTId = tIdStr.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
                return tIdStr === testIdCandidate || (cleanTId.length >= 3 && cleanTId === cleanCandidate) || (tIdStr.length >= 6 && testIdCandidate.includes(tIdStr));
              });
              if (ft) {
                if (!matchedBookTest) matchedBookTest = { ...ft, bookId: b.id, subjectId: s.id, topicId: tp.id };
                if (!matchedBook) matchedBook = b;
                if (!matchedSubject) matchedSubject = s;
                if (!matchedTopic) matchedTopic = tp;
                break;
              }
            }
          }
        }
      }
      if (matchedBookTest) break;
    }
  }

  let rawBookTitle = rawSub.bookTitle || rawSub.book_title || meta.bookTitle || meta.book_title || matchedHw?.bookTitle || matchedHw?.title || (!matchedBookWasFallback ? matchedBook?.title : '') || '';
  if (!rawBookTitle && rawSub.title && rawSub.title.includes('—')) {
    rawBookTitle = rawSub.title.split('—')[0].trim();
  }
  const cleanBookTitle = (rawBookTitle || '').replace(/\s*\(Tüm Kitap Görevi\)/gi, '').replace(/\s*\(Tüm Kitap\)/gi, '').replace(/\s*\(Kendi Eklediğim\)/gi, '').trim();

  // Fast extraction if still not found
  if (!matchedBookTest && books && Array.isArray(books)) {
    const rawSubTitle = String(rawSub.testTitle || rawSub.title || meta.testTitle || meta.testName || matchedHw?.title || cleanBookTitle || '').trim();
    const candMatch = testIdCandidate.match(/_(\d+)$/);
    const i = candMatch ? parseInt(candMatch[1], 10) : 1;
    const isExamHint = Boolean(
      isPhysHw ||
      (!matchedHw && (
        rawSub.type === 'physicalExam' || rawSub.typeKey === 'physicalExam' || rawSub.isPhysicalExam ||
        matchedBook?.bookType === 'exam' ||
        String(rawSub.id || '').startsWith('me_') || String(testIdCandidate).startsWith('me_')
      ))
    );
    const fallbackTestName = isExamHint ? (rawSubTitle || matchedHw?.title || cleanBookTitle || 'Deneme Sınavı') : 'Test-1';
    const genName = (!isNaN(i) && i >= 1 && !isExamHint) ? (i <= 12 ? `Test-${i}` : (i <= 16 ? `Yeni Nesil ${i - 12}` : `Ü. Değ. ${i - 16}`)) : fallbackTestName;
    matchedBookTest = {
      id: testIdCandidate,
      name: rawSubTitle || genName,
      subjectName: rawSub.subject || (isExamHint ? 'Genel' : 'Genel'),
      isFallback: true
    };
  }

  // Gather all identifier strings for deep parsing
  const allIdAndTitleStrings = [
    testIdCandidate,
    rawSub.testId,
    rawSub.realTestId,
    rawSub.bookTestId,
    meta.realTestId,
    meta.bookTestId,
    meta.unitTopic,
    meta.topicName,
    rawSub.testTitle,
    rawSub.title,
    rawSub.unitTopic
  ].filter(Boolean).join(' ');

  // 1. Resolve exact subject name
  const validCurriculumSubjects = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'T.C. İnkılap Tarihi'];
  let subjectName = matchedSubject?.name;

  if (!subjectName || !validCurriculumSubjects.includes(subjectName)) {
    const subjIndexMatch = allIdAndTitleStrings.match(/subj_(\d+)/i);
    if (subjIndexMatch && matchedBook?.subjects && matchedBook.subjects.length > 0) {
      const sIdx = parseInt(subjIndexMatch[1], 10);
      if (!isNaN(sIdx) && matchedBook.subjects[sIdx]) {
        subjectName = matchedBook.subjects[sIdx].name;
      }
    }
  }

  if (!subjectName || !validCurriculumSubjects.includes(subjectName)) {
    if (matchedBook?.subject && validCurriculumSubjects.includes(matchedBook.subject)) {
      subjectName = matchedBook.subject;
    } else if (matchedBook?.subjects && matchedBook.subjects.length > 0 && validCurriculumSubjects.includes(matchedBook.subjects[0]?.name)) {
      subjectName = matchedBook.subjects[0].name;
    } else if (rawSub.subject && validCurriculumSubjects.includes(rawSub.subject)) {
      subjectName = rawSub.subject;
    } else if (matchedHw?.subject && validCurriculumSubjects.includes(matchedHw.subject)) {
      subjectName = matchedHw.subject;
    } else {
      subjectName = 'Türkçe';
    }
  }

  if (!subjectName || !validCurriculumSubjects.includes(subjectName)) {
    const subjIndexMatch = allIdAndTitleStrings.match(/subj_(\d+)/i);
    if (subjIndexMatch && matchedBook?.subjects && matchedBook.subjects.length > 0) {
      const sIdx = parseInt(subjIndexMatch[1], 10);
      if (!isNaN(sIdx) && matchedBook.subjects[sIdx]) {
        subjectName = matchedBook.subjects[sIdx].name;
      }
    }
  }

  if (!subjectName || !validCurriculumSubjects.includes(subjectName)) {
    if (matchedBook?.subject && validCurriculumSubjects.includes(matchedBook.subject)) {
      subjectName = matchedBook.subject;
    } else if (matchedBook?.subjects && matchedBook.subjects.length > 0 && validCurriculumSubjects.includes(matchedBook.subjects[0]?.name)) {
      subjectName = matchedBook.subjects[0].name;
    } else if (rawSub.subject && validCurriculumSubjects.includes(rawSub.subject)) {
      subjectName = rawSub.subject;
    } else if (matchedHw?.subject && validCurriculumSubjects.includes(matchedHw.subject)) {
      subjectName = matchedHw.subject;
    } else {
      subjectName = 'Türkçe';
    }
  }

  // Detect if this item is a true Physical Exam / Mock Exam (Deneme Sınavı)
  // Sadece fiziki denemeden atananlar veya fiziki deneme modülü sınavları Deneme Sınavı olmalıdır!
  const isDirectExam = Boolean(
    isPhysHw ||
    (!matchedHw && (
      rawSub.type === 'physicalExam' || rawSub.typeKey === 'physicalExam' || rawSub.isPhysicalExam || rawSub.isPhysical ||
      raw.type === 'physicalExam' || raw.typeKey === 'physicalExam' || raw.isPhysicalExam || raw.isPhysical ||
      (matchedBook && isExamBook(matchedBook)) ||
      matchedBook?.bookType === 'exam' ||
      matchedBook?.isPhysicalExam === true ||
      String(rawSub.id || '').startsWith('me_') || String(testIdCandidate).startsWith('me_') ||
      String(rawSub.hwId || '').startsWith('me_') ||
      rawSub.sourceType === 'mockExam' || rawSub.sourceType === 'physicalExam' ||
      (rawSub.isExam && !matchedBook)
    ))
  );

  // 2. Resolve exact unit name (1. Ünite, 2. Ünite, 3. Ünite, 4. Ünite, 5. Ünite...)
  // IMPORTANT: Deneme / Sınav NEVER has a unit!
  let topicName = null;
  if (!isDirectExam) {
    topicName = matchedTopic?.name || meta.topicName || meta.unitTopic || rawSub.topic || rawSub.unitTopic || matchedBookTest?.topicName || null;
    if (!topicName || topicName === 'Genel Konu' || topicName === '1. Ünite') {
      const unitMatch = allIdAndTitleStrings.match(/top_subj_\d+_(\d+)/i) ||
                        allIdAndTitleStrings.match(/top_\w+_(\d+)/i) ||
                        allIdAndTitleStrings.match(/(\d+)[\._\s]*[uüÜU]nite/i) ||
                        allIdAndTitleStrings.match(/(\d+)\.\s*Ünite/i);
      if (unitMatch && parseInt(unitMatch[1], 10) <= 30 && unitMatch[1].length <= 2) {
        topicName = `${unitMatch[1]}. Ünite`;
      } else {
        topicName = null; // NEVER default to fake '1. Ünite' or huge timestamp numbers!
      }
    }
  }

  // 3. Resolve clean test name (Test-1, Test-8, Yeni Nesil 6, 9-10. Sayfa 1. Ünite - PARAGRAF TEST - 1...)
  let testName = matchedBookTest?.name;
  if (isDirectExam) {
    const examCandidate = cleanBookTitle || matchedHw?.title || rawSub.testTitle || rawSub.title || meta.testTitle || '';
    if (examCandidate && /deneme|sınav/i.test(examCandidate)) {
      testName = examCandidate;
    }
  }

  if (!testName || testName === 'Test') {
    const rawT = rawSub.testName || rawSub.testTitle || rawSub.title || meta.testTitle || meta.testName || '';
    if (rawT.includes('—')) {
      const cleanT = rawT.split('—').pop().trim();
      const parenMatch = cleanT.match(/\((.*?)\)/);
      if (parenMatch) testName = parenMatch[1].trim();
      else if (cleanT) testName = cleanT;
    } else if (rawT) {
      testName = rawT;
    }

    if (!testName || testName === 'Test') {
      const candidates = [
        rawSub.testName,
        rawSub.name,
        meta.testName,
        rawSub.testTitle,
        rawSub.title,
        meta.testTitle
      ].filter(Boolean);

      for (const c of candidates) {
        const match = String(c).match(/(Test[-\s]?\d+|Yeni Nesil[-\s]?\d+|Ü\.?\s?Değ\.?[-\s]?\d+|Ünite Değerlendirme[-\s]?\d+)/i);
        if (match && !match[0].includes('Tüm Kitap')) {
          testName = match[0].replace(/Ünite Değerlendirme/i, 'Ü. Değ.');
          break;
        }
      }
    }
  }

  if (!testName || testName === 'Test' || testName.includes('(Tüm Kitap Görevi)') || testName.includes('(Tüm Kitap)') || testName === matchedHw?.title) {
    const tIdStr = String(testIdCandidate);
    const match = tIdStr.match(/(Test[-\s]?\d+|Yeni Nesil[-\s]?\d+|Ü\.?\s?Değ\.?[-\s]?\d+)/i);
    if (match) {
      testName = match[0];
    } else {
      const tbtNumMatch = tIdStr.match(/_(\d+)$/);
      if (tbtNumMatch) {
        const testNum = parseInt(tbtNumMatch[1], 10);
        if (!isNaN(testNum) && testNum >= 1 && testNum <= 30) {
          testName = testNum <= 12 ? `Test-${testNum}` : (testNum <= 16 ? `Yeni Nesil ${testNum - 12}` : `Ü. Değ. ${testNum - 16}`);
        } else if (rawSub.testTitle && !rawSub.testTitle.includes('(Tüm Kitap Görevi)') && !rawSub.testTitle.includes('Tüm Kitap')) {
          testName = rawSub.testTitle;
        } else if (rawSub.title && !rawSub.title.includes('(Tüm Kitap Görevi)') && !rawSub.title.includes('Tüm Kitap')) {
          testName = rawSub.title;
        } else {
          testName = rawSub.title || rawSub.testTitle || 'Test';
        }
      } else {
        testName = rawSub.title || rawSub.testTitle || 'Test';
      }
    }
  }

  const fullTitle = isDirectExam
    ? (testName || cleanBookTitle || matchedHw?.title || rawSub.title || 'Deneme Sınavı')
    : (cleanBookTitle
      ? (topicName ? `${cleanBookTitle} — ${subjectName} › ${topicName} (${testName})` : `${cleanBookTitle} — ${subjectName} (${testName})`)
      : (topicName ? `${subjectName} › ${topicName} (${testName})` : (rawSub.title || testName)));

  // 3. Question Count & Answer Key
  const rawAnswerKey = matchedBookTest?.answer_key || matchedBookTest?.answerKey || rawSub.answerKey || rawSub.answer_key || matchedHw?.answerKey || {};
  const answerKey = normalizeAnswerKey(rawAnswerKey);

  const studentAnswersMap = normalizeStudentAnswers(rawSub);

  const expCorrect = rawSub.correctCount ?? rawSub.correct_count ?? rawSub.correct ?? raw.correctCount ?? raw.correct_count;
  const expWrong = rawSub.wrongCount ?? rawSub.wrong_count ?? rawSub.wrong ?? raw.wrongCount ?? raw.wrong_count;
  const expEmpty = rawSub.emptyCount ?? rawSub.empty_count ?? rawSub.blankCount ?? rawSub.blank_count ?? rawSub.empty ?? raw.emptyCount ?? raw.empty_count;

  const answersList = Array.isArray(rawSub.answers) ? rawSub.answers.filter(a => a && a.type !== 'metadata') : [];
  const actualAnswersCount = answersList.length;
  const hwTotal = Number(matchedHw?.totalQuestions || matchedHw?.questionCount || 0);
  const rawTotal = Number(rawSub.totalQuestions || raw.totalQuestions || 0);
  const btTotal = Number(matchedBookTest?.question_count || matchedBookTest?.questionCount || 0);
  const numCorrect = (expCorrect !== undefined && expCorrect !== null) ? Number(expCorrect) : 0;
  const numWrong = (expWrong !== undefined && expWrong !== null) ? Number(expWrong) : 0;
  const numEmpty = (expEmpty !== undefined && expEmpty !== null) ? Number(expEmpty) : 0;
  const derivedQuestionsCount = numCorrect + numWrong + numEmpty;

  let totalQuestions = 0;
  if (actualAnswersCount > 0) {
    totalQuestions = actualAnswersCount;
  } else if (rawTotal > 0) {
    totalQuestions = rawTotal;
  } else if (hwTotal > 0) {
    totalQuestions = hwTotal;
  } else if (btTotal > 0 && !matchedBookTest?.isFallback) {
    totalQuestions = btTotal;
  } else {
    totalQuestions = Math.max(
      derivedQuestionsCount,
      Object.keys(studentAnswersMap).length,
      Object.keys(answerKey).length,
      1
    );
  }

  // 🛡️ Total questions cannot be smaller than confirmed answered questions
  if (numCorrect + numWrong > totalQuestions && numCorrect + numWrong > 0) {
    totalQuestions = numCorrect + numWrong + (numEmpty > 0 && numCorrect + numWrong + numEmpty <= 100 ? numEmpty : 0);
  }

  // If explicit correct and wrong count are present and numCorrect + numWrong <= totalQuestions,
  // do not let stale derived count artificially inflate total questions.
  if (totalQuestions <= 0) {
    totalQuestions = Math.max(derivedQuestionsCount, 1);
  }

  // 4. Mistake Reasons Map
  const mistakeReasons = rawSub.mistakeReasons || raw.mistakeReasons || {};
  if (Array.isArray(rawSub.answers)) {
    rawSub.answers.forEach(a => {
      const qNo = a.questionNo || a.questionIndex;
      const r = a.reason || a.mistakeReason;
      if (qNo && r && !mistakeReasons[qNo]) {
        mistakeReasons[qNo] = r;
      }
    });
  }

  // 5. Construct Normalized Detailed Answers
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  const detailedAnswers = [];

  const titleLower = String(rawSub.title || rawSub.testTitle || meta.testTitle || meta.testName || matchedHw?.title || cleanBookTitle || '').toLowerCase();
  
  const isBookOrPhysSub = Boolean(
    rawSub.type === 'book' ||
    rawSub.typeKey === 'book' ||
    rawSub.sourceType === 'trackedBook' ||
    rawSub.sourceType === 'bookTest' ||
    rawSub.sourceType === 'physicalExam' ||
    rawSub.bookId ||
    rawSub.bookTestId ||
    rawSub.isPhysical ||
    matchedBookTest !== null ||
    isPhysHw
  );

  const isExplicitMC = Boolean(
    /\bçok\b|\bcok\b|çoktan|coktan/i.test(titleLower) ||
    rawSub.type === 'multiple_choice' ||
    rawSub.type === 'coktan_secmeli' ||
    rawSub.questionType === 'multiple_choice' ||
    rawSub.questionType === 'coktan_secmeli' ||
    rawSub.contentType === 'multiple_choice' ||
    rawSub.contentType === 'coktan_secmeli' ||
    matchedHw?.type === 'multiple_choice' ||
    matchedHw?.contentType === 'multiple_choice' ||
    (isBookOrPhysSub && !rawSub.isOpenEnded && rawSub.questionType !== 'acik_uclu') ||
    (Array.isArray(rawSub.answers) && rawSub.answers.length > 0 && rawSub.answers.every(a => 
      typeof a === 'number' || (typeof a === 'string' && /^[A-E]$/i.test(a)) ||
      (!a.isOpenEnded && !a.is_open_ended && a.type !== 'open_ended' && a.questionType !== 'acik_uclu' &&
      (!a.userAnswerText || String(a.userAnswerText).trim().length === 0))
    ))
  );

  const hasOEKeywords = !isExplicitMC && !isBookOrPhysSub && (
    titleLower.includes('açık uçlu') ||
    titleLower.includes('acik uclu') ||
    titleLower.includes('klasik sınav') ||
    titleLower.includes('klasik yazılı') ||
    titleLower.includes('görsel klasik')
  );

  const hasWrittenAnswers = Boolean(
    (rawSub.openEndedText && Object.keys(rawSub.openEndedText).length > 0) ||
    rawSub.writtenAnswer ||
    rawSub.writtenAnswers ||
    (Array.isArray(rawSub.answers) && rawSub.answers.some(a => 
      a?.isOpenEnded || a?.is_open_ended || a?.type === 'acik_uclu' || a?.type === 'gorsel_klasik' || a?.type === 'open_ended' ||
      a?.writtenAnswer || (a?.userAnswerText && String(a.userAnswerText).trim() !== '' && String(a.userAnswerText).trim() !== 'empty' && a?.userAnswer === null) ||
      a?.maxScore !== undefined
    ))
  );

  const isSubWritten = isBookOrPhysSub
    ? hasWrittenAnswers
    : Boolean(
        rawSub.isOpenEnded === true ||
        rawSub.type === 'acik_uclu' ||
        rawSub.type === 'gorsel_klasik' ||
        rawSub.questionType === 'acik_uclu' ||
        rawSub.questionType === 'gorsel_klasik' ||
        rawSub.contentType === 'acik_uclu' ||
        rawSub.contentType === 'gorsel_klasik' ||
        matchedHw?.isOpenEnded === true ||
        matchedHw?.type === 'acik_uclu' ||
        matchedHw?.questionType === 'acik_uclu' ||
        hasWrittenAnswers ||
        (hasOEKeywords && (!isDirectExam && rawSub.type !== 'optik_form' && rawSub.type !== 'multiple_choice' && matchedBookTest === null))
      );

  const isEvaluated = Boolean(
    rawSub.isAutoEvaluated === true ||
    rawSub.status === 'completed' ||
    rawSub.status === 'approved' ||
    rawSub.isApproved === true ||
    rawSub.approvalStatus === 'approved' ||
    rawSub.isEvaluated === true ||
    rawSub.isEvaluatedByTeacher === true ||
    rawSub.evaluatedByTeacher === true ||
    rawSub.status === 'evaluated' ||
    rawSub.status === 'graded' ||
    Boolean(rawSub.teacherFeedback || rawSub.teacherNote) ||
    Boolean(rawSub.teacherScores && Object.keys(rawSub.teacherScores).length > 0) ||
    Boolean(rawSub.evaluatedAt && (rawSub.teacherFeedback || rawSub.teacherNote || rawSub.isEvaluated || rawSub.status === 'evaluated')) ||
    (Array.isArray(rawSub.answers) && rawSub.answers.some(a => a && (a.evaluatedByTeacher || (a.score !== undefined && a.score !== null && a.score !== 'empty' && a.score !== 'pending' && a.score !== ''))))
  );

  const isPendingEvaluation = isSubWritten && !isEvaluated && rawSub.status !== 'completed' && rawSub.status !== 'approved' && rawSub.isAutoEvaluated !== true;

  const hasGenuineAnswers = answersList.length > 0 && answersList.some(a =>
    (a?.userAnswer !== undefined && a?.userAnswer !== null && String(a.userAnswer).trim() !== '') ||
    (a?.userAnswerText !== undefined && a?.userAnswerText !== null && String(a.userAnswerText).trim() !== '') ||
    (a?.studentAnswerText !== undefined && a?.studentAnswerText !== null && String(a.studentAnswerText).trim() !== '') ||
    a?.isCorrect !== undefined ||
    a?.score !== undefined ||
    a?.teacherFeedback ||
    a?.teacherScore !== undefined
  );

  if (hasGenuineAnswers) {
    let localCorrect = 0;
    let localWrong = 0;
    let localBlank = 0;

    answersList.forEach((a, idx) => {
      const qNo = (a.questionNo !== undefined && a.questionNo !== null && !isNaN(Number(a.questionNo)))
        ? Number(a.questionNo)
        : (idx + 1);

      let uAns = a.userAnswer ?? a.studentAnswer ?? a.answer ?? a.selectedOption ?? a.userAnswerText ?? a.studentAnswerText ?? studentAnswersMap[qNo] ?? studentAnswersMap[String(qNo)] ?? rawSub.studentAnswers?.[qNo] ?? rawSub.studentAnswers?.[String(qNo)] ?? rawSub.questionAnswers?.[qNo] ?? rawSub.questionAnswers?.[String(qNo)] ?? '';
      let uAnsStr = (uAns !== null && uAns !== undefined) ? String(uAns).trim() : '';
      const cAns = a.correctAnswer ?? a.correctAnswerText ?? a.correctOption ?? a.correct_answer ?? answerKey[qNo] ?? answerKey[String(qNo)] ?? '';
      const cAnsStr = (cAns !== null && cAns !== undefined) ? String(cAns).trim() : '';

      let isCorrect = a.isCorrect !== undefined ? a.isCorrect : (a.status === 'correct' ? true : (a.status === 'wrong' ? false : undefined));

      // If marked correct but student letter was omitted during serialization, reconstruct from answer key
      if ((!uAnsStr || uAnsStr === 'empty' || uAnsStr === 'Boş') && (isCorrect === true || a.status === 'correct') && cAnsStr) {
        uAnsStr = cAnsStr;
      }

      const isBlank = !uAnsStr || uAnsStr === 'empty' || uAnsStr === 'Boş';

      if (isCorrect === undefined || isCorrect === null) {
        if (Number(a.score || 0) > 0) {
          isCorrect = true;
        } else if (isBlank) {
          isCorrect = null;
        } else if (cAnsStr && uAnsStr) {
          const matchResult = compareOpenEndedAnswers(uAnsStr, cAnsStr);
          isCorrect = matchResult !== null ? matchResult : (uAnsStr.toLowerCase() === cAnsStr.toLowerCase());
        }
      }

      // Safeguard: A truly blank response with no key match can never be marked as correct
      if (isBlank && isCorrect === true && !cAnsStr) {
        isCorrect = null;
      }

      if (isCorrect === true) localCorrect++;
      else if (isBlank || isCorrect === null) localBlank++;
      else localWrong++;

      detailedAnswers.push({
        questionNo: qNo,
        score: a.score !== undefined ? a.score : (isCorrect === true ? 1 : 0),
        maxScore: a.maxScore || 10,
        teacherFeedback: a.teacherFeedback || a.teacherNote || null,
        userAnswer: uAnsStr || null,
        userAnswerText: a.userAnswerText || a.studentAnswerText || uAnsStr || '',
        correctAnswer: cAnsStr || null,
        isCorrect: isCorrect
      });
    });

    if (expCorrect === undefined || expCorrect === null) {
      correctCount = localCorrect;
      wrongCount = localWrong;
      blankCount = localBlank;
    }
  } else {
    for (let i = 1; i <= totalQuestions; i++) {
      const userLetter = studentAnswersMap[i] || null;
      const correctLetter = answerKey[i] || null;

      let isCorrect = null;
      if (userLetter && correctLetter) {
        isCorrect = (userLetter === correctLetter);
      } else if (userLetter && !correctLetter) {
        isCorrect = null;
      } else if (!userLetter) {
        isCorrect = null;
      }

      if (isCorrect === true) correctCount++;
      else if (isCorrect === false) wrongCount++;
      else blankCount++;

      detailedAnswers.push({
        questionNo: i,
        userAnswer: userLetter,
        correctAnswer: correctLetter,
        isCorrect
      });
    }
  }

  // 5. Override explicit counts if present
  if (expCorrect !== undefined && expCorrect !== null && !isNaN(Number(expCorrect))) {
    correctCount = Number(expCorrect);
  }
  if (expWrong !== undefined && expWrong !== null && !isNaN(Number(expWrong))) {
    wrongCount = Number(expWrong);
  }
  if (totalQuestions > 0) {
    if (expEmpty !== undefined && expEmpty !== null && !isNaN(Number(expEmpty)) && (correctCount + wrongCount + Number(expEmpty) === totalQuestions)) {
      blankCount = Number(expEmpty);
    } else {
      blankCount = Math.max(0, totalQuestions - correctCount - wrongCount);
    }
  } else if (expEmpty !== undefined && expEmpty !== null && !isNaN(Number(expEmpty))) {
    blankCount = Number(expEmpty);
  }

  // If student marked answers were not recorded letter-by-letter, align detailedAnswers with explicit correct/wrong counts
  if ((!hasGenuineAnswers && Object.keys(studentAnswersMap).length === 0 && (correctCount > 0 || wrongCount > 0)) ||
      (detailedAnswers.length > 0 && detailedAnswers.every(a => !a.userAnswer && (a.isCorrect === true || a.isCorrect === false)))) {
    detailedAnswers.forEach((ans, idx) => {
      if (idx < correctCount) {
        ans.isCorrect = true;
        if (!ans.userAnswer && ans.correctAnswer) ans.userAnswer = ans.correctAnswer;
      } else if (idx < correctCount + wrongCount) {
        ans.isCorrect = false;
        if (!ans.userAnswer) ans.userAnswer = ans.correctAnswer === 'A' ? 'B' : 'A';
      } else {
        ans.isCorrect = null;
      }
    });
  } else {
    // Fill in missing userAnswer for confirmed correct items
    detailedAnswers.forEach(ans => {
      if (!ans.userAnswer && ans.isCorrect === true && ans.correctAnswer) {
        ans.userAnswer = ans.correctAnswer;
      }
    });
  }

  // 6. Score & Net Calculation
  const expScorePct = rawSub.scorePercentage ?? rawSub.score_percentage ?? rawSub.pct ?? raw.scorePercentage;
  let scorePercentage = null;
  if (!isPendingEvaluation) {
    if (totalQuestions > 0 && correctCount >= 0) {
      scorePercentage = Math.min(100, Math.max(0, Math.round((correctCount / totalQuestions) * 100)));
    } else if (expScorePct !== undefined && expScorePct !== null && !isNaN(Number(expScorePct))) {
      scorePercentage = Math.min(100, Math.max(0, Math.round(Number(expScorePct))));
    } else if (rawSub.score !== undefined && rawSub.score !== null && !isNaN(Number(rawSub.score)) && Number(rawSub.score) > 10) {
      scorePercentage = Math.min(100, Math.max(0, Math.round(Number(rawSub.score))));
    }
  }

  const expNet = rawSub.totalNet ?? rawSub.total_net ?? rawSub.net ?? raw.totalNet;
  const netScore = isPendingEvaluation
    ? null
    : ((expNet !== undefined && expNet !== null && !isNaN(Number(expNet)))
        ? Number(Number(expNet).toFixed(2))
        : Number((correctCount - (wrongCount / 4)).toFixed(2)));

  // 7. Date Resolution
  const dateVal = extractItemDate(rawSub);

  // Extract genuine timestamp if available, otherwise fallback to noon UTC on dateVal
  const rawTimestampCandidate = (
    meta?.submittedAt || meta?.completedAt || meta?.createdAt ||
    rawSub.submittedAt || rawSub.submitted_at || rawSub.completedAt || rawSub.completed_at ||
    rawSub.createdAt || rawSub.created_at || rawSub.date ||
    raw.submittedAt || raw.submitted_at || raw.completedAt || raw.completed_at ||
    raw.createdAt || raw.created_at || raw.date
  );

  let resolvedSubmittedAt = null;
  if (rawTimestampCandidate) {
    if (typeof rawTimestampCandidate === 'number') {
      const ts = rawTimestampCandidate < 10000000000 ? rawTimestampCandidate * 1000 : rawTimestampCandidate;
      resolvedSubmittedAt = new Date(ts).toISOString();
    } else if (typeof rawTimestampCandidate === 'string' && (rawTimestampCandidate.includes('T') || /^\d{10,13}$/.test(rawTimestampCandidate.trim()))) {
      const parsed = new Date(/^\d{10,13}$/.test(rawTimestampCandidate.trim()) ? Number(rawTimestampCandidate.trim()) : rawTimestampCandidate).toISOString();
      if (parsed && parsed !== 'Invalid Date') resolvedSubmittedAt = parsed;
    }
  }

  // Also check if ID contains epoch timestamp (e.g. sub_1787..., me_1787...)
  if (!resolvedSubmittedAt) {
    const idCandidates = [
      String(meta?.realId || ''),
      String(meta?.submissionId || ''),
      String(rawSub.submissionId || ''),
      String(rawSub.id || '')
    ];
    for (const cid of idCandidates) {
      const match = cid.match(/(?:sub_|me_)?(1[6-9]\d{11,12})/);
      if (match) {
        const num = Number(match[1]);
        if (!isNaN(num) && num > 1600000000000) {
          resolvedSubmittedAt = new Date(num).toISOString();
          break;
        }
      }
    }
  }

  if (!resolvedSubmittedAt) {
    const [y, m, d] = dateVal.split('-').map(Number);
    resolvedSubmittedAt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toISOString();
  }

  // 8. Unique Clean ID & Subject/Type Keys
  const studentId = String(rawSub.studentId ?? rawSub.userId ?? rawSub.student_id ?? '');
  const realTestId = matchedBookTest?.id || testIdCandidate;
  const uniqueId = String(rawSub.id || rawSub.submissionId || `${rawSub.hwId || 'sub'}_${studentId}_${realTestId}`);

  const isPhysicalExam = isDirectExam;

  const isHomework = Boolean(
    rawSub.hwId ||
    rawSub.homeworkId ||
    rawSub.homework_id ||
    raw.hwId ||
    raw.homeworkId ||
    raw.homework_id ||
    meta.hwId ||
    matchedHw
  );

  const isBookTest = !isPhysicalExam && !isHomework && Boolean(
    matchedBook ||
    (matchedBookTest && !matchedBookTest.isFallback) ||
    rawSub.bookId ||
    rawSub.bookTestId ||
    rawSub.sourceType === 'trackedBook' ||
    rawSub.sourceType === 'book' ||
    rawSub.typeKey === 'book' ||
    cleanBookTitle ||
    String(realTestId).startsWith('tbt_') ||
    String(realTestId).startsWith('tb_')
  );

  const typeKey = isPhysicalExam
    ? 'physicalExam'
    : (isHomework ? 'homework' : (isBookTest ? 'book' : 'individual'));

  const sourceType = isPhysicalExam
    ? 'physicalExam'
    : (isHomework ? 'homework' : (isBookTest ? 'book' : 'submission'));

  const calculatedSubjectKey = getSubjectKey({ fullTitle, subjectName });

  let subjectStats = rawSub.subjectStats || rawSub.metadata?.subjectStats;
  if (!subjectStats && matchedHw?.submissions) {
    const hwSub = matchedHw.submissions.find(s => {
      const sSid = String(s.studentId || s.student_id || '');
      return sSid === String(studentId) || (toUUID(sSid) && toUUID(sSid) === String(studentId));
    });
    if (hwSub?.subjectStats) {
      subjectStats = hwSub.subjectStats;
    }
  }

  // Extract per-subject breakdown for multi-subject or single-subject tests
  const scores = {};
  if (rawSub.scores && typeof rawSub.scores === 'object') {
    Object.entries(rawSub.scores).forEach(([k, v]) => {
      const d = Number(v.d ?? v.correct ?? 0);
      const y = Number(v.y ?? v.wrong ?? 0);
      const b = Number(v.b ?? v.empty ?? v.blank ?? 0);
      const net = v.net !== undefined ? Number(v.net) : parseFloat((d - y / 4).toFixed(2));
      scores[k] = { d, y, b, correct: d, wrong: y, empty: b, blank: b, net };
    });
  } else if (subjectStats) {
    const rawList = Array.isArray(subjectStats) ? subjectStats : (Array.isArray(subjectStats.subjectStats) ? subjectStats.subjectStats : Object.values(subjectStats));
    rawList.forEach(item => {
      if (item && item.name) {
        const d = Number(item.correct ?? item.d ?? 0);
        const y = Number(item.wrong ?? item.y ?? 0);
        const b = Number(item.blank ?? item.b ?? item.empty ?? 0);
        const net = item.net !== undefined ? Number(item.net) : parseFloat((d - y / 4).toFixed(2));
        scores[item.name] = { d, y, b, correct: d, wrong: y, empty: b, blank: b, net, totalQ: item.count || (d + y + b) };
      }
    });
  }

  // If no multi-subject breakdown, use the primary subject of the test
  if (Object.keys(scores).length === 0 && subjectName && subjectName !== 'Genel') {
    scores[subjectName] = {
      d: correctCount,
      y: wrongCount,
      b: blankCount,
      correct: correctCount,
      wrong: wrongCount,
      empty: blankCount,
      blank: blankCount,
      net: netScore
    };
  }

  const isMultiSubjectExam = isDirectExam || Object.keys(scores).length > 1 || (isPhysicalExam && (matchedHw?.title || cleanBookTitle));
  const finalDisplayTitle = isMultiSubjectExam ? (matchedHw?.title || cleanBookTitle || rawSub.testTitle || rawSub.title || testName) : fullTitle;
  const finalSubjectName = (isMultiSubjectExam || rawSub.subject === 'Genel') ? 'Genel' : subjectName;

  return {
    id: uniqueId,
    submissionId: uniqueId,
    scores,
    supabaseId: rawSub.supabaseId || (toUUID(rawSub.id) ? rawSub.id : null),
    sourceType,
    typeKey,
    isPhysicalExam,
    isExam: isPhysicalExam,
    
    testId: realTestId,
    bookTestId: realTestId,
    realTestId,
    testName: isMultiSubjectExam ? finalDisplayTitle : testName,
    testTitle: finalDisplayTitle,
    title: isMultiSubjectExam ? finalDisplayTitle : (testName || finalDisplayTitle),
    fullTitle: finalDisplayTitle,
    bookId: bookId || null,
    bookTitle: cleanBookTitle,
    subjectId: isMultiSubjectExam ? null : (matchedSubject?.id || null),
    subjectName: finalSubjectName,
    subject: finalSubjectName,
    subjectKey: calculatedSubjectKey,
    topicId: isMultiSubjectExam ? null : (matchedTopic?.id || null),
    topicName: isMultiSubjectExam ? null : topicName,
    unitTopic: isMultiSubjectExam ? null : topicName,
    
    studentId,
    date: dateVal,
    submittedAt: resolvedSubmittedAt || dateVal,
    
    totalQuestions,
    correctCount,
    wrongCount,
    blankCount,
    emptyCount: blankCount,
    scorePercentage,
    score: scorePercentage,
    computedScore: scorePercentage,
    pct: scorePercentage,
    netScore,
    totalNet: netScore,
    net: netScore,
    
    answerKey,
    studentAnswersMap,
    answers: detailedAnswers,
    mistakeReasons,
    
    isOpenEnded: isSubWritten,
    isEvaluated,
    isEvaluatedByTeacher: isEvaluated,
    isPendingEvaluation,
    isPendingEval: isPendingEvaluation,
    type: isSubWritten ? 'acik_uclu' : (rawSub.type || (matchedBookTest ? 'optik_form' : 'coktan_secmeli')),
    questionType: isSubWritten ? 'acik_uclu' : (rawSub.questionType || (matchedBookTest ? 'optik_form' : 'coktan_secmeli')),
    sourceFormat: isSubWritten ? 'yazili' : (matchedBookTest ? 'physical' : 'digital'),
    openEndedText: rawSub.openEndedText || rawSub.openEndedAnswers || null,
    questionsList: rawSub.questionsList || rawSub.questions || [],
    teacherFeedback: rawSub.teacherFeedback || rawSub.teacherNote || '',
    status: isEvaluated ? 'evaluated' : (rawSub.status || 'completed'),

    raw: rawSub
  };
}

  /**
   * 🚫 SILINMIS KITAP FILTRESI
   *
   * Silinen kitaplarin sonuclari DB'de kalabiliyor (submissions tablosunda book_id kolonu yok).
   * Aktif kitap katalogu (books) yuklendiginde, aktif baslik/id listesine uymayan kitap
   * kayitlari silinmis kitap olarak degerlendirilir. Manuel testler, basliksiz/genel
   * kayitlar ve aktif kitap sonuclari korunur.
   */
  const BOOK_TITLE_SUFFIX_REGEX = /\s*\((?:Tüm Kitap Görevi|Tüm Kitap|Kendi Eklediğim)\)\s*/gi;

  export function normalizeBookTitleKey(value) {
    return String(value || '')
      .replace(BOOK_TITLE_SUFFIX_REGEX, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase('tr');
  }

  function parseRawObject(value) {
    if (!value) return {};
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }
    return typeof value === 'object' ? value : {};
  }

  function getSubmissionMetadata(rawSub) {
    if (!rawSub) return {};
    if (Array.isArray(rawSub.answers)) {
      const meta = rawSub.answers.find(a => a?.type === 'metadata');
      if (meta) return meta;
    }
    return rawSub.metadata || {};
  }

  function getSubmissionRawObject(rawSub) {
    if (!rawSub) return {};
    return parseRawObject(rawSub.raw_data || rawSub.raw || {});
  }

  export function isManualSubmission(rawSub) {
    if (!rawSub) return false;
    const meta = getSubmissionMetadata(rawSub);
    const raw = getSubmissionRawObject(rawSub);
    const original = rawSub.raw && typeof rawSub.raw === 'object' ? rawSub.raw : null;
    const originalMeta = original ? getSubmissionMetadata(original) : null;
    const sourceTypes = [
      rawSub.sourceType,
      rawSub.source_type,
      meta?.sourceType,
      meta?.source_type,
      raw.sourceType,
      original?.sourceType,
      originalMeta?.sourceType
    ].map(v => String(v || '').toLowerCase());
    const manualFlags = [
      rawSub.isManual,
      meta?.isManual,
      raw.isManual,
      original?.isManual,
      originalMeta?.isManual
    ];
    return Boolean(
      manualFlags.some(v => v === true || v === 'true') ||
      sourceTypes.some(v => v === 'manual_test' || v === 'manual') ||
      String(rawSub.id || '').startsWith('sub_manual') ||
      String(rawSub.testId || rawSub.realTestId || '').startsWith('sub_manual')
    );
  }

  function collectSubmissionBookIds(rawSub, meta = null) {
    const m = meta || getSubmissionMetadata(rawSub);
    const raw = getSubmissionRawObject(rawSub);
    return [
      rawSub.bookId,
      rawSub.book_id,
      rawSub.parentBookId,
      m?.bookId,
      m?.book_id,
      raw.bookId,
      raw.book_id
    ].filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(v => String(v).trim());
  }

  function collectSubmissionBookTitles(rawSub, meta = null) {
    const m = meta || getSubmissionMetadata(rawSub);
    const raw = getSubmissionRawObject(rawSub);
    return [
      rawSub.bookTitle,
      rawSub.book_title,
      m?.bookTitle,
      m?.book_title,
      raw.bookTitle,
      raw.book_title
    ].filter(v => typeof v === 'string' && v.trim() !== '');
  }

  function collectSubmissionHwIds(rawSub, meta = null) {
    const m = meta || getSubmissionMetadata(rawSub);
    const raw = getSubmissionRawObject(rawSub);
    const list = [
      rawSub.hwId,
      rawSub.homeworkId,
      rawSub.homework_id,
      rawSub.hw_id,
      m?.hwId,
      m?.homeworkId,
      m?.homework_id,
      raw.hwId,
      raw.homeworkId,
      raw.homework_id
    ].filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(v => String(v).trim());
    const testIdStr = String(rawSub.testId || rawSub.realTestId || rawSub.id || '');
    if (testIdStr.startsWith('hw_')) list.push(testIdStr);
    return Array.from(new Set(list));
  }

  function addLookupId(set, value) {
    const s = String(value || '').trim();
    if (!s) return;
    set.add(s);
    set.add(s.toLowerCase());
    const u = toUUID(s);
    if (u) {
      set.add(String(u));
      set.add(String(u).toLowerCase());
    }
  }

  function matchesLookupId(set, value) {
    if (!set || !set.size || value === undefined || value === null) return false;
    const s = String(value).trim();
    if (!s) return false;
    if (set.has(s) || set.has(s.toLowerCase())) return true;
    const u = toUUID(s);
    return Boolean(u && (set.has(String(u)) || set.has(String(u).toLowerCase())));
  }

  function readDeletedBookRegistry() {
    const ids = new Set();
    const titles = new Set();
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const looksLikeId = (s) =>
      /^(tb_|tbt_|bt_|b_|book_|q_)/i.test(s) || uuidRe.test(s) || /^\d+$/.test(s);

    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('eTestDeletedBooks') : null;
      const parsed = raw ? JSON.parse(raw) : null;
      const list = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === 'object' ? Object.values(parsed) : []);
      list.forEach(item => {
        if (!item) return;
        if (typeof item === 'object') {
          if (item.id) addLookupId(ids, item.id);
          const titleKey = normalizeBookTitleKey(item.title);
          if (titleKey) titles.add(titleKey);
          return;
        }
        const s = String(item).trim();
        if (!s) return;
        addLookupId(ids, s);
        if (!looksLikeId(s)) {
          const titleKey = normalizeBookTitleKey(s);
          if (titleKey) titles.add(titleKey);
        }
      });
    } catch {}

    return { ids, titles };
  }

  function readDeletedHomeworkIdSet() {
    const ids = new Set();
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('eTestDeletedHomeworks') : null;
      const parsed = raw ? JSON.parse(raw) : null;
      const list = Array.isArray(parsed) ? parsed : [];
      list.forEach(id => {
        if (!id) return;
        const s = String(id).trim();
        addLookupId(ids, s);
        const clean = s.replace(/^hw_/, '');
        if (clean && clean !== s) addLookupId(ids, clean);
      });
    } catch {}
    return ids;
  }

  export function buildDeletedBookFilter({
    submissions = [],
    homeworks = [],
    books = [],
    bookTests = []
  } = {}) {
    const explicitDeleted = readDeletedBookRegistry();
    const explicitDeletedHomeworkIds = readDeletedHomeworkIdSet();

    const activeTitleKeys = new Set();
    const activeBookIds = new Set();
    const activeBookTestIds = new Set();
    let activeBookCount = 0;

    (books || []).forEach(b => {
      if (!b || b.isDeleted || b.deleted || b.deleted_at) return;
      activeBookCount++;
      const titleKey = normalizeBookTitleKey(b.title);
      if (titleKey) activeTitleKeys.add(titleKey);
      [b.id, b.book_id, b.supabaseId, b.uuid].forEach(v => addLookupId(activeBookIds, v));
    });

    (bookTests || []).forEach(bt => {
      if (!bt || bt.isDeleted || bt.deleted || bt.deleted_at) return;
      [bt.id, bt.testId, bt.test_id, bt.bookTestId].forEach(v => addLookupId(activeBookTestIds, v));
    });

    const hasActiveBookCatalog = activeBookCount > 0;
    const deletedTitleKeys = new Set(explicitDeleted.titles);
    const deletedBookIds = explicitDeleted.ids;

    const registerDeletedTitle = (rawTitle) => {
      const key = normalizeBookTitleKey(rawTitle);
      if (!key || activeTitleKeys.has(key)) return;
      deletedTitleKeys.add(key);
    };

    if (hasActiveBookCatalog) {
      (submissions || []).forEach(sub => {
        if (!sub || isManualSubmission(sub)) return;
        collectSubmissionBookTitles(sub).forEach(registerDeletedTitle);
      });
      (homeworks || []).forEach(hw => {
        if (!hw) return;
        const raw = parseRawObject(hw.raw_data);
        const linkedBookId = hw.bookId || hw.book_id || raw.bookId || raw.book_id;
        const isBookLinked = Boolean(
          linkedBookId ||
          hw.isBookAssignment ||
          hw.is_book_assignment ||
          raw.isBookAssignment ||
          raw.is_book_assignment
        );
        if (!isBookLinked) return;
        registerDeletedTitle(hw.title);
        registerDeletedTitle(hw.bookTitle);
      });
    }

    const homeworkMap = new Map();
    (homeworks || []).forEach(hw => {
      if (!hw) return;
      const raw = parseRawObject(hw.raw_data);
      const candidateIds = [hw.id, hw.supabaseId, hw.stringId, raw.id, raw.stringId]
        .filter(Boolean)
        .map(String);
      candidateIds.forEach(id => {
        homeworkMap.set(id, hw);
        homeworkMap.set(id.toLowerCase(), hw);
        const u = toUUID(id);
        if (u) {
          homeworkMap.set(String(u), hw);
          homeworkMap.set(String(u).toLowerCase(), hw);
        }
        const clean = id.replace(/^hw_/, '');
        if (clean && clean !== id) homeworkMap.set(clean, hw);
      });
    });

    const findLinkedHomework = (hwIds) => {
      for (const hid of hwIds) {
        if (!hid) continue;
        const s = String(hid).trim();
        if (homeworkMap.has(s)) return homeworkMap.get(s);
        if (homeworkMap.has(s.toLowerCase())) return homeworkMap.get(s.toLowerCase());
        const u = toUUID(s);
        if (u && homeworkMap.has(String(u))) return homeworkMap.get(String(u));
        const clean = s.replace(/^hw_/, '');
        if (clean && homeworkMap.has(clean)) return homeworkMap.get(clean);
      }
      return null;
    };

    const titleStartsWithAnyKey = (titleKey, keySet) => {
      if (!titleKey || !keySet || !keySet.size) return false;
      for (const prefix of keySet) {
        if (!prefix) continue;
        if (titleKey === prefix) return true;
        const rest = titleKey.slice(prefix.length);
        if (titleKey.startsWith(prefix) && rest && /^[\s—–:\-›(]/.test(rest)) return true;
      }
      return false;
    };

    const isDeletedBookText = (text) => {
      const key = normalizeBookTitleKey(text);
      if (!key) return false;
      if (titleStartsWithAnyKey(key, activeTitleKeys)) return false;
      return titleStartsWithAnyKey(key, deletedTitleKeys);
    };

    const isHomeworkDeletedByBook = (hw) => {
      if (!hw) return false;
      const raw = parseRawObject(hw.raw_data);
      const hwIds = [hw.id, hw.supabaseId, hw.stringId, raw.id, raw.stringId].filter(Boolean).map(String);
      if (hwIds.some(id => matchesLookupId(explicitDeletedHomeworkIds, id))) return true;

      const hwTitleKey = normalizeBookTitleKey(hw.title || hw.bookTitle || '');
      if (hwTitleKey && activeTitleKeys.has(hwTitleKey)) return false;
      if (hwTitleKey && deletedTitleKeys.has(hwTitleKey)) return true;

      const bookIds = [hw.bookId, hw.book_id, raw.bookId, raw.book_id]
        .filter(v => v !== undefined && v !== null && String(v).trim() !== '')
        .map(v => String(v).trim());
      if (bookIds.some(id => matchesLookupId(deletedBookIds, id))) return true;
      if (bookIds.some(id => matchesLookupId(activeBookIds, id))) return false;

      const isBookLinked = Boolean(
        bookIds.length > 0 ||
        hw.isBookAssignment ||
        raw.isBookAssignment
      );
      if (hasActiveBookCatalog && isBookLinked && hwTitleKey && !activeTitleKeys.has(hwTitleKey)) {
        return true;
      }
      return false;
    };

    const isSubmissionDeletedByBook = (sub, linkedHw = null) => {
      if (!sub) return false;
      // Manuel testler her zaman korunur (kullaniciya ait serbest testler).
      if (isManualSubmission(sub)) return false;

      const meta = getSubmissionMetadata(sub);
      const raw = getSubmissionRawObject(sub);

      const bookIds = collectSubmissionBookIds(sub, meta);
      if (bookIds.some(id => matchesLookupId(deletedBookIds, id))) return true;

      const titleKeys = collectSubmissionBookTitles(sub, meta)
        .map(normalizeBookTitleKey)
        .filter(Boolean);
      if (titleKeys.some(key => activeTitleKeys.has(key))) return false;
      if (bookIds.some(id => matchesLookupId(activeBookIds, id))) return false;
      if (titleKeys.some(key => deletedTitleKeys.has(key))) return true;
      if (hasActiveBookCatalog && titleKeys.length > 0) return true;

      const testIds = [
        sub.testId,
        sub.realTestId,
        sub.bookTestId,
        sub.test_id,
        sub.book_test_id,
        meta?.realTestId,
        meta?.bookTestId,
        raw.testId,
        raw.realTestId
      ].filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(v => String(v).trim());
      if (testIds.some(id => matchesLookupId(activeBookTestIds, id))) return false;

      const hwIds = collectSubmissionHwIds(sub, meta);
      if (hwIds.some(id => matchesLookupId(explicitDeletedHomeworkIds, id))) return true;

      let hw = linkedHw;
      if (!hw && hwIds.length > 0) hw = findLinkedHomework(hwIds);
      if (hw && isHomeworkDeletedByBook(hw)) return true;

      const titleCandidates = [
        sub.fullTitle,
        sub.testTitle,
        sub.title,
        sub.dbTitle,
        sub.db_title,
        sub.testName,
        sub.name,
        meta?.fullTitle,
        meta?.testTitle,
        meta?.testName,
        raw.fullTitle,
        raw.testTitle,
        raw.title,
        raw.dbTitle,
        raw.db_title,
        raw.testName
      ].filter(v => typeof v === 'string' && v.trim() !== '');
      for (const title of titleCandidates) {
        const key = normalizeBookTitleKey(title);
        if (!key) continue;
        if (titleStartsWithAnyKey(key, activeTitleKeys)) return false;
        if (titleStartsWithAnyKey(key, deletedTitleKeys)) return true;
      }

      return false;
    };

    const isDeletedBookError = (err) => {
      if (!err) return false;
      const bookIds = [err.bookId, err.book_id, err.parentBookId].filter(Boolean);
      if (bookIds.some(id => matchesLookupId(deletedBookIds, id))) return true;
      const titleKeys = [err.bookTitle, err.testTitle, err.title]
        .map(normalizeBookTitleKey)
        .filter(Boolean);
      if (titleKeys.some(key => activeTitleKeys.has(key))) return false;
      return titleKeys.some(key => titleStartsWithAnyKey(key, deletedTitleKeys));
    };

    const filterSubmissions = (list = []) =>
      Array.isArray(list) ? list.filter(sub => !isSubmissionDeletedByBook(sub)) : [];

    const filterHomeworks = (list = []) =>
      Array.isArray(list) ? list.filter(hw => !isHomeworkDeletedByBook(hw)) : [];

    const filterBooks = (list = []) =>
      Array.isArray(list)
        ? list.filter(b => {
            if (!b || b.isDeleted || b.deleted || b.deleted_at) return false;
            if (matchesLookupId(deletedBookIds, b.id)) return false;
            const titleKey = normalizeBookTitleKey(b.title);
            if (!hasActiveBookCatalog && titleKey && deletedTitleKeys.has(titleKey)) return false;
            return true;
          })
        : [];

    const filterBookTests = (list = []) =>
      Array.isArray(list)
        ? list.filter(bt => {
            if (!bt || bt.isDeleted || bt.deleted || bt.deleted_at) return false;
            const bookId = bt.bookId || bt.book_id;
            if (bookId && matchesLookupId(deletedBookIds, bookId)) return false;
            return true;
          })
        : [];

    return {
      hasActiveBookCatalog,
      activeTitleKeys,
      deletedTitleKeys,
      deletedBookIds,
      explicitDeletedHomeworkIds,
      isSubmissionDeletedByBook,
      isHomeworkDeletedByBook,
      isDeletedBookError,
      isDeletedBookText,
      filterSubmissions,
      filterHomeworks,
      filterBooks,
      filterBookTests
    };
  }

  /**
   * Returns all unified submissions for a student across all sources, deduplicated and sorted by date.
   */
  export function getAllUnifiedStudentSubmissions({
    studentId,
    targetStudent = null,
    submissions = [],
    homeworks = [],
    books = [],
    bookTests = [],
    mockExams = [],
    excludeDeletedBooks = true
  }) {
    if (!studentId && !targetStudent) return [];

    const bookFilter = excludeDeletedBooks
      ? buildDeletedBookFilter({ submissions, homeworks, books, bookTests })
      : null;

    const studentIdStr = String(studentId || targetStudent?.id || '').trim();
    const studentUuidStr = toUUID(studentIdStr);

    const targetStudentObj = targetStudent || null;
    const targetIds = new Set([
      studentIdStr,
      studentUuidStr,
      String(targetStudentObj?.id || '').trim(),
      String(targetStudentObj?.supabaseId || '').trim(),
      String(targetStudentObj?.userId || '').trim(),
      String(targetStudentObj?.studentId || '').trim(),
      String(targetStudentObj?.student_id || '').trim(),
      String(targetStudentObj?.email || '').trim().toLowerCase()
    ].filter(Boolean));

    const isMatchStudent = (s) => {
      if (!s) return false;
      if (!studentIdStr && !targetStudentObj) return true;
      const sIds = [
        String(s.studentId ?? s.userId ?? s.student_id ?? s.raw_data?.studentId ?? s.raw_data?.student_id ?? '').trim(),
        String(s.studentEmail ?? s.email ?? s.raw_data?.email ?? '').trim().toLowerCase()
      ].filter(Boolean);
      return sIds.some(sid => targetIds.has(sid) || (toUUID(sid) && targetIds.has(String(toUUID(sid)))));
    };

    const results = [];
    const processedTestKeys = new Set();
    const processedAttemptSigs = new Set();

    const registerTestKeys = (sub, normalized) => {
      const sId = String(sub.id || sub.submissionId || sub.supabaseId || '');
      if (sId) processedTestKeys.add(sId);

      const candidateIds = [
        sub.test_id, sub.testId, sub.realTestId, sub.bookTestId,
        normalized?.testId, normalized?.realTestId, normalized?.bookTestId,
        sub.raw_data?.test_id, sub.raw_data?.testId,
        sub.hwId, sub.hw_id, sub.homeworkId,
        normalized?.hwId, normalized?.id, normalized?.bookId
      ].filter(Boolean);

      candidateIds.forEach(cid => {
        const str = String(cid);
        const clean = str.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
        processedTestKeys.add(str);
        processedTestKeys.add(clean);
        const u = toUUID(str);
        if (u) processedTestKeys.add(String(u));
      });

      const titleStr = normalized?.testTitle || normalized?.fullTitle || normalized?.testName || sub.title || sub.testTitle || sub.test_name || sub.name || '';
      const dateStr = String(normalized?.date || sub.created_at || sub.submittedAt || sub.date || '').slice(0, 10);
      const dCount = normalized?.correctCount ?? sub.correct_count ?? sub.correctCount ?? 0;
      const yCount = normalized?.wrongCount ?? sub.wrong_count ?? sub.wrongCount ?? 0;
      const qTotal = normalized?.totalQuestions ?? sub.totalQuestions ?? 0;
      const cleanTitle = String(titleStr).toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '');
      const sig = `${cleanTitle}_${dateStr}_${dCount}_${yCount}`;
      if (sig) processedAttemptSigs.add(sig);

      const scoreSig = `${dateStr}_${dCount}_${yCount}_${qTotal}`;
      if (scoreSig) processedAttemptSigs.add(`score_${scoreSig}`);
    };

    // 1. PRIMARY SOURCE: All student submissions from EvaluationContext / Supabase
    (submissions || []).filter(isMatchStudent).forEach(sub => {
      if (!sub || isDeletedItem(sub)) return;
      if (sub.status === 'in_progress' || sub.status === 'draft') return;
      if (bookFilter && bookFilter.isSubmissionDeletedByBook(sub)) return;

      const normalized = normalizeUnifiedSubmission(sub, { books, bookTests, homeworks });
      if (normalized && !isDeletedItem(normalized)) {
        registerTestKeys(sub, normalized);
        results.push(normalized);
      }
    });

    // 2. Homework Submissions not already in submissions table
    (homeworks || []).forEach(hw => {
      if (!hw || !hw.submissions || !Array.isArray(hw.submissions)) return;
      const hwIdStr = String(hw.id || '');
      const hwUuidStr = String(toUUID(hw.id) || '');
      if ((hwIdStr && processedTestKeys.has(hwIdStr)) || (hwUuidStr && processedTestKeys.has(hwUuidStr))) {
        return;
      }

      hw.submissions.filter(isMatchStudent).forEach(hs => {
        if (!hs || isDeletedItem(hs)) return;
        if (hs.status === 'in_progress' || hs.status === 'draft') return;

        const hsId = String(hs.id || hs.submissionId || hs.supabaseId || '');
        const hsTestId = String(hs.testId || hs.realTestId || hs.bookTestId || '');
        const hsClean = hsTestId.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
        const hsUuid = toUUID(hsTestId);

        const isAlreadyIn = (hsId && processedTestKeys.has(hsId)) ||
                            (hsTestId && processedTestKeys.has(hsTestId)) ||
                            (hsClean && processedTestKeys.has(hsClean)) ||
                            (hsUuid && processedTestKeys.has(String(hsUuid))) ||
                            (hwIdStr && processedTestKeys.has(hwIdStr));

        const titleStr = hs.testTitle || hs.title || hs.test_name || hs.name || hw.title || '';
        const cleanTitle = String(titleStr).toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '');
        const dateStr = String(hs.created_at || hs.submittedAt || hs.date || '').slice(0, 10);
        const dCount = hs.correct_count ?? hs.correctCount ?? 0;
        const yCount = hs.wrong_count ?? hs.wrongCount ?? 0;
        const qTotal = hs.totalQuestions || ((dCount + yCount) || 0);
        const sig = `${cleanTitle}_${dateStr}_${dCount}_${yCount}`;
        const isSigMatch = sig && processedAttemptSigs.has(sig);
        const isScoreSigMatch = processedAttemptSigs.has(`score_${dateStr}_${dCount}_${yCount}_${qTotal}`);

        if (isAlreadyIn || isSigMatch || isScoreSigMatch) return;

        const candidateSub = {
          ...hs,
          hwId: hw.id,
          homeworkId: hw.id,
          title: hs.title || hw.title,
          testTitle: hs.testTitle || hw.title
        };
        if (bookFilter && bookFilter.isSubmissionDeletedByBook(candidateSub)) return;

        const normalized = normalizeUnifiedSubmission({ ...candidateSub }, { books, bookTests, homeworks });
        if (normalized && !isDeletedItem(normalized)) {
          registerTestKeys(hs, normalized);
          results.push(normalized);
        }
      });
    });

    // 3. Mock Exams submissions not already added
    (mockExams || []).forEach(exam => {
      if (!exam || !exam.submissions || !Array.isArray(exam.submissions)) return;
      exam.submissions.filter(isMatchStudent).forEach(sub => {
        if (!sub || isDeletedItem(sub)) return;
        const subId = String(sub.id || sub.submissionId || sub.supabaseId || '');
        const subTestId = String(sub.testId || sub.realTestId || '');
        if ((subId && processedTestKeys.has(subId)) || (subTestId && processedTestKeys.has(subTestId))) return;

        const normalized = normalizeUnifiedSubmission({ ...sub, testTitle: exam.title, isExam: true }, { books, bookTests, homeworks });
        if (normalized && !isDeletedItem(normalized)) {
          registerTestKeys(sub, normalized);
          results.push(normalized);
        }
      });
    });

    // Intelligent Deduplication Pass
    // Sort strictly newest first by genuine timestamp (en yeniden en eskiye)
    results.sort((a, b) => {
      const timeB = new Date(b.submittedAt || b.date || b.createdAt || 0).getTime();
      const timeA = new Date(a.submittedAt || a.date || a.createdAt || 0).getTime();
      if (timeB !== timeA) {
        return timeB - timeA;
      }
      return 0;
    });

    const finalSeen = new Set();
    const finalResults = [];
    results.forEach(item => {
      const idStr = String(item.id || item.submissionId || '');
      if (idStr && finalSeen.has(`id_${idStr}`)) return;

      const dateStr = String(item.date || item.submittedAt || '').slice(0, 10);
      const d = item.correctCount || 0;
      const y = item.wrongCount || 0;
      const tot = item.totalQuestions || 0;

      const titleStr = String(item.fullTitle || item.testTitle || item.title || '').trim();
      const cleanTitle = titleStr.toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '');
      const isDeneme = Boolean(item.isPhysicalExam || item.typeKey === 'physicalExam' || /deneme|sınav/i.test(titleStr) || item.subject === 'Genel');
      const isGenericTest = /^(test|yeni nesil|ü\.?\s*değ)[-\s]?\d*$/i.test(titleStr) || titleStr === 'Test';

      const sig = `${cleanTitle}_${dateStr}_${d}_${y}`;
      if (sig && finalSeen.has(`sig_${sig}`)) return;

      const scoreSig = `score_${dateStr}_${d}_${y}_${tot}`;
      if (finalSeen.has(scoreSig)) {
        // A matching attempt (e.g. Deneme) on this date with the exact same D, Y, Total Questions was already recorded!
        return;
      }

      if (idStr) finalSeen.add(`id_${idStr}`);
      if (sig) finalSeen.add(`sig_${sig}`);
      if (isDeneme || tot >= 20 || isGenericTest || item.subject === 'Genel') {
        finalSeen.add(scoreSig);
      }
      finalResults.push(item);
    });

    return finalResults;
  }

/**
 * Universal finder for Review Page: Finds or builds normalized submission and test for any targetId.
 */
export function findUnifiedSubmissionOrTest(targetId, {
  studentId,
  submissions = [],
  homeworks = [],
  books = [],
  bookTests = []
}) {
  if (!targetId) return { submission: null, test: null };

  const targetStr = String(targetId);
  const tbtMatch = targetStr.match(/tbt_[a-zA-Z0-9_]+/);
  const extractedTbtId = tbtMatch ? tbtMatch[0] : null;

  // 1. Search in bookTests
  const matchedBookTest = (bookTests || []).find(bt =>
    String(bt.id) === targetStr ||
    (extractedTbtId && String(bt.id) === extractedTbtId) ||
    toUUID(bt.id) === targetStr
  );

  // 2. Find matching submission
  let foundRawSub = null;
  const isMatch = (s) => {
    if (!s) return false;
    if (studentId) {
      const sid = String(s.studentId ?? s.userId ?? s.student_id ?? '');
      if (sid !== String(studentId) && toUUID(sid) !== toUUID(studentId)) return false;
    }
    const tid = String(s.testId || s.realTestId || s.bookTestId || '');
    if (tid === targetStr || (extractedTbtId && tid === extractedTbtId)) return true;
    if (String(s.id) === targetStr || String(s.submissionId) === targetStr) return true;
    return false;
  };

  const allMatchingSubs = [];
  (submissions || []).forEach(s => {
    if (isMatch(s)) allMatchingSubs.push(s);
  });
  if (homeworks) {
    for (const hw of homeworks) {
      const subs = hw.submissions || hw.raw_data?.submissions || [];
      subs.forEach(s => {
        if (isMatch(s)) allMatchingSubs.push({ ...s, hwId: hw.id });
      });
    }
  }

  if (allMatchingSubs.length > 0) {
    allMatchingSubs.sort((a, b) => {
      const aDone = a.status !== 'in_progress' && a.status !== 'draft';
      const bDone = b.status !== 'in_progress' && b.status !== 'draft';
      if (aDone && !bDone) return -1;
      if (!aDone && bDone) return 1;

      const countAnswers = (sub) => {
        if (Array.isArray(sub?.answers)) {
          return sub.answers.filter(x => x && x.type !== 'metadata' && (
            (x.userAnswer !== null && x.userAnswer !== undefined && x.userAnswer !== '' && x.userAnswer !== 'empty') ||
            (x.userAnswerText && String(x.userAnswerText).trim() !== '')
          )).length;
        }
        return 0;
      };
      const aCount = countAnswers(a);
      const bCount = countAnswers(b);
      if (aCount !== bCount) return bCount - aCount;

      const timeB = new Date(b.submittedAt || b.evaluatedAt || b.updatedAt || b.date || b.createdAt || 0).getTime();
      const timeA = new Date(a.submittedAt || a.evaluatedAt || a.updatedAt || a.date || a.createdAt || 0).getTime();
      return timeB - timeA;
    });
    foundRawSub = allMatchingSubs[0];
  }

  // 3. Normalize
  const normalizedSubmission = foundRawSub
    ? normalizeUnifiedSubmission(foundRawSub, { books, bookTests, homeworks })
    : (matchedBookTest ? {
        id: targetStr,
        testId: matchedBookTest.id,
        testTitle: matchedBookTest.name || 'Test',
        studentId: studentId || '',
        answers: [],
        totalQuestions: matchedBookTest.question_count || 12,
        answerKey: normalizeAnswerKey(matchedBookTest.answer_key || matchedBookTest.answerKey)
      } : null);

  const normalizedTest = matchedBookTest || (foundRawSub ? {
    id: normalizedSubmission?.testId || targetStr,
    title: normalizedSubmission?.testTitle || 'İnceleme Testi',
    questionCount: normalizedSubmission?.totalQuestions || 12,
    answer_key: normalizedSubmission?.answerKey || {},
    bookId: normalizedSubmission?.bookId || foundRawSub.bookId || foundRawSub.book_id || null,
    bookTitle: normalizedSubmission?.bookTitle || foundRawSub.bookTitle || null,
    pdfUrl: normalizedSubmission?.pdfUrl || foundRawSub.pdfUrl || foundRawSub.pdf_url || foundRawSub.link || foundRawSub.url || '',
    sourceType: normalizedSubmission?.sourceType || foundRawSub.sourceType || (matchedBookTest ? 'trackedBook' : 'questionBank'),
    typeKey: normalizedSubmission?.typeKey || foundRawSub.typeKey || (matchedBookTest ? 'book' : 'quiz'),
    type: normalizedSubmission?.isOpenEnded ? 'acik_uclu' : (matchedBookTest ? 'optik_form' : (normalizedSubmission?.type || 'coktan_secmeli')),
    questionType: normalizedSubmission?.isOpenEnded ? 'acik_uclu' : (normalizedSubmission?.questionType || (matchedBookTest ? 'optik_form' : 'coktan_secmeli')),
    sourceFormat: normalizedSubmission?.sourceFormat || (matchedBookTest ? 'physical' : (normalizedSubmission?.isOpenEnded ? 'yazili' : 'digital')),
    isOpenEnded: normalizedSubmission?.isOpenEnded || false
  } : null);

  return {
    submission: normalizedSubmission,
    test: normalizedTest
  };
}

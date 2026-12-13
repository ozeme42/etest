import { toUUID } from '../services/supabaseService';
import { normalizeWeeklyProgram } from './programHelpers';
import { isExamBook } from './testResolver';

const STOPWORDS = new Set([
  've', 'ile', 'veya', 'icin', 'için', 'olan', 'bolum', 'bölüm', 'tema', 'temasi', 'teması',
  'unite', 'ünite', 'genel', 'icerik', 'içerik', 'icerikler', 'içerikler', 'calisma', 'çalışma',
  'calismalari', 'çalışmaları', 'maarif', 'model', 'konu', 'kavram', 'islemleri', 'işlemleri',
  'basit', 'temel', 'sinif', 'sınıf', 'arastirma', 'araştırma', 'sureci', 'süreci'
]);

export function normalizeTr(str = '') {
  return String(str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractKeywords(str = '') {
  const norm = normalizeTr(str);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

export function canonicalSubjectKey(raw = '') {
  const n = normalizeTr(raw);
  if (!n) return '';
  if (n.includes('turkce') || n.includes('paragraf')) return 'turkce';
  if (n.includes('matematik') || n.includes('geometri')) return 'matematik';
  if (n.includes('fen')) return 'fen-bilimleri';
  if (n.includes('sosyal') || n.includes('inkilap')) return 'sosyal-bilgiler';
  if (n.includes('ingilizce') || n.includes('english') || n.includes('yabanci dil')) return 'ingilizce';
  if (n.includes('din') || n.includes('ahlak')) return 'din-kulturu';
  return n;
}

export function scoreMatch(keywords, candidateText) {
  if (!keywords.length || !candidateText) return 0;
  const hay = normalizeTr(candidateText);
  if (!hay) return 0;
  let hits = 0;
  for (const kw of keywords) {
    if (hay.includes(kw)) hits += 1;
  }
  return hits;
}

export function cleanTestId(id) {
  return String(id || '').replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
}

export function makeSourceId(name) {
  const norm = normalizeTr(name);
  return `src_${norm || 'dijital_soru_bankasi'}`;
}

export function detectStudentGradeLevel(student, curGrades = []) {
  if (!student) return 5;
  const gMatch = (curGrades || []).find(
    (g) => String(g.id) === String(student.gradeId || student.classId || '')
  );
  const raw = `${student.grade || ''} ${student.className || ''} ${gMatch?.name || ''}`.trim();
  if (/(?:^|\D)6(?:\D|$)|6\s*\.?\s*s[ıi]n[ıi]f|alt[ıi]nc[ıi]/i.test(raw)) return 6;
  return 5;
}

export function isNonTargetGradeText(text = '', targetGrade = 5) {
  const str = String(text || '');
  if (!str) return false;
  const tgt = String(Number(targetGrade) || 5);
  const match = str.match(/(?:^|[^0-9])([1-9]|1[0-2])\.?\s*s[ıi]n[ıi]f/i);
  if (!match) return false;
  const targetRe = new RegExp(`(?:^|[^0-9])${tgt}\\.?\\s*s[ıi]n[ıi]f`, 'i');
  return !targetRe.test(str);
}

export function isTargetGradeEntity(gradeVal = '', textBlob = '', targetGrade = 5) {
  const tgt = String(Number(targetGrade) || 5);
  const gStr = String(gradeVal || '').trim();
  if (gStr) {
    const numMatch = gStr.match(/\d+/);
    if (numMatch && numMatch[0] !== tgt) return false;
    if (!numMatch && !gStr.toLowerCase().includes(tgt)) return false;
  }
  if (isNonTargetGradeText(textBlob, Number(tgt))) return false;
  return true;
}

export function isNonGrade5Text(text = '') {
  return isNonTargetGradeText(text, 5);
}

export function isGrade5Entity(gradeVal = '', textBlob = '') {
  return isTargetGradeEntity(gradeVal, textBlob, 5);
}

/**
 * Builds active target-grade (5 or 6) QuestionBank + TrackedBook test pool,
 * filtering out deleted & other-grade items.
 */
export function buildActivePracticePool({
  allQuestions = [],
  curMaps,
  books = [],
  bookTests = [],
  studentId = '',
  deletedBookIds = new Set(),
  targetGrade = 5
}) {
  const gradeNum = Number(targetGrade) || 5;
  const items = [];
  const byId = new Map();
  const bMap = new Map();
  const sourceIdSet = new Set();
  const seenPoolKeys = new Set();
  const delKeys = new Set();

  (deletedBookIds || []).forEach((k) => {
    if (!k) return;
    delKeys.add(String(k));
    delKeys.add(normalizeTr(String(k)));
  });

  const isBookDeleted = (book) => {
    if (!book || book.isDeleted || book.deleted || book.deleted_at) return true;
    const bId = String(book.id || '');
    const bUuid = toUUID(bId);
    const bTitleNorm = normalizeTr(book.title || '');
    return (
      (bId && delKeys.has(bId)) ||
      (bUuid && delKeys.has(String(bUuid))) ||
      (book.title && delKeys.has(String(book.title))) ||
      (bTitleNorm && delKeys.has(bTitleNorm))
    );
  };

  (books || []).forEach((b) => {
    if (!b || isExamBook(b) || isBookDeleted(b)) return;
    if (!isTargetGradeEntity(b.grade || b.gradeName, `${b.title || ''} ${b.description || ''}`, gradeNum)) return;

    bMap.set(String(b.id), b);
    const bu = toUUID(b.id);
    if (bu) bMap.set(bu, b);
    sourceIdSet.add(makeSourceId(b.title));
  });

  const gradesMap = curMaps?.grades || new Map();
  const subjectsMap = curMaps?.subjects || new Map();
  const unitsMap = curMaps?.units || new Map();
  const topicsMap = curMaps?.topics || new Map();

  (allQuestions || []).forEach((q) => {
    if (!q || !q.id || q.isDeleted || q.deleted || q.deleted_at) return;
    const poolKey = `question_bank_${q.id}`;
    if (seenPoolKeys.has(poolKey)) return;
    seenPoolKeys.add(poolKey);

    const isRem =
      q.isRemedialTest ||
      q.isRemedial ||
      q.isTeacherRemedial ||
      q.type === 'remedial' ||
      q.type === 'remedialTest' ||
      q.sourceType === 'pdfSlicerRemedial' ||
      /telafi/i.test(q.title || q.name || '');
    if (isRem) return;

    if (q.bookId) {
      const qbId = String(q.bookId);
      if (delKeys.has(qbId) || delKeys.has(String(toUUID(qbId)))) return;
    }

    const gObj = gradesMap.get(String(q.gradeId || ''));
    const gradeStr = String(gObj?.name || q.grade || '').trim();
    const sObj = subjectsMap.get(String(q.subjectId || ''));
    const uObj = unitsMap.get(String(q.unitId || ''));
    const tObj = topicsMap.get(String(q.topicId || ''));

    const subjName = sObj?.name || q.subject || '';
    const unitName = uObj?.name || q.unit || '';
    const topicName = tObj?.name || q.topic || '';
    const title = q.title || q.name || topicName || 'Soru Bankası Testi';

    const bookTitleRaw = String(q.bookTitle || q.bookName || q.sourceBook || q.sourceName || '').trim();
    if (bookTitleRaw && (delKeys.has(bookTitleRaw) || delKeys.has(normalizeTr(bookTitleRaw)))) return;
    if (!isTargetGradeEntity(gradeStr, `${title} ${bookTitleRaw} ${unitName} ${topicName}`, gradeNum)) return;

    const pubRaw = String(q.publisher || '').trim();
    const sourceName = bookTitleRaw || pubRaw || 'Dijital Soru Bankası';
    const sourceId = makeSourceId(sourceName);

    const item = {
      kind: 'question_bank',
      id: q.id,
      title,
      bookTitle: bookTitleRaw || '',
      publisher: pubRaw,
      sourceId,
      sourceName,
      subjectKey: canonicalSubjectKey(subjName || title),
      subjectName: subjName,
      unitName,
      topicName,
      questionCount: q.questionCount || q.questionsList?.length || q.totalQuestions || 10,
      searchBlob: `${sourceName} ${subjName} ${unitName} ${topicName} ${title}`,
      route: `/quiz/${q.id}?studentId=${studentId || ''}`
    };
    items.push(item);
    const raw = String(q.id);
    const clean = cleanTestId(raw);
    byId.set(raw, item);
    byId.set(clean, item);
    const u = toUUID(clean || raw);
    if (u) byId.set(u, item);
  });

  (bookTests || []).forEach((bt) => {
    if (!bt || !bt.id || bt.isDeleted || bt.deleted || bt.deleted_at) return;
    const poolKey = `book_test_${bt.id}`;
    if (seenPoolKeys.has(poolKey)) return;
    seenPoolKeys.add(poolKey);

    const bId = String(bt.bookId || bt.book_id || '');
    const book = bMap.get(bId) || bMap.get(toUUID(bId));
    if (!book) return;

    let subjName = bt.subject || bt.subjectName || '';
    let topicName = bt.unit || bt.unitName || bt.topicName || '';
    if ((!subjName || !topicName) && Array.isArray(book.subjects)) {
      for (const s of book.subjects) {
        if (!s || s.__meta) continue;
        if (bt.subjectId && String(s.id) === String(bt.subjectId)) subjName = s.name;
        for (const tp of s.topics || []) {
          if (bt.topicId && String(tp.id) === String(bt.topicId)) {
            subjName = subjName || s.name;
            topicName = tp.name;
          }
        }
      }
    }

    const testTitle = bt.name || bt.title || 'Kitap Testi';
    const sourceName = String(book.title || 'Soru Bankası Kitabı').trim();
    const sourceId = makeSourceId(sourceName);

    const item = {
      kind: 'book_test',
      id: bt.id,
      title: testTitle,
      bookTitle: sourceName,
      publisher: String(book.publisher || '').trim(),
      sourceId,
      sourceName,
      subjectKey: canonicalSubjectKey(subjName || book.title),
      subjectName: subjName || book.subject || '',
      unitName: topicName,
      topicName,
      questionCount: bt.questionCount || 20,
      searchBlob: `${sourceName} ${book.publisher || ''} ${subjName} ${topicName} ${testTitle}`,
      route: `/book-quiz/${bt.id}?studentId=${studentId || ''}`
    };
    items.push(item);
    const raw = String(bt.id);
    const clean = cleanTestId(raw);
    byId.set(raw, item);
    byId.set(clean, item);
    const u = toUUID(clean || raw);
    if (u) byId.set(u, item);
  });

  return {
    allPracticePool: items,
    practicePoolById: byId,
    booksById: bMap,
    activeBookSourceIds: sourceIdSet,
    deletedBookKeys: delKeys
  };
}

export function buildActive5PracticePool(args) {
  return buildActivePracticePool({ ...args, targetGrade: 5 });
}

function isCompositeContainerLabel(str = '') {
  const raw = String(str || '');
  if (!raw) return false;
  if (raw.includes('&') || raw.includes(',') || raw.includes(' / ')) return true;
  if (/\b(?:fasik[üu]l|[üu]nite|tema)\b/i.test(raw) && raw.includes(':')) return true;
  return false;
}

function stripUnitPrefix(unitName = '') {
  return String(unitName || '').replace(/^(?:bölüm\s*\d+|\d+\.\s*(?:ünite|dönem|tema))\s*[:\-–—]\s*/i, '');
}

/**
 * Strictly checks whether a test/submission label represents a specific subtopic (Alt Başlık)
 * rather than a broader Bölüm/Ünite title or sibling subtopic.
 */
export function isExactSubtopicMatch(topicName = '', unitName = '', candidateText = '') {
  const topicNorm = normalizeTr(topicName);
  const candNorm = normalizeTr(candidateText);
  if (!topicNorm || !candNorm) return false;

  const rawUnitStripped = stripUnitPrefix(unitName);
  const unitClean = normalizeTr(rawUnitStripped);

  // Literal full match or full-phrase containment (never backward topicNorm.includes(candNorm))
  if (candNorm === topicNorm) return true;
  if (candNorm.includes(topicNorm) && (!unitClean || topicNorm !== unitClean || candNorm.includes('genel'))) {
    return true;
  }

  // If candidate is simply the bare Bölüm/Ünite name while topic is a narrower subtopic, keep in unitTests
  if (unitClean && candNorm === unitClean && topicNorm !== unitClean) {
    return false;
  }

  const unitKw = isCompositeContainerLabel(rawUnitStripped) ? [] : extractKeywords(unitClean);
  const topicKw = extractKeywords(topicName);
  if (topicKw.length === 0) return false;

  // Words that distinguish THIS specific alt başlık from its parent Bölüm/Ünite name
  const specificKw = topicKw.filter(
    (w) => !unitKw.some((uk) => uk === w || (w.length >= 4 && uk.length >= 4 && (w.startsWith(uk) || uk.startsWith(w))))
  );

  // Topics without distinguishing keywords beyond unit name (e.g. "... Genel İçerikler") require full phrase match above
  if (specificKw.length === 0) {
    return false;
  }

  const requiredSpecificHits = specificKw.length === 1 ? 1 : Math.ceil(specificKw.length * 0.7);
  if (scoreMatch(specificKw, candNorm) < requiredSpecificHits) {
    return false;
  }

  return scoreMatch(topicKw, candNorm) >= Math.min(2, topicKw.length);
}

export function resolveTestsInPool(pool = [], subjectId, unitName = '', topicName = '') {
  const sameSubject = pool.filter((item) => item.subjectKey === subjectId);
  if (sameSubject.length === 0) {
    return { exactTests: [], unitTests: [], subjectTests: [] };
  }

  const unitClean = stripUnitPrefix(unitName);
  const unitKw = extractKeywords(unitClean);

  const exactTests = [];
  const unitTests = [];
  const seen = new Set();

  sameSubject.forEach((item) => {
    if (topicName) {
      const topicIsComposite = isCompositeContainerLabel(item.topicName);
      const titleMatch = item.title && isExactSubtopicMatch(topicName, unitName, item.title);
      const containerMatch =
        !topicIsComposite && item.topicName && isExactSubtopicMatch(topicName, unitName, item.topicName);
      if (titleMatch || containerMatch) {
        seen.add(String(item.id));
        exactTests.push(item);
        return;
      }
    }

    if (unitKw.length > 0 && scoreMatch(unitKw, item.searchBlob) >= Math.min(2, unitKw.length)) {
      seen.add(String(item.id));
      unitTests.push(item);
    } else if (unitKw.length === 1 && scoreMatch(unitKw, item.searchBlob) >= 1) {
      seen.add(String(item.id));
      unitTests.push(item);
    }
  });

  const subjectTests = sameSubject.filter((it) => !seen.has(String(it.id))).slice(0, 12);
  return { exactTests, unitTests, subjectTests };
}

export function isSubmissionInPracticePool(sub, practicePoolById) {
  if (!sub || !practicePoolById) return false;
  const candidateIds = [
    sub.bookTestId,
    sub.realTestId,
    sub.testId,
    ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
  ];
  for (const id of candidateIds) {
    if (!id) continue;
    const raw = String(id);
    const clean = cleanTestId(raw);
    if (practicePoolById.has(raw) || practicePoolById.has(clean) || practicePoolById.has(toUUID(clean || raw))) {
      return true;
    }
  }
  return false;
}

export function getSubTimestamp(sub) {
  const raw = sub?.submittedAt || sub?.completedAt || sub?.updatedAt || sub?.createdAt || sub?.date;
  const ms = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(ms) ? ms : 0;
}

export function extractSubStats(sub) {
  if (!sub) return null;
  let correct = sub.correctCount ?? sub.correct;
  let wrong = sub.wrongCount ?? sub.wrong;
  let blank = sub.blankCount ?? sub.emptyCount ?? sub.blank ?? sub.empty;

  if ((correct === undefined || wrong === undefined) && Array.isArray(sub.answers) && sub.answers.length > 0) {
    let c = 0;
    let w = 0;
    let b = 0;
    sub.answers.forEach((a) => {
      if (!a) return;
      if (a.isCorrect === true || a.status === 'correct') c += 1;
      else if (a.isWrong === true || a.status === 'wrong') w += 1;
      else b += 1;
    });
    if (correct === undefined) correct = c;
    if (wrong === undefined) wrong = w;
    if (blank === undefined) blank = b;
  }

  const cNum = Number(correct || 0);
  const wNum = Number(wrong || 0);
  const bNum = Number(blank || 0);
  const sumParts = cNum + wNum + bNum;
  const totalQ = Number(sub.totalQuestions || sub.questionCount || 0) || sumParts;

  let pct = null;
  if (Number.isFinite(Number(sub.scorePercentage)) && sub.scorePercentage !== null && sub.scorePercentage !== '') {
    pct = Math.round(Number(sub.scorePercentage));
  } else if (totalQ > 0) {
    pct = Math.round((cNum / totalQ) * 100);
  } else if (Number.isFinite(Number(sub.score)) && sub.score >= 0 && sub.score <= 100) {
    pct = Math.round(Number(sub.score));
  }

  return {
    correct: cNum,
    wrong: wNum,
    blank: bNum,
    totalQuestions: totalQ,
    pct
  };
}

export function summarizeSubmissionsList(subs = [], resolveSource = null) {
  if (!subs.length) {
    return {
      solvedCount: 0,
      totalQuestions: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      successPct: null,
      submissions: [],
      bySource: []
    };
  }
  const uniqueSubs = [];
  const seenSubIds = new Set();
  subs.forEach((sub, idx) => {
    const uid = String(sub?.id || sub?.supabaseId || `${sub?.testId || sub?.bookTestId || 'sub'}_${idx}`);
    if (seenSubIds.has(uid)) return;
    seenSubIds.add(uid);
    uniqueSubs.push(sub);
  });

  let totalQuestions = 0;
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  let pctSum = 0;
  let pctCount = 0;
  const sourceMap = new Map();

  uniqueSubs.forEach((sub) => {
    const st = extractSubStats(sub);
    if (!st) return;
    totalQuestions += st.totalQuestions;
    correct += st.correct;
    wrong += st.wrong;
    blank += st.blank;
    if (st.pct !== null) {
      pctSum += st.pct;
      pctCount += 1;
    }

    if (resolveSource) {
      const src = resolveSource(sub);
      if (src) {
        const prev = sourceMap.get(src.sourceId) || {
          sourceId: src.sourceId,
          sourceName: src.sourceName,
          publisher: src.publisher || '',
          solvedCount: 0,
          totalQuestions: 0,
          correct: 0,
          wrong: 0,
          blank: 0
        };
        prev.solvedCount += 1;
        prev.totalQuestions += st.totalQuestions;
        prev.correct += st.correct;
        prev.wrong += st.wrong;
        prev.blank += st.blank;
        sourceMap.set(src.sourceId, prev);
      }
    }
  });

  const successPct =
    totalQuestions > 0
      ? Math.round((correct / totalQuestions) * 100)
      : pctCount > 0
      ? Math.round(pctSum / pctCount)
      : null;

  const bySource = Array.from(sourceMap.values())
    .map((entry) => ({
      ...entry,
      successPct: entry.totalQuestions > 0 ? Math.round((entry.correct / entry.totalQuestions) * 100) : null
    }))
    .sort((a, b) => b.totalQuestions - a.totalQuestions || b.solvedCount - a.solvedCount);

  return {
    solvedCount: uniqueSubs.length,
    totalQuestions,
    correct,
    wrong,
    blank,
    successPct,
    submissions: uniqueSubs,
    bySource
  };
}

export function getSuccessMeta(pct) {
  if (pct === null || pct === undefined) {
    return {
      label: 'Çözülmedi',
      badgeClass: 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]',
      barClass: 'bg-slate-400/40'
    };
  }
  if (pct >= 85) {
    return {
      label: 'Mükemmel',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
      barClass: 'bg-emerald-500'
    };
  }
  if (pct >= 70) {
    return {
      label: 'İyi',
      badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
      barClass: 'bg-sky-500'
    };
  }
  if (pct >= 50) {
    return {
      label: 'Geliştirilmeli',
      badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
      barClass: 'bg-amber-500'
    };
  }
  return {
    label: 'Tekrar Gerekli',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    barClass: 'bg-rose-500'
  };
}

export function resolveSubmissionSourceFromPool(sub, practicePoolById, booksById) {
  if (!sub) return null;
  const candidateIds = [
    sub.bookTestId,
    sub.realTestId,
    sub.testId,
    ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
  ];
  for (const id of candidateIds) {
    if (!id) continue;
    const raw = String(id);
    const clean = cleanTestId(raw);
    const hit = practicePoolById.get(raw) || practicePoolById.get(clean) || practicePoolById.get(toUUID(clean || raw));
    if (hit) {
      return {
        sourceId: hit.sourceId,
        sourceName: hit.sourceName,
        publisher: hit.publisher || ''
      };
    }
  }

  if (sub.bookId) {
    const b = booksById.get(String(sub.bookId)) || booksById.get(toUUID(String(sub.bookId)));
    if (b) {
      return {
        sourceId: makeSourceId(b.title),
        sourceName: String(b.title || '').trim(),
        publisher: b.publisher || ''
      };
    }
  }

  const explicitTitle = String(sub.bookTitle || '').trim();
  if (explicitTitle && explicitTitle !== 'Kitap') {
    return {
      sourceId: makeSourceId(explicitTitle),
      sourceName: explicitTitle,
      publisher: sub.publisher || ''
    };
  }

  const full = String(sub.fullTitle || sub.testTitle || '').trim();
  if (full.includes(' — ')) {
    const prefix = full.split(' — ')[0].trim();
    if (prefix && prefix !== 'Kitap') {
      return {
        sourceId: makeSourceId(prefix),
        sourceName: prefix,
        publisher: ''
      };
    }
  }

  return {
    sourceId: makeSourceId('Dijital Soru Bankası'),
    sourceName: 'Dijital Soru Bankası',
    publisher: ''
  };
}

export function filterActiveStudentSubmissions({
  submissions = [],
  studentId,
  practicePoolById,
  booksById,
  activeBookSourceIds,
  deletedBookKeys,
  targetGrade = 5
}) {
  const gradeNum = Number(targetGrade) || 5;
  const sIdStr = String(studentId || '');
  const sUuidStr = toUUID(sIdStr);

  const findPoolHit = (sub) => {
    const candidateIds = [
      sub.bookTestId,
      sub.realTestId,
      sub.testId,
      ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
    ];
    for (const id of candidateIds) {
      if (!id) continue;
      const raw = String(id);
      const clean = cleanTestId(raw);
      const hit = practicePoolById.get(raw) || practicePoolById.get(clean) || practicePoolById.get(toUUID(clean || raw));
      if (hit) return hit;
    }
    return null;
  };

  return (submissions || [])
    .filter((sub) => {
      if (!sub || sub.status === 'in_progress' || sub.status === 'draft') return false;
      if (sub.isManual && (sub.approvalStatus === 'pending' || sub.approvalStatus === 'rejected')) return false;
      const subSid = String(sub.studentId || sub.userId || sub.student_id || '');
      if (sIdStr && subSid !== sIdStr && (!sUuidStr || (subSid !== sUuidStr && toUUID(subSid) !== sUuidStr))) {
        return false;
      }

      const metaBlob = `${sub.bookTitle || ''} ${sub.testTitle || ''} ${sub.fullTitle || ''} ${sub.title || ''}`;
      if (!isTargetGradeEntity(sub.grade || sub.gradeName, metaBlob, gradeNum)) return false;

      if (sub.bookId) {
        const bid = String(sub.bookId);
        const buid = String(toUUID(bid) || '');
        if (deletedBookKeys.has(bid) || (buid && deletedBookKeys.has(buid))) return false;
      }
      const rawTitle = String(sub.bookTitle || '').trim();
      if (rawTitle && (deletedBookKeys.has(rawTitle) || deletedBookKeys.has(normalizeTr(rawTitle)))) {
        return false;
      }
      const fullPrefix = String(sub.fullTitle || sub.testTitle || '').split(' — ')[0].trim();
      if (fullPrefix && (deletedBookKeys.has(fullPrefix) || deletedBookKeys.has(normalizeTr(fullPrefix)))) {
        return false;
      }

      const poolHit = findPoolHit(sub);
      if (poolHit) return true;

      const isBookBacked =
        sub.type === 'book' ||
        sub.typeKey === 'book' ||
        sub.sourceType === 'trackedBook' ||
        Boolean(sub.bookId) ||
        Boolean(sub.bookTestId) ||
        Boolean(Array.isArray(sub.bookTestIds) && sub.bookTestIds.length > 0) ||
        (rawTitle && rawTitle !== 'Kitap');

      if (isBookBacked) {
        if (sub.bookId) {
          const b = booksById.get(String(sub.bookId)) || booksById.get(toUUID(String(sub.bookId)));
          if (b) return true;
        }
        if (rawTitle && activeBookSourceIds.has(makeSourceId(rawTitle))) return true;
        if (fullPrefix && activeBookSourceIds.has(makeSourceId(fullPrefix))) return true;
        return false;
      }

      return true;
    })
    .sort((a, b) => getSubTimestamp(b) - getSubTimestamp(a));
}

export function filterActive5StudentSubmissions(args) {
  return filterActiveStudentSubmissions({ ...args, targetGrade: 5 });
}

export function buildSolvedSubmissionMap(studentSubmissions = []) {
  const map = new Map();
  studentSubmissions.forEach((sub) => {
    const idList = [
      sub.testId,
      sub.realTestId,
      sub.bookTestId,
      sub.id,
      ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
    ];
    idList.forEach((id) => {
      if (!id) return;
      const raw = String(id);
      const clean = cleanTestId(raw);
      if (!map.has(raw)) map.set(raw, sub);
      if (!map.has(clean)) map.set(clean, sub);
      const u = toUUID(clean || raw);
      if (u && !map.has(u)) map.set(u, sub);
    });
  });
  return map;
}

/**
 * Computes whether all matched subtopic tests in the active pool were solved,
 * plus remaining test counts grouped by source book.
 */
export function computeTopicCompletionInfo(matches, topicMetrics, _unitMetrics, getSolvedForTest) {
  const exactTests = matches?.exactTests || [];
  const unitTests = matches?.unitTests || [];
  const totalPoolTests = exactTests.length;
  const unitPoolTests = unitTests.length;

  let solvedPoolTests = 0;
  let solvedUnitPoolTests = 0;
  let totalPoolQuestions = 0;
  const bySourceMap = new Map();
  const remainingSourceMap = new Map();

  exactTests.forEach((t) => {
    totalPoolQuestions += Number(t.questionCount) || 0;
    const isSolved = Boolean(getSolvedForTest?.(t.id));
    if (isSolved) solvedPoolTests += 1;

    const srcKey = t.sourceId || makeSourceId(t.sourceName || 'Kaynak');
    const srcName = t.sourceName || 'Soru Bankası';
    const prev = bySourceMap.get(srcKey) || { sourceId: srcKey, sourceName: srcName, total: 0, solved: 0, remaining: 0 };
    prev.total += 1;
    if (isSolved) prev.solved += 1;
    else prev.remaining += 1;
    bySourceMap.set(srcKey, prev);

    if (!isSolved) {
      const remPrev = remainingSourceMap.get(srcKey) || { sourceId: srcKey, sourceName: srcName, count: 0 };
      remPrev.count += 1;
      remainingSourceMap.set(srcKey, remPrev);
    }
  });

  unitTests.forEach((t) => {
    if (getSolvedForTest?.(t.id)) solvedUnitPoolTests += 1;
  });

  const remainingPoolTests = Math.max(0, totalPoolTests - solvedPoolTests);
  const directSolvedCount = topicMetrics?.solvedCount || 0;
  const sourceBreakdown = Array.from(bySourceMap.values());
  const remainingSources = Array.from(remainingSourceMap.values());

  let state = 'no_tests';
  let label = '— Konu Testi Yok';
  let shortLabel = '— Test Yok';
  let excelLabel = 'Konuya Özel Test Yok';

  if (totalPoolTests > 0) {
    if (remainingPoolTests === 0) {
      state = 'all_solved';
      label = '✓ Tümü Çözüldü';
      shortLabel = `✓ Tümü (${solvedPoolTests}/${totalPoolTests})`;
      excelLabel = `Evet - Tümü Çözüldü (${solvedPoolTests}/${totalPoolTests} Test)`;
    } else if (solvedPoolTests > 0) {
      state = 'partial';
      label = '◐ Kısmen Çözüldü';
      shortLabel = `◐ ${solvedPoolTests}/${totalPoolTests} (${remainingPoolTests} Kalan)`;
      excelLabel = `Hayır - Kısmen (${solvedPoolTests}/${totalPoolTests} Test · ${remainingPoolTests} Kalan)`;
    } else if (directSolvedCount > 0) {
      state = 'direct_extra';
      label = `✓ ${directSolvedCount} Test Çözüldü`;
      shortLabel = `✓ ${directSolvedCount}T · ${totalPoolTests} Havuz Kalan`;
      excelLabel = `Kısmen - ${directSolvedCount} Doğrudan Test (${totalPoolTests} Havuz Testi Kalan)`;
    } else {
      state = 'none';
      label = '○ Çözülmedi';
      shortLabel = `○ 0/${totalPoolTests} Test`;
      excelLabel = `Hayır (0/${totalPoolTests} Test)`;
    }
  } else if (directSolvedCount > 0) {
    state = 'direct_extra';
    label = `✓ Çözüldü (${directSolvedCount} Test)`;
    shortLabel = `✓ ${directSolvedCount} Test`;
    excelLabel = `Evet (${directSolvedCount} Kayıtlı Test)`;
  }

  return {
    state,
    label,
    shortLabel,
    excelLabel,
    totalPoolTests,
    solvedPoolTests,
    remainingPoolTests,
    totalPoolQuestions,
    unitPoolTests,
    solvedUnitPoolTests,
    isAllSolved: state === 'all_solved',
    isPartialSolved: state === 'partial',
    sourceBreakdown,
    remainingSources
  };
}

const TR_DAY_KEYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];

export function dayKeyFromYMD(ymd) {
  if (!ymd) return 'Pzt';
  const [y, m, d] = String(ymd).split('-').map(Number);
  if (!y || !m || !d) return 'Pzt';
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  return TR_DAY_KEYS_SHORT[dt.getDay()] || 'Pzt';
}

export function enumerateDatesYMD(startYMD, endYMD) {
  if (!startYMD) return [];
  const end = !endYMD || endYMD < startYMD ? startYMD : endYMD;
  const [sy, sm, sd] = String(startYMD).split('-').map(Number);
  const [ey, em, ed] = String(end).split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return [startYMD];

  const startDt = new Date(sy, sm - 1, sd, 12, 0, 0);
  const endDt = new Date(ey, em - 1, ed, 12, 0, 0);
  const out = [];
  for (let cur = new Date(startDt); cur <= endDt && out.length < 60; cur.setDate(cur.getDate() + 1)) {
    const yy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, '0');
    const dd = String(cur.getDate()).padStart(2, '0');
    out.push(`${yy}-${mm}-${dd}`);
  }
  return out.length > 0 ? out : [startYMD];
}

/**
 * Distributes study topics, practice tests, and manual source goals across a
 * start..end date range into `weeklyProgram`.
 */
export function buildAndScheduleStudyPlanTasks({
  target,
  startYMD,
  endYMD,
  selectedTopics = [],
  includeStudyTask = true,
  preferredStudySource = null,
  remedialMode = false,
  selectedTests = [],
  manualSources = [],
  manualGoalQuestions = 20,
  existingWeeklyProgram,
  idPrefix = 'dl',
  sourceTag = 'Konu & Kaynak Takibi'
}) {
  const dayDates = enumerateDatesYMD(startYMD, endYMD || startYMD);
  const effectiveEnd = dayDates[dayDates.length - 1] || startYMD;
  const isRange = dayDates.length > 1;
  const rangeLabel = isRange ? ` (${startYMD} → ${effectiveEnd})` : '';
  const stamp = Date.now();
  const tasksByDayKey = new Map();

  const pushTask = (assignedYMD, task) => {
    const dayKey = dayKeyFromYMD(assignedYMD);
    const stamped = {
      ...task,
      repeatType: 'none',
      isRecurring: false,
      singleDate: assignedYMD,
      scheduledDate: assignedYMD,
      date: assignedYMD,
      targetDate: assignedYMD,
      specificDate: assignedYMD,
      planStartDate: startYMD,
      planEndDate: effectiveEnd,
      ...(remedialMode ? { isRemedial: true } : {}),
      done: false
    };
    if (!tasksByDayKey.has(dayKey)) tasksByDayKey.set(dayKey, []);
    tasksByDayKey.get(dayKey).push(stamped);
  };

  if (includeStudyTask) {
    const topicsToSchedule =
      selectedTopics.length > 0
        ? selectedTopics
        : [target.topicName || target.unit.name];
    const studySourceLabel =
      preferredStudySource?.title ||
      (preferredStudySource?.type && preferredStudySource.type !== 'derslig' ? preferredStudySource.type : 'Web Platformu');
    const studySourceUrl = preferredStudySource?.url || target.unit.url;
    const studyPrefix = remedialMode ? 'Telafi Ek Konu' : (preferredStudySource?.labelShort || 'Konu Çalış');

    topicsToSchedule.forEach((topicTitle, idx) => {
      const dayIdx = Math.min(dayDates.length - 1, Math.floor((idx * dayDates.length) / topicsToSchedule.length));
      pushTask(dayDates[dayIdx], {
        id: `${idPrefix}_konu_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        taskType: 'konu',
        subject: target.subject.name,
        topic: topicTitle,
        title: `${studyPrefix}: ${topicTitle}`,
        unitTopic: target.unit.name,
        note: `${studySourceLabel ? `${studySourceLabel} · ` : ''}${sourceTag} (${target.unit.name})${rangeLabel}`,
        externalUrl: studySourceUrl,
        dersligUrl: studySourceUrl,
        ...(preferredStudySource ? { studySourceType: preferredStudySource.type, studySourceTitle: preferredStudySource.title } : {})
      });
    });
  }

  selectedTests.forEach((t, idx) => {
    const dayIdx = Math.min(dayDates.length - 1, Math.floor((idx * dayDates.length) / selectedTests.length));
    const isBook = t.kind === 'book_test';
    pushTask(dayDates[dayIdx], {
      id: `${idPrefix}_test_${stamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      taskType: isBook ? 'kitap' : 'soru',
      isBookTask: isBook,
      testId: t.id,
      realTestId: t.id,
      ...(isBook ? { bookTestId: t.id } : {}),
      bookTitle: t.sourceName,
      subject: target.subject.name,
      topic: t.topicName || target.topicName || target.unit.name,
      title: t.title,
      unitTopic: target.unit.name,
      questionCount: t.questionCount || 15,
      note: `${t.sourceName} üzerinden çöz${rangeLabel}`
    });
  });

  manualSources.forEach((src, idx) => {
    const dayIdx = Math.min(dayDates.length - 1, Math.floor((idx * dayDates.length) / manualSources.length));
    const labelTopic = target.topicName || target.unit.name;
    pushTask(dayDates[dayIdx], {
      id: `${idPrefix}_src_${stamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      taskType: 'soru',
      bookTitle: src.sourceName,
      subject: target.subject.name,
      topic: labelTopic,
      title: `${src.sourceName} — ${labelTopic}`,
      unitTopic: target.unit.name,
      questionCount: Number(manualGoalQuestions) || 20,
      note: `${src.sourceName} kaynağından ${Number(manualGoalQuestions) || 20} soru çöz${rangeLabel}`
    });
  });

  const rawWeekly = normalizeWeeklyProgram(existingWeeklyProgram);
  const updatedWeekly = rawWeekly.map((dayRow) => {
    const additions = tasksByDayKey.get(dayRow.day);
    return additions?.length ? { ...dayRow, items: [...(dayRow.items || []), ...additions] } : dayRow;
  });

  let createdCount = 0;
  tasksByDayKey.forEach((arr) => {
    createdCount += arr.length;
  });

  return { updatedWeekly, createdCount, dayDates, startYMD, endYMD: effectiveEnd };
}

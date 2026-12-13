import { toUUID } from '../services/supabaseService';
import { isExamBook } from './testResolver';

const STOPWORDS = new Set([
  've', 'ile', 'veya', 'icin', 'için', 'olan', 'bolum', 'bölüm', 'tema', 'temasi', 'teması',
  'unite', 'ünite', 'genel', 'icerik', 'içerik', 'icerikler', 'içerikler', 'calisma', 'çalışma',
  'calismalari', 'çalışmaları', 'maarif', 'model', 'konu', 'kavram', 'islemleri', 'işlemleri',
  'basit', 'temel', 'sinif', 'sınıf', 'arastirma', 'araştırma', 'sureci', 'süreci'
]);

export function normalizeTr(str = '') {
  return String(str || '')
    .toLowerCase()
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

export function isNonGrade5Text(text = '') {
  const str = String(text || '');
  if (!str) return false;
  const otherGradeMatch = str.match(/(?:^|[^0-9])([1-4]|[6-9]|1[0-2])\.?\s*s[ıi]n[ıi]f/i);
  if (!otherGradeMatch) return false;
  const hasGrade5 = /(?:^|[^0-9])5\.?\s*s[ıi]n[ıi]f/i.test(str);
  return !hasGrade5;
}

export function isGrade5Entity(gradeVal = '', textBlob = '') {
  const gStr = String(gradeVal || '').trim();
  if (gStr) {
    const numMatch = gStr.match(/\d+/);
    if (numMatch && numMatch[0] !== '5') return false;
    if (!numMatch && !gStr.toLowerCase().includes('5')) return false;
  }
  if (isNonGrade5Text(textBlob)) return false;
  return true;
}

/**
 * Builds active 5. sınıf QuestionBank + TrackedBook test pool, filtering out deleted & non-5th-grade items.
 */
export function buildActive5PracticePool({
  allQuestions = [],
  curMaps,
  books = [],
  bookTests = [],
  studentId = '',
  deletedBookIds = new Set()
}) {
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
    if (!isGrade5Entity(b.grade || b.gradeName, `${b.title || ''} ${b.description || ''}`)) return;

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
    if (!isGrade5Entity(gradeStr, `${title} ${bookTitleRaw} ${unitName} ${topicName}`)) return;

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

export function resolveTestsInPool(pool = [], subjectId, unitName = '', topicName = '') {
  const sameSubject = pool.filter((item) => item.subjectKey === subjectId);
  if (sameSubject.length === 0) {
    return { exactTests: [], unitTests: [], subjectTests: [] };
  }

  const topicKw = extractKeywords(topicName);
  const unitKw = extractKeywords(unitName.replace(/^bölüm\s*\d+\s*:\s*/i, ''));
  const topicNorm = normalizeTr(topicName);

  const exactTests = [];
  const unitTests = [];
  const seen = new Set();

  sameSubject.forEach((item) => {
    const itemTopicNorm = normalizeTr(item.topicName || item.title);
    const isExactTopic =
      topicName &&
      ((topicNorm && itemTopicNorm && (itemTopicNorm.includes(topicNorm) || topicNorm.includes(itemTopicNorm))) ||
        (topicKw.length > 0 && scoreMatch(topicKw, item.topicName || item.title) >= Math.min(2, topicKw.length)));

    if (isExactTopic) {
      seen.add(String(item.id));
      exactTests.push(item);
      return;
    }

    if (unitKw.length > 0 && scoreMatch(unitKw, item.searchBlob) >= 1) {
      seen.add(String(item.id));
      unitTests.push(item);
    }
  });

  const subjectTests = sameSubject.filter((it) => !seen.has(String(it.id))).slice(0, 12);
  return { exactTests, unitTests, subjectTests };
}

import { toUUID } from '../services/supabaseService.js';
import { getTurkeyYMD, extractItemDate } from './dateHelpers.js';
import { checkIsAnswerCorrect, resolveQuestionCorrectAnswer, formatAnswerLetter, normalizeAnswerIndex } from './answerEvaluation.js';
import { normalizeUnifiedTest, normalizeUnifiedSubmission } from '../services/unifiedQuizAdapter.js';
import { getAllUnifiedStudentSubmissions } from '../services/unifiedResultAdapter.js';
import { extractImageUrls } from '../components/quiz/common/ImageLightbox';

/**
 * MEB & ÖSYM Resmi Sınav Ders Sıralaması:
 * 1. Türkçe
 * 2. Matematik
 * 3. Fen Bilimleri
 * 4. Sosyal Bilgiler / İnkılap Tarihi
 * 5. İngilizce / Yabancı Dil
 * 6. Din Kültürü
 */
export const MEB_OSYM_SUBJECT_ORDER = [
  // 1. Türkçe Grubu
  'türkçe', 'turkce', 'edebiyat', 'türk dili ve edebiyatı', 'turk dili ve edebiyati', 'paragraf', 'tyt türkçe', 'tyt turkce',
  // 2. Matematik Grubu
  'matematik', 'geometri', 'temel matematik', 'ileri matematik', 'tyt matematik', 'ayt matematik',
  // 3. Fen Grubu
  'fen bilimleri', 'fen ve teknoloji', 'fen', 'fizik', 'kimya', 'biyoloji', 'tyt fen', 'ayt fen',
  // 4. Sosyal Grubu
  'sosyal bilgiler', 'sosyal', 't.c. inkılap tarihi ve atatürkçülük', 't.c. inkılap tarihi', 'inkılap tarihi', 'inkilap tarihi', 'inkılap', 'tarih', 'coğrafya', 'cografya', 'felsefe', 'felsefe grubu', 'mantık', 'psikoloji', 'sosyoloji', 'tyt sosyal', 'ayt sosyal', 'ayt sözel', 'ayt eşit ağırlık',
  // 5. Yabancı Dil
  'ingilizce', 'ingilizce / yabancı dil', 'yabancı dil', 'almanca', 'fransızca', 'ydt',
  // 6. Din
  'din kültürü ve ahlak bilgisi', 'din kültürü', 'din kulturu', 'din',
  // 7. Diğer
  'bilişim teknolojileri', 'bilişim', 'kodlama', 'robotik', 'görsel sanatlar', 'resim', 'müzik', 'beden eğitimi', 'trafik güvenliği', 'insan hakları', 'rehberlik', 'genel'
];

export function getMebSubjectRank(name) {
  if (!name) return 9999;
  const lower = String(name).trim().toLocaleLowerCase('tr');
  
  const exactIdx = MEB_OSYM_SUBJECT_ORDER.indexOf(lower);
  if (exactIdx !== -1) return exactIdx;

  const subIdx = MEB_OSYM_SUBJECT_ORDER.findIndex(item => lower.includes(item) || item.includes(lower));
  if (subIdx !== -1) return subIdx;

  return 1000;
}

export function sortSubjectsByMebOrder(a, b) {
  const nameA = a?.name || a?.subject || a?.title || (typeof a === 'string' ? a : '');
  const nameB = b?.name || b?.subject || b?.title || (typeof b === 'string' ? b : '');
  
  const rankA = getMebSubjectRank(nameA);
  const rankB = getMebSubjectRank(nameB);
  
  if (rankA !== rankB) {
    return rankA - rankB;
  }
  return String(nameA).localeCompare(String(nameB), 'tr', { numeric: true });
}

export function sortUnitsNaturally(a, b) {
  const nameA = a?.name || a?.title || (typeof a === 'string' ? a : '');
  const nameB = b?.name || b?.title || (typeof b === 'string' ? b : '');
  return String(nameA).localeCompare(String(nameB), 'tr', { numeric: true });
}

/**
 * Checks whether a tracked book or homework is a Mock Exam (Deneme)
 */
export function isExamBook(b) {
  if (!b) return false;
  const raw = b.raw_data || {};

  // NEVER treat HTML tests, Question Bank tests, or digital slicer tests as exam books!
  if (
    b.formatType === 'html' || raw.formatType === 'html' ||
    b.contentType === 'html' || raw.contentType === 'html' ||
    b.type === 'html' || raw.type === 'html' ||
    b.htmlPayload || raw.htmlPayload ||
    b.sourceType === 'questionBank' || raw.sourceType === 'questionBank' ||
    b.isRemedialTest || raw.isRemedialTest ||
    b.sourceType === 'pdfSlicer' || raw.sourceType === 'pdfSlicer'
  ) {
    return false;
  }

  // If this object has a parent bookId of a standard book, it is a sub-test, NOT a standalone exam!
  if (b.bookId && !b.bookType && !b.book_type && !b.isPhysical && b.type !== 'physicalExam' && b.contentType !== 'physicalExam') {
    return false;
  }

  // If bookType is explicitly standard or mixed, it is NOT an exam!
  if (b.bookType === 'standard' || b.bookType === 'mixed' || b.book_type === 'standard' || b.book_type === 'mixed') {
    return false;
  }

  const pub = String(b.publisher || raw.publisher || '').toUpperCase().trim();
  const title = String(b.title || raw.title || b.name || '').toLowerCase().trim();

  // 1. Explicit exam indicators
  if (
    b.bookType === 'exam' ||
    b.book_type === 'exam' ||
    raw.bookType === 'exam' ||
    raw.book_type === 'exam' ||
    b.type === 'exam' ||
    b.type === 'physicalExam' ||
    raw.type === 'exam' ||
    raw.type === 'physicalExam' ||
    b.contentType === 'physicalExam' ||
    raw.contentType === 'physicalExam' ||
    b.isExamBook ||
    raw.isExamBook ||
    b.isExam ||
    raw.isExam ||
    b.isPhysicalExam === true
  ) {
    return true;
  }

  // 2. Exam Formats used by ExamManager & Physical Exam creator
  const EXAM_PRESETS = ['LGS', 'TYT', 'AYT', 'CUSTOM', 'ÖZEL', 'DENEME', 'YKS', 'MSÜ', 'KPSS', 'DGS'];
  if (EXAM_PRESETS.includes(pub)) {
    if (
      b.penaltyRatio !== undefined ||
      raw.penaltyRatio !== undefined ||
      b.examType ||
      raw.examType ||
      (Array.isArray(b.subjects) && b.subjects.length >= 2) ||
      (Array.isArray(raw.subjects) && raw.subjects.length >= 2)
    ) {
      return true;
    }
  }

  // 3. Standalone exam title keywords ONLY if not a sub-test
  if (!b.bookId && !b.testId) {
    const isExamTitle =
      title.includes('hazır bulunuşluk') ||
      title.includes('hazir bulunusluk') ||
      title.includes('fiziki deneme') ||
      (title.includes('deneme sınavı') && (EXAM_PRESETS.includes(pub) || pub === 'CUSTOM' || pub === 'DENEME'));

    if (isExamTitle) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether a tracked book is a standard or mixed book (NOT a Mock Exam)
 */
export function isStandardOrMixedBook(b) {
  return Boolean(b && !isExamBook(b));
}

/**
 * Intelligently extracts option choices (A, B, C, D, E) from raw question text if present.
 */
export function parseOptionsFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const text = rawText.trim();
  if (text.length < 4) return null;

  // Match patterns like:
  // A) ... B) ... C) ... D) ...
  // A. ... B. ... C. ... D. ...
  // [A] ... [B] ...
  // (A) ... (B) ...
  // A - ... B - ...
  // A: ... B: ...
  const optRegex = /(?:^|\s|\n)(?:\(|\[)?([A-Ea-e])(?:\)|\.|\:|\]|-)\s*([\s\S]*?)(?=(?:(?:\s|\n)(?:\(|\[)?[A-Ea-e](?:\)|\.|\:|\]|-)\s*)|$)/g;

  const matches = [];
  let m;
  while ((m = optRegex.exec(text)) !== null) {
    const letter = m[1].toUpperCase();
    const content = (m[2] || '').trim();
    matches.push({ letter, content, fullIndex: m.index });
  }

  if (matches.length >= 2) {
    const letters = matches.map(m => m.letter);
    const hasA = letters.includes('A');
    const hasB = letters.includes('B');
    if (hasA && hasB) {
      const optMap = {};
      matches.forEach(match => {
        if (!optMap[match.letter] && match.content) {
          optMap[match.letter] = match.content;
        }
      });

      const maxLetter = letters.includes('E') ? 'E' : (letters.includes('D') ? 'D' : (letters.includes('C') ? 'C' : 'B'));
      const count = maxLetter === 'E' ? 5 : (maxLetter === 'D' ? 4 : (maxLetter === 'C' ? 3 : 2));
      const opts = [];
      let foundAnyText = false;
      for (let i = 0; i < count; i++) {
        const L = String.fromCharCode(65 + i);
        const val = optMap[L] || '';
        if (val) foundAnyText = true;
        opts.push(val);
      }
      if (foundAnyText) {
        return opts;
      }
    }
  }
  return null;
}

/**
 * Strips option block (A) ... B) ...) from question stem if options were extracted from text.
 */
export function stripOptionsFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') return rawText;
  const match = rawText.match(/(?:^|\s|\n)(?:\(|\[)?A(?:\)|\.|\:|\]|-)\s*[\s\S]*$/i);
  if (match && match.index > 0) {
    const stem = rawText.slice(0, match.index).trim();
    if (stem.length > 2) {
      return stem;
    }
  }
  return rawText;
}

/**
 * Helper to extract question text robustly from any question object format.
 */
export function extractQuestionText(qObj, testObj = {}, index = 0) {
  if (!qObj) qObj = {};
  if (!testObj) testObj = {};

  const isGenericSectionTitle = (str) => {
    if (!str || typeof str !== 'string') return true;
    const t = str.trim().toLowerCase();
    return (
      /^\d+\.\s*bölüm/i.test(t) ||
      /^bölüm\s*\d+/i.test(t) ||
      t === 'çoktan seçmeli bölüm' ||
      t === 'açık uçlu bölüm' ||
      t === 'genel test' ||
      t === 'ödev testi' ||
      t === 'sınav' ||
      t === 'kitap testi' ||
      t === 'kitap ödevi'
    );
  };

  const candidates = [
    qObj.questionText,
    qObj.text,
    qObj.question,
    qObj.soruMetni,
    qObj.soru,
    qObj.questionTitle,
    qObj.stem,
    qObj.body,
    qObj.prompt,
    qObj.content,
    qObj.description,
    qObj.questionTextHtml,
    qObj.htmlText,
    qObj.html,
    (typeof qObj.contentPayload === 'string' && !qObj.contentPayload.startsWith('http') && !qObj.contentPayload.startsWith('data:') && !qObj.contentPayload.startsWith('[') && !qObj.contentPayload.startsWith('{') && qObj.contentPayload !== '[STORED_IN_INDEXEDDB]' && qObj.contentPayload !== '[LOCALSTORAGE_CACHE]' ? qObj.contentPayload : null),
    (qObj.title && !isGenericSectionTitle(qObj.title) ? qObj.title : null),
    (index === 0 ? (testObj.questionText || testObj.text || testObj.soruMetni || testObj.soru || (testObj.title && !isGenericSectionTitle(testObj.title) ? testObj.title : null)) : null)
  ];

  for (const c of candidates) {
    if (c && typeof c === 'string' && c.trim() && !c.startsWith('data:') && !c.startsWith('http')) {
      const trimmed = c.trim();
      if (isGenericSectionTitle(trimmed)) continue;
      const parsedOpts = parseOptionsFromText(trimmed);
      if (parsedOpts && parsedOpts.length >= 2) {
        return stripOptionsFromText(trimmed);
      }
      return trimmed;
    }
  }

  return `Soru ${index + 1}`;
}

export const hasMeaningfulQuestionText = (text) => {
  if (!text || typeof text !== 'string') return false;
  const clean = text.trim();
  if (!clean) return false;
  // Patterns like "Soru 1", "Soru 12", "Soru-1", "Soru 1 / 12", "Question 1", "1. Soru", "1. Bölüm"
  if (/^(?:soru|question)[\s_.:-]*\d+$/i.test(clean)) return false;
  if (/^(?:soru|question)[\s_.:-]*\d+[\s/]+\d+$/i.test(clean)) return false;
  if (/^\d+\.\s*(?:soru|bölüm|bolum)/i.test(clean)) return false;
  return true;
};

export const hasMeaningfulOptions = (opts) => {
  if (!Array.isArray(opts) || opts.length === 0) return false;
  return opts.some((opt, idx) => {
    const text = typeof opt === 'string' ? opt : (opt?.text || opt?.optionText || opt?.label || opt?.title || '');
    const clean = text.trim().toLowerCase();
    const letter = String.fromCharCode(65 + idx).toLowerCase();
    const isDummy = !clean ||
      clean === letter ||
      clean === `${letter})` ||
      clean === `${letter}.` ||
      clean === `(${letter})` ||
      clean === `[${letter}]` ||
      clean === `şık ${letter}` ||
      clean === `sik ${letter}` ||
      clean === `seçenek ${letter}` ||
      clean === `secenek ${letter}` ||
      clean === `${letter} seçeneği` ||
      clean === `${letter} secenegi` ||
      clean === `${letter} şıkkı` ||
      clean === `${letter} sikki` ||
      clean === `option ${letter}`;
    return !isDummy;
  });
};

/**
 * Helper to extract option texts robustly from any question object format.
 */
export function extractQuestionOptions(qObj, testObj = {}) {
  if (!qObj) qObj = {};
  if (!testObj) testObj = {};

  const parseOptionsFromTarget = (target) => {
    if (!target) return null;
    if (hasMeaningfulOptions(target.options)) return target.options;
    if (hasMeaningfulOptions(target.choices)) return target.choices;
    if (hasMeaningfulOptions(target.secenekler)) return target.secenekler;
    if (hasMeaningfulOptions(target.optionsList)) return target.optionsList;
    if (hasMeaningfulOptions(target.answers)) return target.answers;
    if (hasMeaningfulOptions(target.items)) return target.items;
    if (hasMeaningfulOptions(target.opt)) return target.opt;
    if (hasMeaningfulOptions(target.raw_data?.options)) return target.raw_data.options;
    if (hasMeaningfulOptions(target.bankQ?.options)) return target.bankQ.options;
    if (hasMeaningfulOptions(target.bankQ?.choices)) return target.bankQ.choices;
    if (hasMeaningfulOptions(target.bankQ?.raw_data?.options)) return target.bankQ.raw_data.options;

    // Check explanation JSON
    for (const exp of [target.explanation, target.bankQ?.explanation, target.raw_data?.explanation]) {
      if (typeof exp === 'string' && exp.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(exp);
          if (hasMeaningfulOptions(parsed.options)) return parsed.options;
          if (hasMeaningfulOptions(parsed.choices)) return parsed.choices;
          if (hasMeaningfulOptions(parsed.secenekler)) return parsed.secenekler;
        } catch {}
      }
    }

    // Check contentPayload JSON
    for (const cp of [target.contentPayload, target.content_payload, target.bankQ?.contentPayload]) {
      if (typeof cp === 'string' && cp.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(cp);
          if (hasMeaningfulOptions(parsed.options)) return parsed.options;
          if (hasMeaningfulOptions(parsed.choices)) return parsed.choices;
          if (hasMeaningfulOptions(parsed.secenekler)) return parsed.secenekler;
        } catch {}
      }
    }

    return null;
  };

  let rawOptions = parseOptionsFromTarget(qObj) || parseOptionsFromTarget(testObj) || qObj.options || testObj.options;

  if (typeof rawOptions === 'string') {
    const trimmed = rawOptions.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        rawOptions = JSON.parse(trimmed);
      } catch {}
    }
  }

  let optArray = [];

  if (Array.isArray(rawOptions) && rawOptions.length > 0) {
    optArray = [...rawOptions];
  } else if (rawOptions && typeof rawOptions === 'object') {
    const keys = ['A', 'B', 'C', 'D', 'E'];
    const foundKeys = keys.filter(k => rawOptions[k] !== undefined || rawOptions[k.toLowerCase()] !== undefined);
    if (foundKeys.length > 0) {
      optArray = keys.map(k => rawOptions[k] ?? rawOptions[k.toLowerCase()]);
    } else {
      optArray = Object.values(rawOptions);
    }
  }

  // Check if options are embedded inside question text candidates
  const rawTextCandidates = [
    qObj.questionText,
    qObj.text,
    qObj.question,
    qObj.soruMetni,
    qObj.content,
    qObj.prompt,
    (typeof qObj.contentPayload === 'string' && !qObj.contentPayload.startsWith('http') && !qObj.contentPayload.startsWith('data:') && !qObj.contentPayload.startsWith('[') && !qObj.contentPayload.startsWith('{') ? qObj.contentPayload : null),
    testObj.questionText,
    testObj.text
  ].filter(t => t && typeof t === 'string');

  let parsedFromText = null;
  for (const rawText of rawTextCandidates) {
    parsedFromText = parseOptionsFromText(rawText);
    if (parsedFromText && parsedFromText.length >= 2) break;
  }

  if (parsedFromText && parsedFromText.length > 0) {
    if (optArray.length === 0) {
      optArray = parsedFromText;
    } else {
      // Merge: if optArray has empty or placeholder items, replace with parsedFromText
      optArray = optArray.map((opt, idx) => {
        const textVal = (typeof opt === 'string' ? opt : (opt?.text || opt?.optionText || '')).trim();
        const letter = String.fromCharCode(65 + idx);
        const lower = textVal.toLowerCase();
        const isPlaceholder = !textVal || lower === letter.toLowerCase() || lower === `şık ${letter.toLowerCase()}` || lower === `sik ${letter.toLowerCase()}` || lower === `seçenek ${letter.toLowerCase()}` || lower === `secenek ${letter.toLowerCase()}` || lower === `option ${letter.toLowerCase()}`;
        if (isPlaceholder && parsedFromText[idx]) {
          return parsedFromText[idx];
        }
        return opt;
      });
      if (optArray.length < parsedFromText.length) {
        for (let i = optArray.length; i < parsedFromText.length; i++) {
          optArray.push(parsedFromText[i]);
        }
      }
    }
  }

  if (optArray.length === 0) {
    return [];
  }

  const cleanOptionPrefix = (str, idx) => {
    if (!str || typeof str !== 'string') return str;
    const letter = String.fromCharCode(65 + idx);
    const regex = new RegExp(`^(?:\\(|\\[)?${letter}(?:\\)|\\.|\\:|\\]|-)\\s*`, 'i');
    return str.replace(regex, '').trim();
  };

  const mapped = optArray.map((opt, optIdx) => {
    const optLabel = String.fromCharCode(65 + optIdx);
    if (typeof opt === 'string') {
      const trimmed = cleanOptionPrefix(opt.trim(), optIdx);
      return trimmed || opt.trim();
    }
    if (opt && typeof opt === 'object') {
      const textCandidate = [
        opt.text,
        opt.optionText,
        opt.content,
        opt.value,
        opt.statement,
        opt.choice,
        opt.val,
        opt.title,
        opt.secenekText,
        opt.name,
        opt.answer,
        opt.label
      ].find(t => t && typeof t === 'string' && t.trim());

      if (textCandidate) return cleanOptionPrefix(textCandidate.trim(), optIdx) || textCandidate.trim();
    }
    return String.fromCharCode(65 + optIdx);
  });

  return mapped.length > 0 ? mapped : [];
}

export const normalizeId = (id) => String(id || '').replace(/^hw_/, '').replace(/^q_?/, '').replace(/^bt_?/, '').replace(/^tbt_?/, '');

/**
 * Resolves full question objects for a given test from QuestionBank.
 */
export function resolveTestQuestions(foundTest, allBankQuestions = []) {
  if (!foundTest) return [];

  let rawQuestions = [];

  // 1. If test has sections array
  if (rawQuestions.length === 0 && foundTest.sections && Array.isArray(foundTest.sections) && foundTest.sections.length > 0) {
    const unbundledSecs = [];
    foundTest.sections.forEach((sec, sIdx) => {
      if (sec.resolvedQuestions && Array.isArray(sec.resolvedQuestions) && sec.resolvedQuestions.length > 0) {
        unbundledSecs.push(...sec.resolvedQuestions);
      } else if (sec.questions && Array.isArray(sec.questions) && sec.questions.length > 0) {
        unbundledSecs.push(...sec.questions);
      } else {
        const res = resolveTestQuestions(sec, allBankQuestions);
        if (res && res.length > 0) {
          unbundledSecs.push(...res);
        } else {
          unbundledSecs.push(sec);
        }
      }
    });
    if (unbundledSecs.length > 0) {
      rawQuestions = unbundledSecs;
    }
  }

  // 2. If test has questionsList array (e.g. JSON package, optic package, or multi-question package)
  if (rawQuestions.length === 0 && foundTest.questionsList && Array.isArray(foundTest.questionsList) && foundTest.questionsList.length > 0) {
    rawQuestions = foundTest.questionsList.map((q, idx) => {
      if (typeof q === 'string') {
        const bankMatch = allBankQuestions.find(bq => String(bq.id) === String(q) || normalizeId(bq.id) === normalizeId(q));
        return bankMatch || { id: q, questionText: `Soru ${idx + 1}` };
      }
      return {
        ...q,
        questionText: extractQuestionText(q, foundTest, idx),
        options: extractQuestionOptions(q, foundTest)
      };
    });
  }
  // 3. If contentPayload is a JSON string containing an array of questions or { questions: [...] }
  else if (rawQuestions.length === 0 && typeof foundTest.contentPayload === 'string' && (foundTest.contentPayload.trim().startsWith('[') || foundTest.contentPayload.trim().startsWith('{'))) {
    try {
      const parsed = JSON.parse(foundTest.contentPayload);
      const list = Array.isArray(parsed) ? parsed : (parsed.questions || parsed.questionsList || parsed.items || null);
      if (list && Array.isArray(list) && list.length > 0) {
        rawQuestions = list.map((q, idx) => ({
          ...q,
          id: q.id || `${foundTest.id || 'q'}_${idx + 1}`,
          questionText: extractQuestionText(q, foundTest, idx),
          options: extractQuestionOptions(q, foundTest)
        }));
      }
    } catch {}
  }

  // 4. If test has questionIds, selectedQuestions, tests, or items
  const candidateIdList = foundTest.questionIds || foundTest.selectedQuestions || foundTest.tests || foundTest.items || null;
  if (rawQuestions.length === 0 && Array.isArray(candidateIdList) && candidateIdList.length > 0) {
    const unbundled = [];
    candidateIdList.forEach((qId, idx) => {
      const rawId = typeof qId === 'object' ? (qId.id || qId.questionId) : qId;
      const bankMatch = allBankQuestions.find(bq =>
        String(bq.id) === String(rawId) ||
        normalizeId(bq.id) === normalizeId(rawId)
      ) || (typeof qId === 'object' ? qId : null);

      if (bankMatch) {
        if (bankMatch.questionsList && Array.isArray(bankMatch.questionsList) && bankMatch.questionsList.length > 0) {
          bankMatch.questionsList.forEach((subQ, subIdx) => {
            let subCorrect = subQ.correctAnswer ?? subQ.correct_answer ?? subQ.answer;
            if (subCorrect === undefined || subCorrect === null) {
              if (bankMatch.imageAnswers && bankMatch.imageAnswers[subIdx] !== undefined) {
                subCorrect = bankMatch.imageAnswers[subIdx];
              } else if (Array.isArray(bankMatch.answerKey) && bankMatch.answerKey[subIdx] !== undefined) {
                subCorrect = bankMatch.answerKey[subIdx];
              }
            }
            unbundled.push({
              ...subQ,
              id: subQ.id || `${bankMatch.id || rawId}_sub_${subIdx + 1}`,
              questionNo: subIdx + 1,
              questionText: extractQuestionText(subQ, bankMatch, subIdx),
              options: extractQuestionOptions(subQ, bankMatch),
              correctAnswer: subCorrect
            });
          });
        } else if (typeof bankMatch.contentPayload === 'string' && (bankMatch.contentPayload.trim().startsWith('[') || bankMatch.contentPayload.trim().startsWith('{'))) {
          try {
            const parsed = JSON.parse(bankMatch.contentPayload);
            const list = Array.isArray(parsed) ? parsed : (parsed.questions || parsed.questionsList || parsed.items || null);
            if (list && Array.isArray(list) && list.length > 0) {
              list.forEach((subQ, subIdx) => {
                unbundled.push({
                  ...subQ,
                  id: subQ.id || `${bankMatch.id || rawId}_sub_${subIdx + 1}`,
                  questionNo: subIdx + 1,
                  questionText: extractQuestionText(subQ, bankMatch, subIdx),
                  options: extractQuestionOptions(subQ, bankMatch)
                });
              });
            } else {
              unbundled.push({
                ...bankMatch,
                questionText: extractQuestionText(bankMatch, foundTest, idx),
                options: extractQuestionOptions(bankMatch, foundTest)
              });
            }
          } catch {
            unbundled.push({
              ...bankMatch,
              questionText: extractQuestionText(bankMatch, foundTest, idx),
              options: extractQuestionOptions(bankMatch, foundTest)
            });
          }
        } else {
          const bankImgs = Array.from(new Set(extractImageUrls(bankMatch)));
          if (bankImgs.length > 1) {
            bankImgs.forEach((imgUrl, imgIdx) => {
              let subCorrect = null;
              if (bankMatch.imageAnswers && bankMatch.imageAnswers[imgIdx] !== undefined) {
                subCorrect = bankMatch.imageAnswers[imgIdx];
              } else if (Array.isArray(bankMatch.answerKey) && bankMatch.answerKey[imgIdx] !== undefined) {
                subCorrect = bankMatch.answerKey[imgIdx];
              } else if (typeof bankMatch.answerKey === 'string' && bankMatch.answerKey.length > imgIdx) {
                subCorrect = bankMatch.answerKey[imgIdx];
              } else if (imgIdx === 0) {
                subCorrect = bankMatch.correctAnswer;
              }

              unbundled.push({
                ...bankMatch,
                id: `${bankMatch.id || rawId}_sub_${imgIdx + 1}`,
                questionNo: imgIdx + 1,
                questionText: `Soru ${imgIdx + 1}`,
                imageUrl: imgUrl,
                imageUrls: [imgUrl],
                images: [imgUrl],
                contentPayload: imgUrl,
                options: extractQuestionOptions(bankMatch, foundTest),
                correctAnswer: subCorrect
              });
            });
          } else {
            unbundled.push({
              ...bankMatch,
              questionText: extractQuestionText(bankMatch, foundTest, idx),
              options: extractQuestionOptions(bankMatch, foundTest)
            });
          }
        }
      } else {
        unbundled.push({
          id: rawId,
          questionText: `Soru ${idx + 1}`,
          options: []
        });
      }
    });
    if (unbundled.length > 0) {
      rawQuestions = unbundled;
    }
  }
  // 5. If test has questions array directly
  else if (rawQuestions.length === 0 && foundTest.questions && Array.isArray(foundTest.questions) && foundTest.questions.length > 0) {
    rawQuestions = foundTest.questions.map((q, idx) => {
      if (typeof q === 'string') {
        const bankMatch = allBankQuestions.find(bq => String(bq.id) === String(q) || normalizeId(bq.id) === normalizeId(q));
        return bankMatch || { id: q, questionText: `Soru ${idx + 1}`, options: ['A','B','C','D','E'] };
      }
      return {
        ...q,
        questionText: extractQuestionText(q, foundTest, idx),
        options: extractQuestionOptions(q, foundTest)
      };
    });
  }
  // 6. Fallback: single item
  else if (rawQuestions.length === 0 && (foundTest.contentPayload || foundTest.htmlPayload || foundTest.pdfPayload || foundTest.type || foundTest.contentType || foundTest.imageUrl || foundTest.imageUrls)) {
    rawQuestions = [foundTest];
  }

  // Unbundle multi-image question sets if single container with multiple images
  if (rawQuestions.length === 1) {
    const singleQ = rawQuestions[0];
    const extractedImgs = Array.from(new Set([
      ...extractImageUrls(singleQ),
      ...extractImageUrls(foundTest)
    ]));

    if (extractedImgs.length > 1) {
      rawQuestions = extractedImgs.map((imgUrl, imgIdx) => {
        let subCorrect = null;
        const imageAns = singleQ.imageAnswers || foundTest.imageAnswers || singleQ.bankQ?.imageAnswers || foundTest.bankQ?.imageAnswers;
        if (imageAns && (imageAns[imgIdx] !== undefined || imageAns[String(imgIdx)] !== undefined)) {
          subCorrect = imageAns[imgIdx] ?? imageAns[String(imgIdx)];
        }
        const ansKey = singleQ.answerKey || foundTest.answerKey || singleQ.bankQ?.answerKey || foundTest.bankQ?.answerKey;
        if (subCorrect === null && ansKey) {
          if (Array.isArray(ansKey) && ansKey[imgIdx] !== undefined) {
            subCorrect = ansKey[imgIdx];
          } else if (typeof ansKey === 'object' && (imgIdx in ansKey || String(imgIdx) in ansKey)) {
            subCorrect = ansKey[imgIdx] ?? ansKey[String(imgIdx)];
          } else if (typeof ansKey === 'string' && ansKey.replace(/[^A-Ea-e0-4]/g, '').length > imgIdx) {
            subCorrect = ansKey.replace(/[^A-Ea-e0-4]/g, '')[imgIdx];
          }
        }
        const subQList = singleQ.questionsList || foundTest.questionsList || singleQ.bankQ?.questionsList || foundTest.bankQ?.questionsList;
        if (subCorrect === null && Array.isArray(subQList) && subQList[imgIdx]) {
          subCorrect = subQList[imgIdx].correctAnswer ?? subQList[imgIdx].correct_answer ?? subQList[imgIdx].answer;
        }
        if (subCorrect === null && imgIdx === 0) {
          subCorrect = singleQ.correctAnswer;
        }

        return {
          ...singleQ,
          id: `${singleQ.id || 'q'}_sub_${imgIdx + 1}`,
          questionNo: imgIdx + 1,
          questionText: `Soru ${imgIdx + 1}`,
          imageUrl: imgUrl,
          imageUrls: [imgUrl],
          images: [imgUrl],
          contentPayload: imgUrl,
          options: singleQ.options || ['A', 'B', 'C', 'D', 'E'],
          correctAnswer: subCorrect
        };
      });
    } else if (extractedImgs.length === 1) {
      rawQuestions = [{
        ...singleQ,
        imageUrl: extractedImgs[0],
        imageUrls: [extractedImgs[0]],
        images: [extractedImgs[0]],
        contentPayload: extractedImgs[0]
      }];
    }
  }

  // Final check: enrich items from allBankQuestions if needed
  const finalQuestions = rawQuestions.map((q, idx) => {
    const isPayloadMissing = !q.contentPayload || q.contentPayload === '[STORED_IN_INDEXEDDB]' || q.contentPayload === '[LOCALSTORAGE_CACHE]';
    const isImageMissing = !q.imageUrl || q.imageUrl === '[STORED_IN_INDEXEDDB]' || q.imageUrl === '[LOCALSTORAGE_CACHE]';

    const qHasMeaningfulOpts = hasMeaningfulOptions(q.options);
    if (q.id && (isPayloadMissing || isImageMissing || !q.questionText || !qHasMeaningfulOpts || !q.options || q.options.length === 0)) {
      const matched = allBankQuestions.find(bq => String(bq.id) === String(q.id) || normalizeId(bq.id) === normalizeId(q.id));
      if (matched) {
        const matchedImgs = extractImageUrls(matched);
        const currentImgs = extractImageUrls(q);
        const resolvedImgs = currentImgs.length > 0 ? currentImgs : matchedImgs;
        const targetImg = (rawQuestions.length > 1 && resolvedImgs.length >= rawQuestions.length)
          ? resolvedImgs[idx]
          : (resolvedImgs[0] || (!isImageMissing ? q.imageUrl : matched.imageUrl) || q.imageUrl);

        const chosenOpts = qHasMeaningfulOpts ? q.options : (hasMeaningfulOptions(matched.options) ? matched.options : (matched.options || q.options));

        return {
          ...matched,
          ...q,
          contentPayload: targetImg || (!isPayloadMissing ? q.contentPayload : matched.contentPayload) || q.contentPayload,
          imageUrl: targetImg || null,
          imageUrls: targetImg ? [targetImg] : undefined,
          images: targetImg ? [targetImg] : undefined,
          options: chosenOpts,
          questionText: extractQuestionText(q, foundTest, idx) || extractQuestionText(matched, foundTest, idx)
        };
      }
    }

    const specificImg = q.imageUrl || (Array.isArray(q.imageUrls) && q.imageUrls.length === 1 ? q.imageUrls[0] : null);
    if (specificImg) {
      return {
        ...q,
        imageUrl: specificImg,
        imageUrls: [specificImg],
        images: [specificImg],
        questionText: extractQuestionText(q, foundTest, idx),
        options: extractQuestionOptions(q, foundTest)
      };
    }

    const currentImgs = extractImageUrls(q);
    const targetImg = (rawQuestions.length > 1 && currentImgs.length >= rawQuestions.length) ? currentImgs[idx] : (currentImgs[0] || q.imageUrl || null);
    return {
      ...q,
      imageUrl: targetImg,
      imageUrls: targetImg ? [targetImg] : undefined,
      images: targetImg ? [targetImg] : undefined,
      questionText: extractQuestionText(q, foundTest, idx),
      options: extractQuestionOptions(q, foundTest)
    };
  });

  return finalQuestions;
}
export function isHomeworkForStudent(hw, student, grades = []) {
  if (!hw || !student) return false;
  const studentObj = typeof student === 'string' ? { id: student } : student;
  const studentId = String(studentObj.id || studentObj.studentId || studentObj.userId || '');
  const studentUuid = toUUID(studentId);
  const rawTargetIds = [
    ...(Array.isArray(hw.targetIds) ? hw.targetIds : []),
    ...(Array.isArray(hw.target_ids) ? hw.target_ids : []),
    ...(Array.isArray(hw.targetStudentIds) ? hw.targetStudentIds : []),
    ...(Array.isArray(hw.studentIds) ? hw.studentIds : []),
    ...(hw.studentId ? [hw.studentId] : []),
    ...(hw.targetStudentId ? [hw.targetStudentId] : []),
    ...(hw.assignedStudentId ? [hw.assignedStudentId] : []),
    ...(hw.targetStudent ? [hw.targetStudent] : []),
    ...(hw.raw_data?.targetIds || []),
    ...(hw.raw_data?.targetStudentId ? [hw.raw_data.targetStudentId] : []),
    ...(hw.raw_data?.studentId ? [hw.raw_data.studentId] : [])
  ];
  const targetIds = Array.isArray(rawTargetIds) ? rawTargetIds.map(String) : [];

  // Check if student is explicitly targeted by id or UUID
  const isDirectlyTargeted = targetIds.some(tid => {
    const tidStr = String(tid);
    return tidStr === studentId ||
      (studentUuid && tidStr === studentUuid) ||
      toUUID(tidStr) === studentId ||
      (studentUuid && toUUID(tidStr) === studentUuid);
  });

  if (isDirectlyTargeted) return true;

  if (hw.targetType === 'student' || hw.targetType === 'individual' || hw.targetType === 'students' || hw.targetType === 'user') {
    return isDirectlyTargeted;
  }

  // 2. Class / Grade target
  if (hw.targetType === 'grade' || hw.targetType === 'class' || !hw.targetType) {
    if (targetIds.length === 0) return true; // General assignment to everyone

    // Gather all possible identifiers for the student
    const studentIdentifiers = new Set([
      studentId,
      studentUuid,
      String(studentObj.gradeId || ''),
      String(studentObj.classId || ''),
      String(studentObj.grade || ''),
      String(studentObj.className || '')
    ]);

    // Also add grade names/IDs from grades list matching student's grade
    if (grades && Array.isArray(grades)) {
      grades.forEach(g => {
        const gId = String(g.id);
        const gName = String(g.name || '');
        if (studentIdentifiers.has(gId) || (gName && studentIdentifiers.has(gName))) {
          studentIdentifiers.add(gId);
          if (gName) studentIdentifiers.add(gName);
        }
      });
    }

    // Remove empty string
    studentIdentifiers.delete('');

    // Check if any targetId matches student's identifiers
    return targetIds.some(tid => {
      const tidStr = String(tid);
      if (studentIdentifiers.has(tidStr)) return true;
      const matchedGrade = grades.find(g => String(g.id) === tidStr || String(g.name) === tidStr);
      if (matchedGrade) {
        if (studentIdentifiers.has(String(matchedGrade.id)) || (matchedGrade.name && studentIdentifiers.has(String(matchedGrade.name)))) {
          return true;
        }
      }
      return false;
    });
  }

  return isDirectlyTargeted;
}

/**
 * Sorts an array of day items according to the official Book Tracking hierarchy:
 * 1. Book sequence (in `books` list / by book title)
 * 2. Subject sequence in book (`subject.topics` structure)
 * 3. Topic sequence in subject
 * 4. Test definition order in `bookTests` & natural numeric test sorting ("Test 1" before "Test 2" before "Test 10")
 * 5. Fallback task priority (Kitap/Ödev -> Konu -> Serbest/Manuel)
 */
let _cachedBooksRef = null;
let _cachedBookTestsRef = null;
let _cachedSortMaps = null;

export function getBookOrderSortMaps(books = [], bookTests = []) {
  if (_cachedSortMaps && _cachedBooksRef === books && _cachedBookTestsRef === bookTests) {
    return _cachedSortMaps;
  }

  const bookMap = new Map();
  const bookTestSequentialIndexMap = new Map();
  let globalSeq = 0;

  (books || []).forEach((b, bIdx) => {
    if (!b) return;
    const bId = String(b.id || '');
    const bUuid = String(b.id || '').replace(/-/g, '');
    const entry = { index: bIdx, book: b };

    if (bId) bookMap.set(bId, entry);
    if (bUuid) bookMap.set(bUuid, entry);

    // Also index by clean lowercase book title
    const bTitle = String(b.title || '').toLocaleLowerCase('tr').replace(/\s*\(tüm kitap görevi\)/gi, '').replace(/\s*\(tüm kitap\)/gi, '').replace(/\s*\(kendi eklediğim\)/gi, '').trim();
    if (bTitle) {
      bookMap.set(bTitle, entry);
    }

    // Traverse subjects -> tests and subjects -> topics -> tests in exact book order
    (b.subjects || []).forEach((subj, sIdx) => {
      (subj.tests || []).forEach((t, tIdx) => {
        if (t?.id) {
          const tId = String(t.id);
          const tUuid = String(t.id).replace(/-/g, '');
          const info = {
            bookIndex: bIdx,
            subjectIndex: sIdx,
            topicIndex: -1,
            testIndex: tIdx,
            seq: globalSeq++
          };
          bookTestSequentialIndexMap.set(tId, info);
          if (tUuid) bookTestSequentialIndexMap.set(tUuid, info);
        }
      });
      (subj.topics || []).forEach((tp, tpIdx) => {
        (tp.tests || []).forEach((t, tIdx) => {
          if (t?.id) {
            const tId = String(t.id);
            const tUuid = String(t.id).replace(/-/g, '');
            const info = {
              bookIndex: bIdx,
              subjectIndex: sIdx,
              topicIndex: tpIdx,
              testIndex: tIdx,
              seq: globalSeq++
            };
            bookTestSequentialIndexMap.set(tId, info);
            if (tUuid) bookTestSequentialIndexMap.set(tUuid, info);
          }
        });
      });
    });
  });

  const testMap = new Map();
  (bookTests || []).forEach(t => {
    if (t?.id) {
      testMap.set(String(t.id), t);
      const tUuid = String(t.id).replace(/-/g, '');
      if (tUuid) testMap.set(tUuid, t);
    }
  });

  _cachedBooksRef = books;
  _cachedBookTestsRef = bookTests;
  _cachedSortMaps = { bookMap, bookTestSequentialIndexMap, testMap };
  return _cachedSortMaps;
}

export function sortItemsByBookOrder(items, books = [], bookTests = [], precomputedMaps = null) {
  if (!Array.isArray(items) || items.length <= 1) return items || [];

  // Use cached or precomputed book sort maps
  const { bookMap, bookTestSequentialIndexMap, testMap } = precomputedMaps || getBookOrderSortMaps(books, bookTests);

  // Helper to extract starting page number from title/name (e.g. "45-46. Sayfa..." -> 45, "s. 13" -> 13)
  const extractPageNo = (str) => {
    if (!str) return null;
    const m = String(str).match(/(?:(\d+)\s*[-–]\s*\d+|\b(\d+))\s*\.?\s*sayfa|sayfa\s*(\d+)|s\.\s*(\d+)/i);
    if (m) {
      const num = parseInt(m[1] || m[2] || m[3] || m[4], 10);
      if (!isNaN(num)) return num;
    }
    return null;
  };

  // Helper to extract unit number from title/name (e.g. "2. Ünite" -> 2)
  const extractUnitNo = (str) => {
    if (!str) return null;
    const m = String(str).match(/(\d+)\s*\.\s*ünite/i);
    if (m) {
      const num = parseInt(m[1], 10);
      if (!isNaN(num)) return num;
    }
    return null;
  };

  // Helper to extract test number from title/name (e.g. "TEST - 6" -> 6)
  const extractTestNo = (str) => {
    if (!str) return null;
    const m = String(str).match(/test\s*[-–]?\s*(\d+)/i);
    if (m) {
      const num = parseInt(m[1], 10);
      if (!isNaN(num)) return num;
    }
    return null;
  };

  const parseTestCategory = (name) => {
    const str = String(name || '').trim();
    const lower = str.toLowerCase();
    let cat = 6;
    if (/^(test|kazanım|kavrama|etkinlik|konu)/i.test(lower) || /^t-\d+/i.test(lower) || /^test-\d+/i.test(lower)) {
      cat = 1;
    } else if (/^(sayfa|problem sayfas|problem|paragraf)/i.test(lower) || /\d+[\.\-]\s*sayfa/i.test(lower)) {
      cat = 2;
    } else if (/^(ünite|ü\.|değerlendirme|ü\. değ|ü\.değ)/i.test(lower)) {
      cat = 3;
    } else if (/^(yeni nesil|beceri|lgs)/i.test(lower)) {
      cat = 4;
    } else if (/^(tarama|sarmal|tekrar|genel tekrar)/i.test(lower)) {
      cat = 5;
    } else if (/^(deneme|sınav|tatil)/i.test(lower)) {
      cat = 6;
    }
    return cat;
  };

  const getBookInfo = (it) => {
    if (!it) return { index: 99999, title: '', book: null, isBook: false };

    const tObj = it.testId ? testMap.get(String(it.testId)) : null;
    const bIdCandidate = it.bookId || tObj?.bookId || (it.hwId && it.isAutoHomework ? it.bookId : null);

    let bInfo = null;
    if (bIdCandidate) {
      const sId = String(bIdCandidate);
      bInfo = bookMap.get(sId) || bookMap.get(sId.replace(/-/g, '')) || null;
    }

    const rawBookTitle = String(it.bookTitle || tObj?.bookTitle || tObj?.book_title || '').trim();
    const cleanBookTitle = rawBookTitle.toLocaleLowerCase('tr').replace(/\s*\(tüm kitap görevi\)/gi, '').replace(/\s*\(tüm kitap\)/gi, '').replace(/\s*\(kendi eklediğim\)/gi, '').trim();

    if (!bInfo && cleanBookTitle) {
      bInfo = bookMap.get(cleanBookTitle);
      if (!bInfo) {
        for (const [key, val] of bookMap.entries()) {
          if (key.length > 5 && (cleanBookTitle.includes(key) || key.includes(cleanBookTitle))) {
            bInfo = val;
            break;
          }
        }
      }
    }

    if (bInfo) {
      return {
        index: bInfo.index,
        title: bInfo.book?.title || rawBookTitle,
        book: bInfo.book,
        isBook: true
      };
    }

    if (cleanBookTitle) {
      return {
        index: 5000,
        title: cleanBookTitle,
        book: null,
        isBook: true
      };
    }

    const isBookTask = it.isBookTask || it.sourceType === 'trackedBook' || it.taskType === 'kitap' || Boolean(it.testId && tObj);
    return {
      index: isBookTask ? 8000 : 99999,
      title: isBookTask ? 'Kitap' : 'Genel',
      book: null,
      isBook: isBookTask
    };
  };

  return [...items].sort((a, b) => {
    // 1. Task type priority: Book tests & Quizzes first, then Topics/Roadmaps, then Manual/Schedule
    const getTypePriority = (it) => {
      if (it.taskType === 'kitap' || it.testId || it.bookTitle) return 1;
      if (it.taskType === 'ödev' || it.hwId) return 2;
      if (it.taskType === 'konu' || it.isRoadmapTask) return 3;
      return 4;
    };
    const prioA = getTypePriority(a);
    const prioB = getTypePriority(b);
    if (prioA !== prioB) return prioA - prioB;

    // 2. Strict Book Grouping (Book 1 tasks ALWAYS grouped consecutively until Book 1 finishes!)
    const bA = getBookInfo(a);
    const bB = getBookInfo(b);

    if (bA.isBook !== bB.isBook) {
      return bA.isBook ? -1 : 1;
    }

    if (bA.index !== bB.index) {
      return bA.index - bB.index;
    }

    if (bA.title && bB.title && bA.title !== bB.title) {
      return bA.title.localeCompare(bB.title, 'tr', { sensitivity: 'base' });
    }

    // 3. WITHIN THE SAME BOOK: Subject Hierarchy Order (Türkçe -> Matematik -> Fen ...)
    const tObjA = a.testId ? testMap.get(String(a.testId)) : null;
    const tObjB = b.testId ? testMap.get(String(b.testId)) : null;
    const subjNameA = (a.subject || tObjA?.subject || '').trim();
    const subjNameB = (b.subject || tObjB?.subject || '').trim();

    const bookObj = bA.book || bB.book;
    if (bookObj && Array.isArray(bookObj.subjects)) {
      const sIdxA = bookObj.subjects.findIndex(s => 
        (tObjA?.subjectId && String(s.id) === String(tObjA.subjectId)) ||
        (subjNameA && s.name?.toLocaleLowerCase('tr') === subjNameA.toLocaleLowerCase('tr'))
      );
      const sIdxB = bookObj.subjects.findIndex(s => 
        (tObjB?.subjectId && String(s.id) === String(tObjB.subjectId)) ||
        (subjNameB && s.name?.toLocaleLowerCase('tr') === subjNameB.toLocaleLowerCase('tr'))
      );
      if (sIdxA !== -1 && sIdxB !== -1 && sIdxA !== sIdxB) {
        return sIdxA - sIdxB;
      }
    } else {
      const rankA = getMebSubjectRank(subjNameA);
      const rankB = getMebSubjectRank(subjNameB);
      if (rankA !== rankB) {
        return rankA - rankB;
      }
    }

    // 4. Sequential Book Test Index if both tests exist in the book's internal structure
    const seqA = a.testId && bookTestSequentialIndexMap.has(String(a.testId)) ? bookTestSequentialIndexMap.get(String(a.testId)).seq : 999999;
    const seqB = b.testId && bookTestSequentialIndexMap.has(String(b.testId)) ? bookTestSequentialIndexMap.get(String(b.testId)).seq : 999999;
    if (seqA !== seqB && seqA !== 999999 && seqB !== 999999) {
      return seqA - seqB;
    }

    const titleA = a.testName || a.title || a.name || '';
    const titleB = b.testName || b.title || b.name || '';

    // 5. Unit Number Order (Ünite Numarası Sırası: 1. Ünite < 2. Ünite < 3. Ünite)
    const unitA = extractUnitNo(titleA) || extractUnitNo(a.unitTopic || a.topic);
    const unitB = extractUnitNo(titleB) || extractUnitNo(b.unitTopic || b.topic);
    if (unitA !== null && unitB !== null && unitA !== unitB) {
      return unitA - unitB;
    }

    // 6. Page Number Order (Sayfa Numarası Sırası: 9-10 < 13-14 < 17-18 ...)
    const pageA = extractPageNo(titleA) || Number(a.page || 0);
    const pageB = extractPageNo(titleB) || Number(b.page || 0);
    if (pageA > 0 && pageB > 0 && pageA !== pageB) {
      return pageA - pageB;
    }

    // 7. Test Category & Number Order (Test-1 < Test-2 < Paragraf < Ü. Değ < Yeni Nesil)
    const catA = parseTestCategory(titleA);
    const catB = parseTestCategory(titleB);
    if (catA !== catB) {
      return catA - catB;
    }

    const testNoA = extractTestNo(titleA);
    const testNoB = extractTestNo(titleB);
    if (testNoA !== null && testNoB !== null && testNoA !== testNoB) {
      return testNoA - testNoB;
    }

    // 8. Natural Alphanumeric Sorting by Test Name / Title
    return titleA.localeCompare(titleB, 'tr', { numeric: true, sensitivity: 'base' });
  });
}

/**
 * Computes unified submission stats for multi-section assignments and tests.
 */
export function computeUnifiedSubmissionStats(sub, hw, allQuestions = []) {
  if (!sub) return null;
  const isMultiSec = Boolean(
    hw?.isBulk ||
    hw?.type === 'multi' ||
    sub?.type === 'multi' ||
    (Array.isArray(hw?.sections) && hw.sections.length > 1) ||
    (Array.isArray(hw?.tests) && hw.tests.length > 1) ||
    (Array.isArray(hw?.items) && hw.items.length > 1) ||
    (sub?.sections && typeof sub.sections === 'object' && Object.keys(sub.sections).length > 1)
  );

  if (!isMultiSec) return null;

  try {
    const unifiedTest = normalizeUnifiedTest(hw || sub, allQuestions);
    const rawSections = unifiedTest.sections;
    if (!rawSections || rawSections.length === 0) return null;

    const unifiedSub = normalizeUnifiedSubmission(sub, unifiedTest);
    const sectionAnswersMap = unifiedSub.sections || {};
    const teacherScores = sub.teacherScores || sub.scores || (sub.raw_data && (sub.raw_data.teacherScores || sub.raw_data.scores)) || {};

    let totalQuestions = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let blankCount = 0;
    let pendingCount = 0;

    rawSections.forEach((sec, sIdx) => {
      const sa = sectionAnswersMap[sec.id] ||
                 sectionAnswersMap[sIdx] ||
                 sectionAnswersMap[String(sIdx)] ||
                 (sec.title && sectionAnswersMap[sec.title]) ||
                 (sec.raw?.id && sectionAnswersMap[sec.raw.id]) ||
                 (sec.raw?.questionId && sectionAnswersMap[sec.raw.questionId]) ||
                 { answers: {}, openEndedText: {}, teacherScores: {} };
          const secQs = sec.questions || [];
      const count = sec.qCount || secQs.length || 1;
      const isSecOpenEnded = sec.type === 'open_ended';

      for (let i = 1; i <= count; i++) {
        totalQuestions++;
        const qObj = secQs[i - 1] || {};
        const isQOE = isSecOpenEnded ||
                      qObj.type === 'open_ended' ||
                      qObj.type === 'acik_uclu' ||
                      qObj.type === 'yazili' ||
                      qObj.questionType === 'acik_uclu' ||
                      qObj.questionType === 'yazili' ||
                      Boolean(sa.openEndedText?.[i] && String(sa.openEndedText[i]).trim() !== '') ||
                      Boolean(sa.openEndedText?.[String(i)] && String(sa.openEndedText[String(i)]).trim() !== '');

        const teacherScore = teacherScores[sec.id]?.[i] ??
                             teacherScores[sIdx]?.[i] ??
                             sa.teacherScores?.[i] ??
                             sa.teacherScores?.[String(i)];

        if (isQOE) {
          const textVal = sa.openEndedText?.[i] ?? sa.openEndedText?.[String(i)];
          const hasText = textVal && String(textVal).trim() !== '';

          if (teacherScore !== undefined && teacherScore !== null && teacherScore !== 'empty') {
            const scNum = Number(teacherScore);
            if (scNum >= 5 || scNum > 0) {
              correctCount++;
            } else {
              wrongCount++;
            }
          } else if (teacherScore === 'empty' || !hasText) {
            blankCount++;
          } else {
            correctCount++;
          }
        } else {
          // Multiple choice
          const rawAns = sa.answers?.[i] ?? sa.answers?.[String(i)];
          const u = normalizeAnswerIndex(rawAns);
          if (u === null) {
            blankCount++;
          } else {
            const cAns = (Array.isArray(sec.correctAnswers) && sec.correctAnswers[i - 1] !== undefined)
              ? sec.correctAnswers[i - 1]
              : (Array.isArray(sec.raw?.correctAnswers) && sec.raw.correctAnswers[i - 1] !== undefined)
                ? sec.raw.correctAnswers[i - 1]
                : (sec.answerKey?.[i - 1] ?? sec.raw?.answerKey?.[i - 1] ?? sec.opticAnswers?.[i - 1] ?? sec.raw?.opticAnswers?.[i - 1] ?? qObj.correctAnswer ?? qObj.answer ?? qObj.correctOption);

            let isCorr = null;
            if (cAns !== undefined && cAns !== null && cAns !== '') {
              const normC = normalizeAnswerIndex(cAns);
              if (normC !== null) {
                isCorr = (u === normC);
              }
            }

            if (isCorr === null) {
              isCorr = checkIsAnswerCorrect(u, qObj.raw || qObj, sec.raw || sec, i);
            }

            if (isCorr === true) {
              correctCount++;
            } else if (isCorr === false) {
              wrongCount++;
            } else {
              correctCount++;
            }
          }
        }
      }
    });

    const totalScored = correctCount + wrongCount + blankCount;
    const scorePct = totalScored > 0 ? Math.round((correctCount / totalScored) * 100) : 0;
    const rawNet = Math.max(0, correctCount - (wrongCount * 0.25));
    const netScore = Number.isInteger(rawNet) ? rawNet : Number(rawNet.toFixed(2));

    return {
      total: totalQuestions,
      correct: correctCount,
      wrong: wrongCount,
      blank: blankCount,
      pending: pendingCount,
      scorePct,
      netScore
    };
  } catch (err) {
    console.warn('computeUnifiedSubmissionStats error in testResolver:', err);
    return null;
  }
}

/**
 * Computes synchronized, clean, and normalized analytics data for any student:
 * - Filters out deleted homework submissions (only includes active homeworks and valid book tests)
 * - Excludes in-progress/drafts and empty unsubmitted items
 * - Separates mock exams (generalTrialExams) and regular homeworks (otherHomeworkSubmissions)
 * - Guarantees 100% data consistency between Coaching Page, Student Dashboard, and Results Page!
 */
export function computeStudentAnalyticsData({
  studentId,
  targetStudent = null,
  submissions = [],
  homeworks = [],
  books = [],
  bookTests = [],
  studentMockExams = []
}) {
  const sid = studentId || targetStudent?.id;
  if (!sid) {
    return { generalTrialExams: [], otherHomeworkSubmissions: [] };
  }

  const unifiedSubs = getAllUnifiedStudentSubmissions({
    studentId: sid,
    submissions,
    homeworks,
    books,
    bookTests,
    mockExams: studentMockExams
  });

  const trials = [];
  const homeworksOnly = [];

  unifiedSubs.forEach(s => {
    // 🛡️ Explicit Exam / Trial Check — Tracked books are standard books and MUST NOT be in trials!
    const isStandardBookSub = s.bookId && books.some(b => (String(b.id) === String(s.bookId) || toUUID(b.id) === toUUID(s.bookId)) && isStandardOrMixedBook(b));

    const isTrial = !isStandardBookSub && Boolean(
      s.typeKey === 'physicalExam' ||
      s.sourceType === 'physicalExam' ||
      s.type === 'physicalExam' ||
      s.contentType === 'physicalExam' ||
      s.isPhysical === true ||
      s.isPhysicalExam === true ||
      isExamBook(s) ||
      String(s.id || '').startsWith('me_') ||
      String(s.testId || '').startsWith('me_') ||
      (s.bookId && books.some(b => (String(b.id) === String(s.bookId) || toUUID(b.id) === toUUID(s.bookId)) && isExamBook(b))) ||
      (s.hwId && homeworks.some(h => (String(h.id) === String(s.hwId) || toUUID(h.id) === toUUID(s.hwId)) && (isExamBook(h) || h.type === 'physicalExam' || h.contentType === 'physicalExam' || h.isPhysical)))
    );

    const item = {
      id: s.id,
      submissionId: s.submissionId || s.id,
      originalSubmissionId: s.submissionId || s.id,
      title: s.fullTitle || s.testTitle || s.title || s.testName || 'Test',
      testTitle: s.fullTitle || s.testTitle || s.title || s.testName || 'Test',
      subject: s.subjectName || s.subject || 'Genel',
      subjectName: s.subjectName || s.subject || 'Genel',
      date: s.date,
      totalNet: s.isPendingEvaluation ? null : (s.netScore ?? s.totalNet ?? 0),
      net: s.isPendingEvaluation ? null : (s.netScore ?? s.totalNet ?? 0),
      correctCount: s.correctCount || 0,
      correct: s.correctCount || 0,
      wrongCount: s.wrongCount || 0,
      wrong: s.wrongCount || 0,
      emptyCount: s.blankCount ?? s.emptyCount ?? 0,
      blankCount: s.blankCount ?? s.emptyCount ?? 0,
      empty: s.blankCount ?? s.emptyCount ?? 0,
      totalQuestions: s.totalQuestions || 0,
      sourceType: s.sourceType,
      approvalStatus: 'approved',
      isTrial: isTrial,
      parentBookId: s.bookId,
      isOpenEnded: Boolean(s.isOpenEnded),
      isPendingEvaluation: Boolean(s.isPendingEvaluation),
      isEvaluated: Boolean(s.isEvaluated),
      scorePercentage: s.scorePercentage,
      scores: (s.scores && Object.keys(s.scores).length > 0) ? s.scores : {
        [s.subjectName || s.subject || 'Genel']: {
          d: s.correctCount || 0,
          y: s.wrongCount || 0,
          b: s.blankCount ?? s.emptyCount ?? 0,
          correct: s.correctCount || 0,
          wrong: s.wrongCount || 0,
          empty: s.blankCount ?? s.emptyCount ?? 0,
          net: s.isPendingEvaluation ? null : (s.netScore ?? s.totalNet ?? 0)
        }
      }
    };

    if (isTrial) {
      item.totalCorrect = item.correctCount;
      item.totalWrong = item.wrongCount;
      item.totalEmpty = item.emptyCount;
      trials.push(item);
    } else {
      homeworksOnly.push(item);
    }
  });

  // Include manual mock exams if not already in unifiedSubs
  (studentMockExams || []).forEach(m => {
    if (!m) return;
    const mId = String(m.id);
    if (unifiedSubs.some(u => String(u.id) === mId || String(u.submissionId) === mId)) return;
    
    let tD = m.totalCorrect ?? m.correctCount ?? 0;
    let tY = m.totalWrong ?? m.wrongCount ?? 0;
    let tB = m.totalEmpty ?? m.emptyCount ?? 0;
    if (tD === 0 && tY === 0 && tB === 0 && m.scores && typeof m.scores === 'object') {
      Object.values(m.scores).forEach(sc => {
        tD += Number(sc?.d || sc?.correct || 0);
        tY += Number(sc?.y || sc?.wrong || 0);
        tB += Number(sc?.b || sc?.empty || sc?.blank || 0);
      });
    }
    trials.push({
      id: m.id,
      title: m.title || 'Fiziki Deneme Sınavı',
      date: getTurkeyYMD(m.date || m.createdAt || m.submittedAt),
      totalNet: parseFloat(m.totalNet) || 0,
      sourceType: 'manual',
      approvalStatus: m.approvalStatus || (m.createdBy === 'student' ? 'pending' : 'approved'),
      scores: m.scores || {},
      totalCorrect: tD,
      totalWrong: tY,
      totalEmpty: tB,
      isTrial: true
    });
  });

  const seenTrialKeys = new Set();
  const uniqueTrials = [];
  trials.forEach(item => {
    const rawT = String(item.title || item.testTitle || '').toLowerCase().replace(/\s*\(tüm kitap görevi\)/gi, '').trim();
    const cleanT = rawT.replace(/[^a-z0-9ğüşıöç]/g, '');
    const dateStr = String(item.date || '').slice(0, 10);
    const scoreSig = `${item.correctCount || item.totalCorrect || 0}_${item.wrongCount || item.totalWrong || 0}_${item.totalNet || item.net || 0}`;
    const sig = `${cleanT}___${dateStr}___${scoreSig}`;
    
    const idKey = String(item.id || item.submissionId || '');
    const testIdKey = String(item.testId || item.realTestId || item.originalSubmissionId || '');

    if (idKey && seenTrialKeys.has(`id_${idKey}`)) return;
    if (testIdKey && seenTrialKeys.has(`tid_${testIdKey}`)) return;
    if (sig && seenTrialKeys.has(`sig_${sig}`)) return;

    if (idKey) seenTrialKeys.add(`id_${idKey}`);
    if (testIdKey) seenTrialKeys.add(`tid_${testIdKey}`);
    if (sig) seenTrialKeys.add(`sig_${sig}`);

    uniqueTrials.push(item);
  });

  const seenHwKeys = new Set();
  const uniqueHws = [];
  homeworksOnly.forEach(item => {
    const idKey = String(item.id || item.submissionId || '');
    if (idKey && seenHwKeys.has(idKey)) return;
    if (idKey) seenHwKeys.add(idKey);
    uniqueHws.push(item);
  });

  uniqueTrials.sort((a, b) => new Date(b.date) - new Date(a.date));
  uniqueHws.sort((a, b) => new Date(b.date) - new Date(a.date));

  return { generalTrialExams: uniqueTrials, otherHomeworkSubmissions: uniqueHws };
}

/**
 * Generates an immutable collision-free composite key for a book test:
 * [Normalized Book Title]___[Subject]___[Unit Number]___[Category + Number]
 */
export function createCompositeTestKey(bookTitle, subjectName, unitName, testName) {
  const norm = (str) => String(str || '')
    .toLocaleLowerCase('tr')
    .replace(/[^a-z0-9şğüçöı]/g, '')
    .trim();

  const b = norm(bookTitle);
  const s = norm(subjectName);
  const uMatch = String(unitName || '').match(/(\d+)/);
  const u = uMatch ? uMatch[1] : norm(unitName);
  
  const t = String(testName || '').toLocaleLowerCase('tr');
  let cat = 'test';
  let num = '';

  if (t.includes('ünite değerlendirme') || t.includes('ü. değ') || t.includes('ü.değ') || t.includes('ü değ') || t.includes('udeg') || t.includes('ünite deg')) {
    cat = 'udeg';
  } else if (t.includes('kavramları kavra') || t.includes('kavramlari kavra') || t.includes('kavramı kavra')) {
    cat = 'kavramlarikavra';
  } else if (t.includes('öğrendiğini kanıtla') || t.includes('ogrendigini kanitla')) {
    cat = 'ogrendiginikanitla';
  } else if (t.includes('becerini sergile') || t.includes('becerisergile')) {
    cat = 'becerinisergile';
  } else if (t.includes('kavratan')) {
    cat = 'kavratan';
  } else if (t.includes('bumerang')) {
    cat = 'bumerang';
  } else if (t.includes('beceri temelli') || t.includes('beceritemelli')) {
    cat = 'beceritemelli';
  } else if (t.includes('açık uçlu') || t.includes('acik uclu')) {
    cat = 'acikuclu';
  } else if (t.includes('etkinlik')) {
    cat = 'etkinlik';
  } else if (t.includes('yazılı') || t.includes('yazili')) {
    cat = 'yazili';
  } else if (t.includes('bağlam') || t.includes('baglam')) {
    cat = 'baglam';
  } else if (t.includes('yeni nesil') || t.includes('yeninesil') || t.includes('yn')) {
    cat = 'yeninesil';
  } else if (t.includes('paragraf')) {
    cat = 'paragraf';
  } else if (t.includes('problem')) {
    cat = 'problem';
  }

  const catRegexMap = [
    { cat: 'kavramlarikavra', re: /kavramlar[ıi]\s*kavra\s*0*(\d+)/i },
    { cat: 'ogrendiginikanitla', re: /öğrendiğin[ıi]\s*kan[ıi]tla\s*0*(\d+)/i },
    { cat: 'becerinisergile', re: /becerin[ıi]\s*sergile\s*0*(\d+)/i },
    { cat: 'acikuclu', re: /(?:açık\s*uçlu\s*etkinlik|açık\s*uçlu)\s*0*(\d+)/i },
    { cat: 'etkinlik', re: /etkinlik\s*0*(\d+)/i },
    { cat: 'kavratan', re: /kavratan\s*(?:test)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'bumerang', re: /bumerang\s*(?:test)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'beceritemelli', re: /beceri\s*temelli\s*(?:test)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'yazili', re: /yazıl[ıi]\s*[-_]?\s*0*(\d+)/i },
    { cat: 'baglam', re: /bağlam\s*(?:temelli)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'yeninesil', re: /yeni\s*nesil\s*[-_]?\s*0*(\d+)/i },
    { cat: 'udeg', re: /(?:ü\.?\s*değ\.?|ünite\s*değerlendirme)\s*0*(\d+)/i },
    { cat: 'paragraf', re: /paragraf\s*(?:test)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'problem', re: /problem\s*(?:test|sayfası)?\s*[-_]?\s*0*(\d+)/i },
    { cat: 'test', re: /test\s*[-_]?\s*0*(\d+)/i }
  ];

  for (const item of catRegexMap) {
    const m = t.match(item.re);
    if (m && m[1]) {
      num = String(Number(m[1]));
      if (item.cat !== 'test') cat = item.cat;
      break;
    }
  }

  if (!num) {
    const numMatch = t.match(/\d+/g);
    num = numMatch ? String(Number(numMatch[numMatch.length - 1])) : '';
  }

  if (!b && !s) return '';
  return `${b}___${s}___u${u}___${cat}_${num}`;
}

const submissionCompKeyCache = new WeakMap();

function storeSubmissionCompositeKey(s, value) {
  if (s && typeof s === 'object') {
    submissionCompKeyCache.set(s, value);
    if (Object.isExtensible(s)) {
      try {
        s._compKey = value;
      } catch {}
    }
  }
  return value;
}

export function getSubmissionCompositeKey(s) {
  if (!s) return '';
  if (typeof s === 'object') {
    const cached = submissionCompKeyCache.get(s);
    if (cached !== undefined) return cached;
  }
  if (s._compKey) return s._compKey;
  if (s.compositeKey) {
    return storeSubmissionCompositeKey(s, s.compositeKey);
  }
  const meta = (s.answers && Array.isArray(s.answers)) ? s.answers.find(a => a?.type === 'metadata') : (s.metadata || {});
  if (meta?.compositeKey) {
    return storeSubmissionCompositeKey(s, meta.compositeKey);
  }

  const rawTitle = String(s.title || s.testTitle || s.test_title || meta?.testTitle || '').trim();
  let book = String(s.bookTitle || s.bookName || meta?.bookTitle || meta?.bookName || '').trim();
  let subj = String(s.subject || s.subjectName || meta?.subjectName || meta?.subject || meta?.ders || '').trim();
  let unit = String(s.unitTopic || s.unit || s.unitName || s.topic || s.topicName || meta?.unitTopic || meta?.unit || meta?.topicName || meta?.topic || '').trim();
  let test = String(s.testName || meta?.testName || '').trim();

  let subStr = rawTitle;
  if (subStr.includes('—')) {
    const parts = subStr.split('—');
    if (!book) book = parts[0].trim();
    subStr = parts.slice(1).join('—').trim();
  }
  if (subStr.includes('›') || subStr.includes('>')) {
    const parts = subStr.split(/[›>]/);
    if (!subj) subj = parts[0].trim();
    subStr = parts.slice(1).join('›').trim();
  }
  const parenMatch = subStr.match(/\((.*?)\)/);
  if (parenMatch) {
    if (!test) test = parenMatch[1].trim();
    if (!unit) unit = subStr.replace(/\(.*?\)/, '').trim();
  } else if (!test) {
    test = subStr.trim();
  }

  const res = createCompositeTestKey(book, subj, unit, test);
  return storeSubmissionCompositeKey(s, res);
}

/**
 * Accurately checks if a submission matches a specific book test without falsely matching generic names or cross-subject tests.
 */
// Fast O(1) lookup cache for bookTests in isSubmissionMatchingBookTest
let _btLookupCache = null;
let _btLookupSource = null;

function getCachedBtLookupMap(bookTests) {
  if (!bookTests || bookTests.length === 0) return null;
  if (_btLookupSource === bookTests && _btLookupCache) return _btLookupCache;
  const map = new Map();
  for (let i = 0; i < bookTests.length; i++) {
    const bt = bookTests[i];
    if (!bt) continue;
    const btId = String(bt.id || '');
    if (btId) {
      map.set(btId, bt);
      const clean = btId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');
      if (clean && clean !== btId) map.set(clean, bt);
      const u = toUUID(btId);
      if (u) map.set(u, bt);
    }
  }
  _btLookupSource = bookTests;
  _btLookupCache = map;
  return map;
}

export function isSubmissionMatchingBookTest(s, targetTestOrId, bookTests = [], books = []) {
  if (!s || !targetTestOrId) return false;
  if (s.status === 'in_progress' || s.status === 'draft') return false;

  const targetObj = typeof targetTestOrId === 'object' ? targetTestOrId : null;
  const hasSpecificTest = Boolean(targetObj && (targetObj.testId || targetObj.bookTestId || targetObj.realTestId));

  let specIds = [];
  if (targetObj) {
    if (hasSpecificTest) {
      specIds = [
        targetObj.testId,
        targetObj.bookTestId,
        targetObj.realTestId
      ].filter(Boolean).map(String);
      const rawId = String(targetObj.id || '');
      if (rawId && !rawId.startsWith('hw_') && !rawId.startsWith('catchup_hw_') && (!targetObj.hwId || !rawId.includes(String(targetObj.hwId)))) {
        specIds.push(rawId);
      }
    } else {
      specIds = [
        targetObj.id,
        targetObj.hwId,
        targetObj.homeworkId
      ].filter(Boolean).map(String);
    }
  } else {
    specIds = [String(targetTestOrId)];
  }

  const specId = targetObj
    ? String(targetObj.testId || targetObj.bookTestId || targetObj.realTestId || targetObj.id || '')
    : String(targetTestOrId);
  const specClean = specId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');
  const specUuid = String(toUUID(specClean || specId) || '');

  let targetTest = targetObj;
  if (!targetTest && (bookTests || []).length > 0) {
    const btMap = getCachedBtLookupMap(bookTests);
    targetTest = btMap ? (btMap.get(specId) || btMap.get(specClean) || (specUuid ? btMap.get(specUuid) : null)) : null;
  }

  // Enrich targetTest with book metadata if needed
  if (targetTest && (!targetTest.subject || !targetTest.unit || !targetTest.bookTitle) && !targetTest._resolvedEnriched) {
    targetTest._resolvedEnriched = true;
    const sId = targetTest.subjectId || targetTest.subject_id;
    const tId = targetTest.topicId || targetTest.topic_id;
    const bId = targetTest.bookId || targetTest.book_id;
    const bookObj = (books || []).find(b => String(b.id) === String(bId) || (toUUID(b.id) && toUUID(b.id) === toUUID(bId)));
    if (bookObj) {
      if (!targetTest.bookTitle) targetTest.bookTitle = bookObj.title;
      let bookSubjects = bookObj.subjects || [];
      if (typeof bookSubjects === 'string') {
        try { bookSubjects = JSON.parse(bookSubjects); } catch {}
      }
      if (Array.isArray(bookSubjects)) {
        for (const subj of bookSubjects) {
          const isSubjMatch = sId && String(subj.id) === String(sId);
          let isTopicMatch = false;
          for (const top of (subj.topics || [])) {
            if ((tId && String(top.id) === String(tId)) || (top.tests || []).some(t => String(t.id) === specClean)) {
              if (!targetTest.unit) targetTest.unit = top.name;
              isTopicMatch = true;
              break;
            }
          }
          if (isSubjMatch || isTopicMatch) {
            if (!targetTest.subject) targetTest.subject = subj.name;
            break;
          }
        }
      }
    }
  }

  const cleanHelper = (str) => String(str || '')
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s*\(tüm kitap görevi\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 🛡️ 1. IDENTIFY SUBMISSION AND TEST IDs
  const sTestId = String(s.testId || s.test_id || '');
  const sClean = sTestId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');
  const sUuid = String(toUUID(sClean || sTestId) || '');

  const sRealTestId = String(s.realTestId || s.metadata?.realTestId || '');
  const sRealClean = sRealTestId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');

  const sBookTestId = String(s.bookTestId || s.metadata?.bookTestId || '');
  const sBookClean = sBookTestId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');

  // 🛡️ 2. AUTO-ENRICH SUBMISSION FROM bookTests IF NEEDED (Cached on submission for instant reuse)
  if (!s._resolvedEnrichment) {
    let sBookTitle = cleanHelper(s.bookTitle || s.metadata?.bookTitle || '');
    let sSubj = cleanHelper(s.subject || s.subjectName || s.metadata?.subject || s.metadata?.subjectName || s.lesson || '');
    let sUnitName = cleanHelper(s.unit || s.unitName || s.topic || s.topicName || s.unitTopic || s.metadata?.unit || s.metadata?.topic || s.metadata?.unitTopic || s.metadata?.topicName || '');
    let sTopicId = String(s.topicId || s.topic_id || s.metadata?.topicId || '');

    if ((!sUnitName || !sBookTitle) && (bookTests || []).length > 0) {
      const sIdToCheck = sTestId || sRealTestId || sBookTestId;
      if (sIdToCheck) {
        const btMap = getCachedBtLookupMap(bookTests);
        const sUuidToCheck = toUUID(sIdToCheck);
        const foundBt = btMap ? (btMap.get(sIdToCheck) || btMap.get(sClean) || (sUuidToCheck ? btMap.get(sUuidToCheck) : null)) : null;
        if (foundBt) {
          if (!sBookTitle && foundBt.bookTitle) sBookTitle = cleanHelper(foundBt.bookTitle);
          if (!sSubj && foundBt.subject) sSubj = cleanHelper(foundBt.subject);
          if (!sUnitName && (foundBt.unit || foundBt.unitName || foundBt.topicName)) {
            sUnitName = cleanHelper(foundBt.unit || foundBt.unitName || foundBt.topicName);
          }
          if (!sTopicId && (foundBt.topicId || foundBt.topic_id)) {
            sTopicId = String(foundBt.topicId || foundBt.topic_id);
          }
        }
      }
    }
    s._resolvedEnrichment = { sBookTitle, sSubj, sUnitName, sTopicId };
  }
  const { sBookTitle, sSubj, sUnitName, sTopicId } = s._resolvedEnrichment;

  // 🛡️ 3. STRICT BOOK ISOLATION
  const sBId = String(s.bookId || s.metadata?.bookId || '');
  const tBId = String(targetTest?.bookId || targetTest?.book_id || '');
  if (sBId && tBId) {
    const sBUuid = toUUID(sBId);
    const tBUuid = toUUID(tBId);
    if (sBId !== tBId && (!sBUuid || !tBUuid || sBUuid !== tBUuid)) {
      return false; // Submissions belonging to a different book can NEVER match!
    }
  }

  const tBookTitle = cleanHelper(targetTest?.bookTitle || targetTest?.bookName || '');
  if (sBookTitle && tBookTitle && sBookTitle.length >= 3 && tBookTitle.length >= 3) {
    const normSB = sBookTitle.replace(/[^a-z0-9]/g, '');
    const normTB = tBookTitle.replace(/[^a-z0-9]/g, '');
    const isBookMatch = normTB.includes(normSB) || normSB.includes(normTB);
    if (!isBookMatch) {
      return false; // Conflicting book titles can NEVER match!
    }
  }

  // 🛡️ 4. STRICT SUBJECT ISOLATION
  const tSubj = cleanHelper(targetTest?.subject || targetTest?.subjectName || targetTest?.parentSubjectName || targetTest?.ders || '');
  if (sSubj && tSubj) {
    const normS = sSubj.replace(/[^a-z0-9]/g, '');
    const normT = tSubj.replace(/[^a-z0-9]/g, '');
    const isCrossConflict =
      (normT.includes('turk') && (normS.includes('mat') || normS.includes('fen') || normS.includes('sos'))) ||
      (normT.includes('mat') && (normS.includes('turk') || normS.includes('fen') || normS.includes('sos'))) ||
      (normT.includes('fen') && (normS.includes('turk') || normS.includes('mat') || normS.includes('sos'))) ||
      (normT.includes('sos') && (normS.includes('turk') || normS.includes('mat') || normS.includes('fen'))) ||
      (normT.includes('ing') && (normS.includes('turk') || normS.includes('mat') || normS.includes('fen') || normS.includes('sos'))) ||
      (normT.includes('din') && (normS.includes('turk') || normS.includes('mat') || normS.includes('fen') || normS.includes('sos')));
    if (isCrossConflict) return false;
  }

  // 🛡️ 5. STRICT TOPIC / UNIT ISOLATION
  const tTopicId = String(targetTest?.topicId || targetTest?.topic_id || '');
  if (sTopicId && tTopicId && sTopicId !== tTopicId) {
    const sTopUuid = toUUID(sTopicId);
    const tTopUuid = toUUID(tTopicId);
    if (!sTopUuid || !tTopUuid || sTopUuid !== tTopUuid) {
      return false; // Different topic IDs can NEVER match!
    }
  }

  const tUnitName = cleanHelper(targetTest?.unit || targetTest?.unitName || targetTest?.topic || targetTest?.topicName || targetTest?.unitTopic || '');

  const tUnitNum = tUnitName.match(/(\d+)\.\s*(tema|ünite)/i)?.[1] || tUnitName.match(/(tema|ünite)\s*(\d+)/i)?.[2] || tUnitName.match(/(\d+)/)?.[1];
  const sUnitNum = sUnitName.match(/(\d+)\.\s*(tema|ünite)/i)?.[1] || sUnitName.match(/(tema|ünite)\s*(\d+)/i)?.[2] || sUnitName.match(/(\d+)/)?.[1];
  if (tUnitNum && sUnitNum && tUnitNum !== sUnitNum) {
    return false; // Different unit/theme numbers (e.g. 1. Tema vs 2. Tema) can NEVER match!
  }

  // STRICT CATEGORY ISOLATION (prevent Kavramları Kavra from matching Öğrendiğini Kanıtla or Açık Uçlu)
  const getCategoryOf = (str) => {
    const strLower = String(str || '').toLocaleLowerCase('tr');
    if (strLower.includes('kavramları kavra') || strLower.includes('kavramlari kavra') || strLower.includes('kavramı kavra')) return 'kavramlarikavra';
    if (strLower.includes('öğrendiğini kanıtla') || strLower.includes('ogrendigini kanitla')) return 'ogrendiginikanitla';
    if (strLower.includes('becerini sergile') || strLower.includes('becerisergile')) return 'becerinisergile';
    if (strLower.includes('açık uçlu') || strLower.includes('acik uclu')) return 'acikuclu';
    if (strLower.includes('etkinlik')) return 'etkinlik';
    if (strLower.includes('kavratan')) return 'kavratan';
    if (strLower.includes('bumerang')) return 'bumerang';
    if (strLower.includes('beceri temelli')) return 'beceritemelli';
    if (strLower.includes('yazılı') || strLower.includes('yazili')) return 'yazili';
    if (strLower.includes('bağlam') || strLower.includes('baglam')) return 'baglam';
    if (strLower.includes('yeni nesil') || strLower.includes('yeninesil')) return 'yeninesil';
    return null;
  };

  const tCatCheck = getCategoryOf(targetTest?.name || targetTest?.title || '');
  const sCatCheck = getCategoryOf(s.title || s.testTitle || s.test_title || s.testName || '');
  if (tCatCheck && sCatCheck && tCatCheck !== sCatCheck) {
    return false; // Two different explicit categories can NEVER cross-match!
  }


  // ⚡ FAST PATH: Direct ID Matching
  const isDirectIdMatch = specIds.some(spId => {
    if (!spId || spId === 'undefined' || spId === 'null') return false;
    const spClean = spId.replace(/^q_/, '').replace(/^bt_/, '').replace(/^tbt_/, '');
    if (spClean.length < 3) return false;
    const spUuid = String(toUUID(spClean || spId) || '');
    const spRawUuid = String(toUUID(spId) || '');

    return (sTestId && (sTestId === spId || sClean === spClean || (spUuid && sUuid === spUuid) || (spRawUuid && sUuid === spRawUuid))) ||
           (sRealTestId && (sRealTestId === spId || sRealClean === spClean || (spUuid && toUUID(sRealClean) === spUuid) || (spRawUuid && toUUID(sRealTestId) === spRawUuid))) ||
           (sBookTestId && (sBookTestId === spId || sBookClean === spClean || (spUuid && toUUID(sBookClean) === spUuid) || (spRawUuid && toUUID(sBookTestId) === spRawUuid))) ||
           (s.metadata?.testId && (String(s.metadata.testId) === spId || toUUID(s.metadata.testId) === spRawUuid)) ||
           (s.metadata?.realTestId && (String(s.metadata.realTestId) === spId || toUUID(s.metadata.realTestId) === spRawUuid)) ||
           (s.metadata?.bookTestId && (String(s.metadata.bookTestId) === spId || toUUID(s.metadata.bookTestId) === spRawUuid)) ||
           (Array.isArray(s.bookTestIds) && s.bookTestIds.some(id => String(id) === spId || (spRawUuid && toUUID(id) === spRawUuid))) ||
           (Array.isArray(s.tests) && s.tests.some(id => String(id) === spId || (spRawUuid && toUUID(id) === spRawUuid)));
  });

  if (isDirectIdMatch) {
    // If ID is short or generic, enforce topic/unit consistency to prevent cross-topic collisions
    const isShortOrGenericId = specClean.length < 12 || /^(test|bt|tbt)?_?\d+$/i.test(specClean);
    if (isShortOrGenericId) {
      if (tUnitNum && sUnitNum && tUnitNum !== sUnitNum) return false;
      if (sTopicId && tTopicId && sTopicId !== tTopicId) return false;
      if (sUnitName && tUnitName) {
        const normSU = sUnitName.replace(/[^a-z0-9]/g, '');
        const normTU = tUnitName.replace(/[^a-z0-9]/g, '');
        if (normSU && normTU && !normTU.includes(normSU) && !normTU.includes(normTU)) {
          return false;
        }
      }
    }
    return true;
  }

  // 🛡️ 6. COMPOSITE SIGNATURE MATCHING (Pillar 1: Guaranteed Cross-Disciplinary Safety)
  if (targetTest) {
    const tBookTitleVal = targetTest.bookTitle || '';
    const tSubjName = targetTest.subject || targetTest.subjectName || targetTest.parentSubjectName || '';
    const tUnitNameVal = targetTest.unit || targetTest.unitName || targetTest.unitTopic || targetTest.topicName || '';
    const tTestName = targetTest.name || targetTest.title || targetTest.testName || '';

    if (tBookTitleVal && tSubjName && tTestName) {
      const targetSig = createCompositeTestKey(tBookTitleVal, tSubjName, tUnitNameVal, tTestName);
      const subSig = getSubmissionCompositeKey(s);
      if (targetSig && subSig && targetSig === subSig) {
        return true;
      }
    }
  }

  // 🛡️ 7. STRING / NAME MATCHING WITH RIGOROUS TOPIC ISOLATION
  const tName = cleanHelper(targetTest?.name || targetTest?.testName || targetTest?.title || '');
  if (!tName || tName.length < 2) return false;

  const rawSTitle = String(s.title || s.testTitle || s.test_title || s.metadata?.testTitle || s.testName || '').trim();
  // If clean title matches exact clean target test name, match immediately (preserving unit safety)
  if (cleanHelper(rawSTitle) === cleanHelper(tName)) {
    if (tUnitNum && sUnitNum && tUnitNum !== sUnitNum) return false;
    return true;
  }

  let subStr = rawSTitle;
  if (subStr.includes('—')) subStr = subStr.split('—').slice(1).join('—').trim();
  if (subStr.includes('›') || subStr.includes('>')) subStr = subStr.split(/[›>]/).slice(1).join('›').trim();
  const parenMatch = subStr.match(/\((.*?)\)/);
  const subTest = parenMatch ? parenMatch[1].trim() : subStr.trim();
  const normSubTest = cleanHelper(subTest);
  if (!normSubTest || normSubTest.length < 2) return false;

  const cleanTName = tName.replace(/^.*?—\s*/, '').replace(/^.*?[›>]\s*/, '').trim();
  const normOnlyChars = (str) => cleanHelper(str).replace(/[^a-z0-9ğüşıöç]/g, '');
  const normSubChars = normOnlyChars(normSubTest);
  const normTChars = normOnlyChars(cleanTName);

  // Check if test name has a recurring pattern across topics/units or ends with a number
  const isPatternTest = /^(kavratan|bumerang|beceritemelli|etkinlik|yazili|baglam|test|yeninesil|udeg|unite|unitedegerlendirme|problemsayfasi|paragraftesti|kazanimtesti|degerlendirmetesti|sorubankasi|yapraksoru|denemesinavi|konutesti)/i.test(normTChars) ||
                        /\d+$/.test(normTChars);

  if (isPatternTest) {
    // For pattern tests, book MUST match and topic/unit MUST match!
    const isBookOk = (tBookTitle && sBookTitle && (tBookTitle.includes(sBookTitle) || sBookTitle.includes(tBookTitle))) ||
                     (tBId && sBId && (tBId === sBId || toUUID(tBId) === toUUID(sBId)));
    if (!isBookOk && (tBookTitle || sBookTitle || tBId || sBId)) return false;

    // Subject must match
    if (tSubj && sSubj) {
      const normS = sSubj.replace(/[^a-z0-9]/g, '');
      const normT = tSubj.replace(/[^a-z0-9]/g, '');
      if (normT && normS && !normT.includes(normS) && !normS.includes(normT)) return false;
    }

    // Topic / Unit MUST match
    if (tUnitNum && sUnitNum) {
      if (tUnitNum !== sUnitNum) return false;
    } else if (tUnitName && sUnitName) {
      const normTU = tUnitName.replace(/[^a-z0-9]/g, '');
      const normSU = sUnitName.replace(/[^a-z0-9]/g, '');
      if (normTU && normSU && !normTU.includes(normSU) && !normSU.includes(normTU)) return false;
    } else {
      // If one has unit/topic and the other doesn't, NEVER blindly match a pattern test!
      if (tUnitName || sUnitName || tUnitNum || sUnitNum) return false;
    }
  }

  // Exact match between normalized test names
  if (normSubChars === normTChars && normTChars.length >= 2) {
    if (tUnitNum && sUnitNum && tUnitNum !== sUnitNum) return false;
    if ((tUnitNum || sUnitNum || isPatternTest) && (!tUnitNum || !sUnitNum || tUnitNum !== sUnitNum)) return false;
    return true;
  }

  const subNums = (normSubTest.match(/\d+/g) || []).join('-');
  const targetNums = (cleanTName.match(/\d+/g) || []).join('-');
  if (subNums && targetNums && subNums !== targetNums) {
    return false;
  }
  if ((subNums && !targetNums) || (!subNums && targetNums)) {
    return false;
  }

  if (normSubTest === cleanTName) {
    if (tUnitNum && sUnitNum && tUnitNum !== sUnitNum) return false;
    if ((tUnitNum || sUnitNum || isPatternTest) && (!tUnitNum || !sUnitNum || tUnitNum !== sUnitNum)) return false;
    return true;
  }

  return false;
}


/**
 * Sorts a book's tests in canonical curriculum/book order:
 * subject order -> topic order -> canonical embedded test index -> explicit orderIndex/order -> Turkish numeric name sort.
 */
export function sortBookTestsInOrder(tests = [], book = null) {
  if (!Array.isArray(tests) || tests.length <= 1) return Array.isArray(tests) ? [...tests] : [];

  const rawSubs = Array.isArray(book?.subjects) && book.subjects.length > 0
    ? book.subjects
    : (Array.isArray(book?.raw_data?.subjects) ? book.raw_data.subjects : []);
  const cleanSubs = rawSubs.filter((s) => s && s.__meta !== true && s.id !== '__book_meta__');

  const subjRankMap = new Map();
  const topicRankMap = new Map();
  const testRankMap = new Map();

  const registerTestRank = (scopeKey, t, idx) => {
    if (!t) return;
    const tId = String(t.id || '');
    const tClean = tId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    const tName = String(t.name || t.title || '').trim().toLowerCase();
    if (tId) testRankMap.set(`${scopeKey}:::${tId}`, idx);
    if (tClean) testRankMap.set(`${scopeKey}:::${tClean}`, idx);
    if (tName) testRankMap.set(`${scopeKey}:::name:${tName}`, idx);
  };

  cleanSubs.forEach((s, sIdx) => {
    const sId = String(s.id || '');
    if (sId) subjRankMap.set(sId, sIdx);
    const sName = String(s.name || '').trim().toLowerCase();
    if (sName) subjRankMap.set(`name:${sName}`, sIdx);

    (s.tests || []).forEach((ct, cIdx) => {
      registerTestRank(`s:${sId}`, ct, cIdx);
    });

    (s.topics || []).forEach((tp, tIdx) => {
      if (!tp) return;
      const tpId = String(tp.id || '');
      const tpOrder = typeof tp.order === 'number' ? tp.order : tIdx;
      if (tpId) topicRankMap.set(tpId, tpOrder);
      const tpName = String(tp.name || '').trim().toLowerCase();
      if (tpName) topicRankMap.set(`name:${tpName}`, tpOrder);

      (tp.tests || []).forEach((ct, cIdx) => {
        registerTestRank(`t:${tpId}`, ct, cIdx);
        registerTestRank(`s:${sId}`, ct, tIdx * 1000 + cIdx);
      });
    });
  });

  const getSubjRank = (t) => {
    const sId = String(t?.subjectId || t?.subject_id || '');
    if (sId && subjRankMap.has(sId)) return subjRankMap.get(sId);
    const sName = String(t?.subject || t?.subjectName || '').trim().toLowerCase();
    if (sName && subjRankMap.has(`name:${sName}`)) return subjRankMap.get(`name:${sName}`);
    return 999999;
  };

  const getTopicRank = (t) => {
    const tpId = String(t?.topicId || t?.topic_id || '');
    if (tpId && topicRankMap.has(tpId)) return topicRankMap.get(tpId);
    const tpName = String(t?.unit || t?.unitName || t?.topic || t?.topicName || '').trim().toLowerCase();
    if (tpName && topicRankMap.has(`name:${tpName}`)) return topicRankMap.get(`name:${tpName}`);
    return 999999;
  };

  const getTestRank = (t) => {
    const tpId = String(t?.topicId || t?.topic_id || '');
    const sId = String(t?.subjectId || t?.subject_id || '');
    const tId = String(t?.id || '');
    const tClean = tId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    const tName = String(t?.name || t?.title || '').trim().toLowerCase();

    for (const scope of [`t:${tpId}`, `s:${sId}`]) {
      if (tId && testRankMap.has(`${scope}:::${tId}`)) return testRankMap.get(`${scope}:::${tId}`);
      if (tClean && testRankMap.has(`${scope}:::${tClean}`)) return testRankMap.get(`${scope}:::${tClean}`);
      if (tName && testRankMap.has(`${scope}:::name:${tName}`)) return testRankMap.get(`${scope}:::name:${tName}`);
    }
    if (typeof t?.test_order === 'number') return t.test_order;
    if (typeof t?.orderIndex === 'number') return t.orderIndex;
    if (typeof t?.order === 'number') return t.order;
    return 999999;
  };

  return [...tests].sort((a, b) => {
    const srA = getSubjRank(a);
    const srB = getSubjRank(b);
    if (srA !== srB) return srA - srB;

    const trA = getTopicRank(a);
    const trB = getTopicRank(b);
    if (trA !== trB) return trA - trB;

    const rA = getTestRank(a);
    const rB = getTestRank(b);
    if (rA !== rB) return rA - rB;

    return String(a?.name || a?.title || '').localeCompare(
      String(b?.name || b?.title || ''),
      'tr',
      { numeric: true, sensitivity: 'base' }
    );
  });
}

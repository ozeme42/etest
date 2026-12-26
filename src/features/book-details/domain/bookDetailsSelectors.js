import { toUUID, legacyHexUUID } from '../../../services/supabaseService';
import { isDeletedItem } from '../../../services/unifiedResultAdapter';
import {
  isHomeworkForStudent,
  createCompositeTestKey,
  getSubmissionCompositeKey
} from '../../../utils/testResolver';

export const BOOK_REASON_DEFS = [
  { key: '⚡ İşlem Hatası', label: 'İşlem Hatası', color: '#d97706' },
  { key: '⚠️ Dikkat Kaybı', label: 'Dikkat Kaybı / Yanlış Okuma', color: '#e11d48' },
  { key: '📖 Formül / Bilgi', label: 'Formül / Bilgi Eksikliği', color: '#0284c7' },
  { key: '🧠 Konu Eksiği', label: 'Konu Eksiği Var', color: '#7c3aed' },
  { key: '⏱️ Zaman Yetmedi', label: 'Zaman Yetmedi', color: '#db2777' }
];

const normClean = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç]/g, '')
    .trim();

export function normalizeBookReason(r) {
  if (!r || typeof r !== 'string') return null;
  const str = r.toLowerCase().trim();
  if (str.includes('işlem') || str.includes('islem') || str.includes('hesap')) {
    return '⚡ İşlem Hatası';
  }
  if (str.includes('dikkat') || str.includes('okuma') || str.includes('yanlış okuma')) {
    return '⚠️ Dikkat Kaybı';
  }
  if (str.includes('formül') || str.includes('formul') || str.includes('bilgi') || str.includes('unutul')) {
    return '📖 Formül / Bilgi';
  }
  if (
    str.includes('konu') ||
    str.includes('anlamadım') ||
    str.includes('kavram') ||
    str.includes('tarz')
  ) {
    return '🧠 Konu Eksiği';
  }
  if (
    str.includes('zaman') ||
    str.includes('süre') ||
    str.includes('sure') ||
    str.includes('yetmedi') ||
    str.includes('yetiş')
  ) {
    return '⏱️ Zaman Yetmedi';
  }
  return null;
}

export function buildAllStudentIds(targetStudent, users = []) {
  const ids = new Set();
  if (!targetStudent) return ids;

  const addId = (val) => {
    if (!val) return;
    const sVal = String(val).trim();
    ids.add(sVal);
    const uv = toUUID(sVal);
    if (uv) ids.add(uv);
  };

  addId(targetStudent.id);
  addId(targetStudent.student_id);
  addId(targetStudent.studentId);
  addId(targetStudent.uuid);

  const sName = String(targetStudent.name || '').trim().toLowerCase();
  const sEmail = String(targetStudent.email || '').trim().toLowerCase();

  (users || []).forEach((u) => {
    const uName = String(u.name || '').trim().toLowerCase();
    const uEmail = String(u.email || '').trim().toLowerCase();
    const isNameMatch = sName && uName && sName === uName;
    const isEmailMatch =
      sEmail && uEmail && (sEmail === uEmail || sEmail.split('@')[0] === uEmail.split('@')[0]);
    if (isNameMatch || isEmailMatch) {
      addId(u.id);
      addId(u.student_id);
      addId(u.studentId);
    }
  });

  return ids;
}

export function computeBookAssignmentData({
  homeworks = [],
  bookId,
  targetStudent,
  bookTests = [],
  curData,
  book,
  allStudentIds,
  isTeacherViewing,
  currentUser
}) {
  const ids = new Set();
  let targetDueDate = null;

  const bIdStr = String(bookId || '');
  const bUuidStr = toUUID(bIdStr);
  const thisBookTestIdsSet = new Set();

  (bookTests || []).forEach((bt) => {
    const btBId = String(bt.bookId || bt.book_id || '');
    if (
      btBId === bIdStr ||
      (bUuidStr && btBId === bUuidStr) ||
      (toUUID(btBId) && toUUID(btBId) === bUuidStr)
    ) {
      thisBookTestIdsSet.add(String(bt.id));
      const cl = String(bt.id).replace(/^bt_|^tbt_|^q_/, '');
      thisBookTestIdsSet.add(cl);
      const u = toUUID(cl || bt.id);
      if (u) thisBookTestIdsSet.add(String(u));
    }
  });

  const bookAssignments = (homeworks || []).filter((hw) => {
    if (!hw || hw.isExamBook || hw.bookType === 'exam') return false;
    const raw = hw.raw_data || {};
    const hwBId = String(hw.bookId || raw.bookId || '');
    const isMatchBook =
      (hwBId &&
        (hwBId === bIdStr ||
          (bUuidStr && hwBId === bUuidStr) ||
          (toUUID(hwBId) && toUUID(hwBId) === bUuidStr))) ||
      (book &&
        hw.title &&
        (hw.title.toLowerCase().includes(String(book.title).toLowerCase().trim()) ||
          String(book.title)
            .toLowerCase()
            .trim()
            .includes(hw.title.replace(/\s*\(Tüm Kitap Görevi\)/gi, '').toLowerCase().trim()))) ||
      (Array.isArray(hw.tests) &&
        hw.tests.length > 0 &&
        hw.tests.some((tid) => {
          const strTid = String(tid);
          const clTid = strTid.replace(/^bt_|^tbt_|^q_/, '');
          return thisBookTestIdsSet.has(strTid) || thisBookTestIdsSet.has(clTid);
        }));
    if (!isMatchBook) return false;
    return isHomeworkForStudent(hw, targetStudent, curData?.grades);
  });

  let isSelfAdded = false;
  let isEntireBookAssigned = false;

  const isOwner =
    (book?.studentId && allStudentIds.has(String(book.studentId))) ||
    (book?.userId && allStudentIds.has(String(book.userId))) ||
    (book?.createdBy && allStudentIds.has(String(book.createdBy)));
  const isDirectAssigned =
    (Array.isArray(book?.assignedStudents) &&
      book.assignedStudents.some((sid) => allStudentIds.has(String(sid)))) ||
    (Array.isArray(book?.targetIds) && book.targetIds.some((tid) => allStudentIds.has(String(tid))));

  if (isOwner) isSelfAdded = true;

  bookAssignments.forEach((hw) => {
    const isAllBookHw =
      hw.title && (hw.title.includes('(Tüm Kitap Görevi)') || hw.title.includes('(Tüm Kitap)'));
    if (hw.title && hw.title.includes('(Kendi Eklediğim)')) {
      isSelfAdded = true;
      isEntireBookAssigned = true;
    }
    if (isAllBookHw) isEntireBookAssigned = true;

    const hasTestDueDates =
      hw.testDueDates &&
      typeof hw.testDueDates === 'object' &&
      Object.keys(hw.testDueDates).length > 0;

    if (hasTestDueDates) {
      Object.entries(hw.testDueDates).forEach(([tId, dStr]) => {
        if (dStr && String(dStr).trim() !== '') {
          ids.add(String(tId));
          const cl = String(tId).replace(/^bt_/, '').replace(/^q_/, '');
          ids.add(cl);
          const uv = toUUID(tId);
          if (uv) ids.add(uv);
        }
      });
    } else if (Array.isArray(hw.tests) && hw.tests.length > 0) {
      hw.tests.forEach((tId) => {
        ids.add(String(tId));
        const cl = String(tId).replace(/^bt_/, '').replace(/^q_/, '');
        ids.add(cl);
        const uv = toUUID(tId);
        if (uv) ids.add(uv);
      });
    } else if (isAllBookHw) {
      isEntireBookAssigned = true;
    }

    if (hw.dueDate) {
      const dueDate = new Date(hw.dueDate);
      if (!targetDueDate || dueDate > targetDueDate) targetDueDate = dueDate;
    }
  });

  if (isEntireBookAssigned || isSelfAdded) {
    const bLegUuid = legacyHexUUID(bookId);
    (bookTests || []).forEach((bt) => {
      const btBId = String(bt.bookId || bt.book_id || '');
      if (
        btBId === String(bookId) ||
        (toUUID(btBId) && toUUID(btBId) === toUUID(bookId)) ||
        (bLegUuid && btBId === bLegUuid)
      ) {
        ids.add(String(bt.id));
        const cl = String(bt.id).replace(/^bt_/, '').replace(/^q_/, '');
        ids.add(cl);
        const uv = toUUID(bt.id);
        if (uv) ids.add(uv);
      }
    });
  }

  let remainingDays = null;
  if (targetDueDate) {
    remainingDays = Math.max(0, Math.ceil((targetDueDate.getTime() - Date.now()) / 86400000));
  }

  const hasAccess =
    isTeacherViewing ||
    currentUser?.role !== 'student' ||
    isSelfAdded ||
    isOwner ||
    isDirectAssigned ||
    bookAssignments.length > 0;

  return {
    ids,
    targetDueDate,
    remainingDays,
    isSelfAdded,
    isEntireBookAssigned,
    bookAssignments,
    hasAccess
  };
}

export function computeSubjectProgress({
  book,
  bookTests = [],
  bookData,
  submissions = [],
  targetStudent,
  homeworks = [],
  allStudentIds,
  isTeacherViewing,
  currentUser,
  curData
}) {
  if (!book) return [];

  const rawSubjects = (
    book.subjects && book.subjects.length > 0 ? book.subjects : book.raw_data?.subjects || []
  ).filter(
    (s) => s && s.id !== '__book_meta__' && !s.__meta && (s.name || (s.topics && s.topics.length > 0))
  );

  const bId = String(book.id || '');
  const bUuid = String(toUUID(book.id) || '');
  const bLegacyUuid = String(legacyHexUUID(book.id) || '');
  const bTitle = String(book.title || '').toLowerCase().trim();
  const assignedTestIds = bookData.ids;

  const allStudentSubs = (submissions || []).filter((s) => {
    if (!s || isDeletedItem(s)) return false;
    const sStdId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
    const isMatchStudent =
      allStudentIds.has(sStdId) || (toUUID(sStdId) && allStudentIds.has(toUUID(sStdId)));
    if (!isMatchStudent || s.status === 'in_progress' || s.status === 'draft') return false;
    if (
      s.isManual &&
      (s.approvalStatus === 'pending' ||
        s.approvalStatus === 'rejected' ||
        s.isApproved === false ||
        s.status === 'pending_approval' ||
        s.status === 'rejected')
    ) {
      return false;
    }
    return true;
  });

  (homeworks || []).forEach((hw) => {
    const hwSubs = hw.submissions || hw.raw_data?.submissions || [];
    hwSubs.forEach((sub) => {
      if (!sub || isDeletedItem(sub)) return;
      const sStdId = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
      const isMatchStudent =
        allStudentIds.has(sStdId) || (toUUID(sStdId) && allStudentIds.has(toUUID(sStdId)));
      if (isMatchStudent && sub.status !== 'in_progress' && sub.status !== 'draft') {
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
        if (
          !allStudentSubs.some(
            (x) =>
              (x.id && x.id === sub.id) ||
              (x.test_id && (x.test_id === sub.testId || x.test_id === sub.bookTestId))
          )
        ) {
          allStudentSubs.push(sub);
        }
      }
    });
  });

  const testsInBook = (bookTests || []).filter((bt) => {
    const btBId = String(bt.bookId || bt.book_id || '');
    return (
      btBId === bId ||
      (bUuid && btBId === bUuid) ||
      (bLegacyUuid && btBId === bLegacyUuid) ||
      (toUUID(btBId) && toUUID(btBId) === bUuid)
    );
  });

  const thisBookTestIdsSet = new Set();
  const globalTestIdToBookId = new Map();
  (bookTests || []).forEach((bt) => {
    if (!bt) return;
    const btBId = String(bt.bookId || bt.book_id || '');
    const btId = String(bt.id || '');
    if (!btId) return;
    const btClean = btId.replace(/^bt_|^tbt_|^q_/, '');
    const btUuid = toUUID(btId);
    globalTestIdToBookId.set(btId, btBId);
    if (btClean) globalTestIdToBookId.set(btClean, btBId);
    if (btUuid) globalTestIdToBookId.set(String(btUuid), btBId);
    if (btBId === bId || (bUuid && btBId === bUuid) || (bLegacyUuid && btBId === bLegacyUuid) || (toUUID(btBId) && toUUID(btBId) === bUuid)) {
      thisBookTestIdsSet.add(btId);
      if (btClean) thisBookTestIdsSet.add(btClean);
      if (btUuid) thisBookTestIdsSet.add(String(btUuid));
    }
  });

  const bookSubjectNorms = new Set(
    rawSubjects.map((rs) => normClean(rs?.name)).filter((n) => n && n.length >= 3)
  );

  const bookSubs = allStudentSubs.filter((s) => {
    const meta =
      (s.answers && Array.isArray(s.answers)
        ? s.answers.find((a) => a?.type === 'metadata')
        : null) || s.metadata || {};
    const sBId = String(s.bookId || s.book_id || meta?.bookId || s.metadata?.bookId || '');
    const sBUuid = toUUID(sBId);
    if (sBId && sBId !== bId && (!sBUuid || sBUuid !== bUuid)) return false;

    // Extract title prefix book name (e.g. "Other Book — Subject › Unit (Test-2)")
    const rawTitleStr = String(s.title || meta?.testTitle || s.metadata?.testTitle || '');
    const dashPrefix = rawTitleStr.includes('—') ? rawTitleStr.split('—')[0].trim() : '';
    const sBTitle = normClean(s.bookTitle || meta?.bookTitle || s.metadata?.bookTitle || dashPrefix || '');
    const normBookTitle = normClean(bTitle);
    if (sBTitle && normBookTitle && sBTitle.length >= 3 && normBookTitle.length >= 3) {
      if (!normBookTitle.includes(sBTitle) && !sBTitle.includes(normBookTitle)) return false;
    }

    // Never leak a submission whose testId explicitly belongs to a different tracked book
    const sTestCandidates = [s.testId, s.test_id, s.bookTestId, s.realTestId, meta?.bookTestId, meta?.realTestId, s.metadata?.bookTestId, s.metadata?.realTestId].filter(Boolean);
    const belongsToThisBookById = sTestCandidates.some((cid) => {
      const cs = String(cid);
      const cc = cs.replace(/^bt_|^tbt_|^q_/, '');
      const cu = toUUID(cs);
      return thisBookTestIdsSet.has(cs) || (cc && thisBookTestIdsSet.has(cc)) || (cu && thisBookTestIdsSet.has(String(cu)));
    });
    if (!belongsToThisBookById) {
      const belongsToOtherBook = sTestCandidates.some((cid) => {
        const cs = String(cid);
        const cc = cs.replace(/^bt_|^tbt_|^q_/, '');
        const cu = toUUID(cs);
        const owner = globalTestIdToBookId.get(cs) || (cc ? globalTestIdToBookId.get(cc) : null) || (cu ? globalTestIdToBookId.get(String(cu)) : null);
        return owner && owner !== bId && (!bUuid || toUUID(owner) !== bUuid);
      });
      if (belongsToOtherBook) return false;
    }

    // Reject submissions explicitly belonging to a different subject on single/known-subject books
    const sSubj = normClean(s.subject || s.subjectName || meta?.subjectName || meta?.subject || s.metadata?.subjectName || '');
    if (sSubj && sSubj.length >= 3 && bookSubjectNorms.size > 0 && !belongsToThisBookById) {
      const matchesAnySubj = Array.from(bookSubjectNorms).some((bs) => bs.includes(sSubj) || sSubj.includes(bs) || (bs.slice(0, 4) && bs.slice(0, 4) === sSubj.slice(0, 4)));
      if (!matchesAnySubj) return false;
    }

    const isMatBook = normBookTitle.includes('matematik') || normBookTitle.includes('mat');
    if (isMatBook && sSubj && sSubj.length >= 3 && !sSubj.includes('mat')) return false;
    return true;
  });

  const unmatchedSubs = new Set(bookSubs);
  const solvedSubsMap = new Map();

  bookSubs.forEach((s) => {
    const score = Number(
      s.score || s.computedScore || s.correct_count || s.correctCount || s.correct || 0
    );
    const compKey = getSubmissionCompositeKey(s);
    if (compKey) {
      const existing = solvedSubsMap.get(compKey);
      const exScore = Number(
        existing?.score ||
          existing?.computedScore ||
          existing?.correct_count ||
          existing?.correctCount ||
          existing?.correct ||
          0
      );
      if (!existing || score >= exScore) solvedSubsMap.set(compKey, s);
    }

    const sTopicId = String(s.topicId || s.topic_id || s.metadata?.topicId || '').trim();
    const sTopicName = normClean(
      s.unitTopic ||
        s.unit ||
        s.unitName ||
        s.topic ||
        s.topicName ||
        s.metadata?.unitTopic ||
        s.metadata?.topicName ||
        ''
    );
    const sTopicNum = sTopicName.match(/(\d+)/)?.[1] || '';

    const matchIds = [
      s.testId,
      s.test_id,
      s.bookTestId,
      s.realTestId,
      s.metadata?.testId,
      s.metadata?.bookTestId,
      s.metadata?.realTestId,
      ...(Array.isArray(s.bookTestIds) ? s.bookTestIds : [])
    ];

    matchIds.forEach((id) => {
      if (!id) return;
      const strId = String(id);
      const cleanId = strId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      if (sTopicId) {
        solvedSubsMap.set(`top_${sTopicId}:::${strId}`, s);
        solvedSubsMap.set(`top_${sTopicId}:::${cleanId}`, s);
      }
      if (sTopicName) {
        solvedSubsMap.set(`top_${sTopicName}:::${strId}`, s);
        solvedSubsMap.set(`top_${sTopicName}:::${cleanId}`, s);
      }
      if (sTopicNum) {
        solvedSubsMap.set(`u${sTopicNum}:::${strId}`, s);
        solvedSubsMap.set(`u${sTopicNum}:::${cleanId}`, s);
      }
      const existing = solvedSubsMap.get(strId);
      const exScore = Number(
        existing?.score ||
          existing?.computedScore ||
          existing?.correct_count ||
          existing?.correctCount ||
          existing?.correct ||
          0
      );
      if (!existing || score >= exScore) {
        solvedSubsMap.set(strId, s);
        if (cleanId && cleanId !== strId) solvedSubsMap.set(cleanId, s);
        const u = toUUID(strId);
        if (u) solvedSubsMap.set(u, s);
      }
    });
  });

  const bookHws = (homeworks || []).filter((hw) => {
    if (!hw.isBookAssignment && hw.sourceType !== 'trackedBook') return false;
    const hwBId = String(hw.bookId || hw.book_id || '');
    const isBook =
      hwBId === bId || (bUuid && hwBId === bUuid) || (toUUID(hwBId) && toUUID(hwBId) === bUuid);
    return isBook && isHomeworkForStudent(hw, targetStudent, curData?.grades);
  });

  const testDueDatesMap = new Map();
  bookHws.forEach((hw) => {
    const dates =
      hw.testDueDates ||
      hw.scheduleDates ||
      hw.test_due_dates ||
      hw.raw_data?.testDueDates ||
      hw.raw_data?.scheduleDates ||
      {};
    Object.entries(dates).forEach(([k, v]) => {
      if (!v) return;
      testDueDatesMap.set(String(k), v);
      const cl = String(k).replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      testDueDatesMap.set(cl, v);
      const u = toUUID(cl);
      if (u) testDueDatesMap.set(u, v);
    });
  });

  const directTestMap = new Map();
  testsInBook.forEach((t) => {
    if (!t) return;
    directTestMap.set(String(t.id), t);
    const cl = String(t.id).replace(/^bt_|^tbt_|^q_/, '');
    if (cl) directTestMap.set(cl, t);
    const u = toUUID(cl || t.id);
    if (u) directTestMap.set(String(u), t);
    if (t.name) directTestMap.set(String(t.name).trim().toLowerCase(), t);
  });

  const mergeTestList = (canonicalList, dbList, fallbackPrefix, extraFields) => {
    const seenIds = new Set();
    const seenNames = new Set();
    const out = [];

    if (canonicalList.length > 0) {
      canonicalList.forEach((ct, ctIdx) => {
        if (!ct) return;
        const ctId = String(ct.id || `${fallbackPrefix}_${ctIdx}`);
        const ctClean = ctId.replace(/^bt_|^tbt_|^q_/, '');
        const ctName = String(ct.name || ct.title || `Test ${ctIdx + 1}`).trim();
        const ctNameKey = ctName.toLowerCase();

        const matchedDb =
          directTestMap.get(ctId) ||
          directTestMap.get(ctClean) ||
          (toUUID(ctClean) ? directTestMap.get(String(toUUID(ctClean))) : null) ||
          directTestMap.get(ctNameKey) ||
          dbList.find((dt) => String(dt.name || dt.title || '').trim().toLowerCase() === ctNameKey);

        seenIds.add(ctId);
        seenIds.add(ctClean);
        if (ctNameKey) seenNames.add(ctNameKey);
        if (matchedDb?.id) {
          seenIds.add(String(matchedDb.id));
          seenIds.add(String(matchedDb.id).replace(/^bt_|^tbt_|^q_/, ''));
        }

        const ctTime = new Date(
          ct.updatedAt || ct.updated_at || ct.createdAt || ct.created_at || 0
        ).getTime();
        const dbTime = new Date(
          matchedDb?.updatedAt || matchedDb?.updated_at || matchedDb?.createdAt || matchedDb?.created_at || 0
        ).getTime();
        const preferCt = ctTime > dbTime;
        const baseMerged = preferCt
          ? { ...(matchedDb || {}), ...ct }
          : { ...ct, ...(matchedDb || {}) };

        out.push({
          ...baseMerged,
          ...extraFields,
          id: ct.id || matchedDb?.id || ctId,
          name: ctName,
          questionCount:
            (preferCt
              ? ct.questionCount ?? matchedDb?.questionCount
              : matchedDb?.questionCount ?? ct.questionCount) || 20,
          answerKey:
            (preferCt ? ct.answerKey || matchedDb?.answerKey : matchedDb?.answerKey || ct.answerKey) ||
            {},
          test_order: ct.test_order ?? ct.order ?? ct.orderIndex ?? ctIdx + 1
        });
      });

      dbList.forEach((dt, dtIdx) => {
        if (!dt) return;
        const dtId = String(dt.id || `${fallbackPrefix}_db_${dtIdx}`);
        const dtClean = dtId.replace(/^bt_|^tbt_|^q_/, '');
        const dtNameKey = String(dt.name || dt.title || '').trim().toLowerCase();
        if (
          !seenIds.has(dtId) &&
          !seenIds.has(dtClean) &&
          (!dtNameKey || !seenNames.has(dtNameKey))
        ) {
          seenIds.add(dtId);
          seenIds.add(dtClean);
          if (dtNameKey) seenNames.add(dtNameKey);
          out.push({ ...dt, ...extraFields });
        }
      });
    } else if (dbList.length > 0) {
      dbList.forEach((dt) => out.push({ ...dt, ...extraFields }));
    } else if (testsInBook.length === 0) {
      for (let i = 1; i <= 5; i++) {
        out.push({
          id: `tbt_${bId}_${fallbackPrefix}_${i}`,
          ...extraFields,
          name: i <= 3 ? `Test-${i}` : i === 4 ? 'Yeni Nesil 1' : 'Yeni Nesil 2',
          questionCount: 20,
          answerKey: {}
        });
      }
    }

    return out;
  };

  return rawSubjects
    .map((subject) => {
      const sId = String(subject.id || '');
      const subjTopics = Array.isArray(subject.topics) ? subject.topics : [];
      let allSubjectTests = [];

      if (subjTopics.length > 0) {
        subjTopics.forEach((tp, tpIdx) => {
          const tpId = String(tp.id || `tp_${tpIdx}`);
          const dbTopicTests = testsInBook.filter((t) => {
            const tTpId = String(t.topicId || t.topic_id || '');
            return (
              tTpId === tpId ||
              tTpId === String(tp.id) ||
              (toUUID(tTpId) && toUUID(tTpId) === toUUID(tpId))
            );
          });
          allSubjectTests = allSubjectTests.concat(
            mergeTestList(Array.isArray(tp.tests) ? tp.tests : [], dbTopicTests, `${sId}_${tpId}`, {
              bookId: bId,
              subjectId: sId,
              topicId: tpId,
              topic_id: tpId
            })
          );
        });
      } else {
        const dbSubjTests = testsInBook.filter(
          (t) => String(t.subjectId || t.subject_id) === sId
        );
        allSubjectTests = mergeTestList(
          Array.isArray(subject.tests) ? subject.tests : [],
          dbSubjTests,
          sId,
          { bookId: bId, subjectId: sId }
        );
      }

      const subjCanonicalTests = subject.tests || [];
      const topicMap = new Map();
      (subject.topics || []).forEach((tp) => topicMap.set(String(tp.id), tp));

      const canonicalRankMap = new Map();
      subjCanonicalTests.forEach((ct, idx) => {
        if (!ct) return;
        if (ct.id) canonicalRankMap.set(String(ct.id), idx);
        const cl = String(ct.id || '').replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        if (cl) canonicalRankMap.set(cl, idx);
        if (ct.name) canonicalRankMap.set(String(ct.name).trim().toLowerCase(), idx);
      });

      const getTestOrderRank = (test, canonicalList = []) => {
        if (!test) return 999999;
        const tId = String(test.id || '');
        const tClean = tId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const tName = String(test.name || '').trim().toLowerCase();
        if (Array.isArray(canonicalList) && canonicalList.length > 0 && canonicalList !== subjCanonicalTests) {
          const foundIdx = canonicalList.findIndex((ct) => {
            if (!ct) return false;
            const ctId = String(ct.id || '');
            return (
              ctId === tId ||
              ctId === tClean ||
              (tName && String(ct.name || '').trim().toLowerCase() === tName)
            );
          });
          if (foundIdx !== -1) return foundIdx;
        }
        if (canonicalRankMap.has(tId)) return canonicalRankMap.get(tId);
        if (canonicalRankMap.has(tClean)) return canonicalRankMap.get(tClean);
        if (canonicalRankMap.has(tName)) return canonicalRankMap.get(tName);
        if (typeof test.orderIndex === 'number') return test.orderIndex;
        if (typeof test.order === 'number') return test.order;
        return 999999;
      };

      const subjTests = [...allSubjectTests].sort((a, b) => {
        const topA = topicMap.get(String(a.topicId || a.topic_id));
        const topB = topicMap.get(String(b.topicId || b.topic_id));
        const topOrderA = topA?.order ?? 999;
        const topOrderB = topB?.order ?? 999;
        if (topOrderA !== topOrderB) return topOrderA - topOrderB;

        const canonicalList =
          topA?.tests && topA.tests.length > 0 ? topA.tests : subjCanonicalTests;
        const rankA = getTestOrderRank(a, canonicalList);
        const rankB = getTestOrderRank(b, canonicalList);
        if (rankA !== rankB) return rankA - rankB;
        return (a.name || '').localeCompare(b.name || '', 'tr', {
          numeric: true,
          sensitivity: 'base'
        });
      });

      const matchedSubByTestId = new Map();
      const contextualTests = subjTests.map((t) => {
        const parentTopic = (subject.topics || []).find(
          (tp) => String(tp.id) === String(t.topicId || t.topic_id)
        );
        const contextualTest = {
          ...t,
          subject: subject.name,
          subjectName: subject.name,
          parentSubjectName: subject.name,
          unit: parentTopic?.name || '',
          unitName: parentTopic?.name || '',
          bookId: book?.id,
          bookTitle: book?.title
        };

        const tIdStr = String(t.id);
        const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
        const tUuidStr = String(toUUID(t.id) || '');
        const testCompKey = createCompositeTestKey(
          book?.title,
          subject.name,
          parentTopic?.name,
          t.name || t.title
        );
        const tTopicId = String(t.topicId || t.topic_id || parentTopic?.id || '').trim();
        const tTopicName = normClean(
          parentTopic?.name || t.unit || t.unitName || t.topic || ''
        );
        const tTopicNum = tTopicName.match(/(\d+)/)?.[1] || '';

        const candidateSub =
          (testCompKey && solvedSubsMap.get(testCompKey)) ||
          solvedSubsMap.get(tIdStr) ||
          solvedSubsMap.get(tCleanId) ||
          (tUuidStr ? solvedSubsMap.get(tUuidStr) : null) ||
          (tTopicId && solvedSubsMap.get(`top_${tTopicId}:::${tIdStr}`)) ||
          (tTopicId && solvedSubsMap.get(`top_${tTopicId}:::${tCleanId}`)) ||
          (tTopicName && solvedSubsMap.get(`top_${tTopicName}:::${tIdStr}`)) ||
          (tTopicName && solvedSubsMap.get(`top_${tTopicName}:::${tCleanId}`)) ||
          (tTopicNum && solvedSubsMap.get(`u${tTopicNum}:::${tIdStr}`)) ||
          (tTopicNum && solvedSubsMap.get(`u${tTopicNum}:::${tCleanId}`));

        if (candidateSub) {
          matchedSubByTestId.set(t.id, candidateSub);
          unmatchedSubs.delete(candidateSub);
        }

        return contextualTest;
      });

      if (unmatchedSubs.size > 0) {
        const testNameCounts = new Map();
        contextualTests.forEach((t) => {
          const cleanName = normClean(t.name || t.title);
          if (cleanName) testNameCounts.set(cleanName, (testNameCounts.get(cleanName) || 0) + 1);
        });
        const testByNameMap = new Map();
        contextualTests.forEach((t) => {
          if (!matchedSubByTestId.has(t.id)) {
            const cleanName = normClean(t.name || t.title);
            if (cleanName && testNameCounts.get(cleanName) === 1) {
              testByNameMap.set(cleanName, t);
            }
          }
        });
        for (const sub of Array.from(unmatchedSubs)) {
          const meta = (sub.answers && Array.isArray(sub.answers) ? sub.answers.find((a) => a?.type === 'metadata') : null) || sub.metadata || {};
          const subBookTitle = normClean(sub.bookTitle || meta?.bookTitle || '');
          if (subBookTitle && normClean(bTitle) && !normClean(bTitle).includes(subBookTitle) && !subBookTitle.includes(normClean(bTitle))) continue;
          const subTitle = normClean(sub.testName || meta?.testName || sub.title || sub.testTitle || '');
          const matchedTest = subTitle ? testByNameMap.get(subTitle) : null;
          if (matchedTest && !matchedSubByTestId.has(matchedTest.id)) {
            matchedSubByTestId.set(matchedTest.id, sub);
            unmatchedSubs.delete(sub);
          }
        }
      }

      const testsWithStatus = contextualTests.map((contextualTest, index) => {
        const directSub = matchedSubByTestId.get(contextualTest.id) || null;
        const solvedSubs = directSub ? [directSub] : [];
        const isCompleted = solvedSubs.length > 0;

        let bestScore = null;
        let bestSub = null;
        if (isCompleted) {
          bestSub = solvedSubs[0];
          const d = Number(bestSub.correct_count ?? bestSub.correctCount ?? bestSub.correct ?? 0);
          const y = Number(bestSub.wrong_count ?? bestSub.wrongCount ?? bestSub.wrong ?? 0);
          const b = Number(bestSub.empty_count ?? bestSub.blankCount ?? bestSub.blank ?? 0);
          const tot = d + y + b;
          const meta =
            bestSub.answers && Array.isArray(bestSub.answers)
              ? bestSub.answers.find((a) => a.type === 'metadata')
              : bestSub.metadata || {};
          if (bestSub.scorePercentage !== undefined && bestSub.scorePercentage !== null) {
            bestScore = Number(bestSub.scorePercentage);
          } else if (meta?.scorePercentage !== undefined && meta?.scorePercentage !== null) {
            bestScore = Number(meta.scorePercentage);
          } else if (tot > 0) {
            bestScore = Math.round((d / tot) * 100);
          } else {
            bestScore = Number(bestSub.score || 0);
          }
        }

        const tIdStr = String(contextualTest.id);
        const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
        const tUuidStr = String(toUUID(contextualTest.id) || '');
        const testDueDate =
          testDueDatesMap.get(tIdStr) ||
          testDueDatesMap.get(tCleanId) ||
          (tUuidStr ? testDueDatesMap.get(tUuidStr) : null) ||
          null;

        const isAssignedHomework = Boolean(
          bookData.isSelfAdded ||
            bookData.isEntireBookAssigned ||
            testDueDate ||
            assignedTestIds.has(tIdStr) ||
            assignedTestIds.has(tCleanId) ||
            (tUuidStr && assignedTestIds.has(tUuidStr))
        );

        const isLocked =
          !isTeacherViewing && currentUser?.role === 'student' && !isAssignedHomework;

        return {
          ...contextualTest,
          index: index + 1,
          isCompleted,
          isPendingApproval: false,
          pendingManualSub: null,
          isLocked,
          isAssignedHomework,
          bestScore,
          bestSub,
          testDueDate,
          latestSubId: bestSub?.id || null
        };
      });

      const completedCount = testsWithStatus.filter((t) => t.isCompleted).length;
      const topicsList = subject.topics || [];
      const topicsWithTests = topicsList.map((topic) => {
        const topicCanonicalTests = topic.tests || [];
        const topicTests = testsWithStatus
          .filter((t) => String(t.topicId || t.topic_id) === String(topic.id))
          .sort((a, b) => {
            const rankA = getTestOrderRank(a, topicCanonicalTests);
            const rankB = getTestOrderRank(b, topicCanonicalTests);
            if (rankA !== rankB) return rankA - rankB;
            return (a.name || '').localeCompare(b.name || '', 'tr', {
              numeric: true,
              sensitivity: 'base'
            });
          })
          .map((t, tIdx) => ({ ...t, index: tIdx + 1 }));

        return {
          ...topic,
          tests: topicTests,
          completedCount: topicTests.filter((t) => t.isCompleted).length,
          totalCount: topicTests.length
        };
      });

      const directTests = testsWithStatus
        .filter(
          (t) =>
            !t.topicId ||
            t.topicId === 'direct' ||
            String(t.topicId) === String(subject.id) ||
            !topicsList.some((top) => String(top.id) === String(t.topicId || t.topic_id))
        )
        .sort((a, b) => {
          const rankA = getTestOrderRank(a, subjCanonicalTests);
          const rankB = getTestOrderRank(b, subjCanonicalTests);
          if (rankA !== rankB) return rankA - rankB;
          return (a.name || '').localeCompare(b.name || '', 'tr', {
            numeric: true,
            sensitivity: 'base'
          });
        });

      return {
        ...subject,
        tests: testsWithStatus,
        topics: topicsWithTests,
        directTests,
        completedCount,
        totalCount: testsWithStatus.length,
        pct:
          testsWithStatus.length > 0
            ? Math.round((completedCount / testsWithStatus.length) * 100)
            : 0
      };
    })
    .filter(Boolean);
}

export function computeBookChartData(
  subjectProgress = [],
  selectedChartSubject = 'all',
  selectedChartTopic = 'all'
) {
  if (selectedChartSubject === 'all') {
    return subjectProgress.map((subj) => {
      let d = 0;
      let y = 0;
      let b = 0;
      let solvedTests = 0;
      subj.tests.forEach((test) => {
        if (test.isCompleted) {
          solvedTests++;
          if (test.bestSub) {
            d += Number(
              test.bestSub.correct_count ?? test.bestSub.correctCount ?? test.bestSub.correct ?? 0
            );
            y += Number(
              test.bestSub.wrong_count ?? test.bestSub.wrongCount ?? test.bestSub.wrong ?? 0
            );
            b += Number(
              test.bestSub.empty_count ?? test.bestSub.blankCount ?? test.bestSub.blank ?? 0
            );
          }
        }
      });
      const totalQ = d + y + b;
      const rate = totalQ > 0 ? Math.round((d / totalQ) * 100) : 0;
      return {
        type: 'subject',
        id: subj.id,
        name: subj.name,
        displayName: `${subj.name} (%${rate})`,
        rate,
        totalQ,
        solvedTests,
        totalTests: subj.totalCount || subj.tests.length,
        Doğru: d,
        Yanlış: y,
        Boş: b
      };
    });
  }

  const subj = subjectProgress.find((s) => String(s.id) === String(selectedChartSubject));
  if (!subj) return [];

  if (selectedChartTopic === 'all' && subj.topics && subj.topics.length > 0) {
    const items = subj.topics.map((topic) => {
      let d = 0;
      let y = 0;
      let b = 0;
      let solvedTests = 0;
      topic.tests.forEach((test) => {
        if (test.isCompleted) {
          solvedTests++;
          if (test.bestSub) {
            d += test.bestSub.correctCount || 0;
            y += test.bestSub.wrongCount || 0;
            b += test.bestSub.blankCount || 0;
          }
        }
      });
      const totalQ = d + y + b;
      const rate = totalQ > 0 ? Math.round((d / totalQ) * 100) : 0;
      return {
        type: 'topic',
        id: topic.id,
        name: topic.name,
        displayName: `${topic.name} (%${rate})`,
        rate,
        totalQ,
        solvedTests,
        totalTests: topic.totalCount || topic.tests.length,
        Doğru: d,
        Yanlış: y,
        Boş: b
      };
    });

    (subj.directTests || []).forEach((test) => {
      const d = test.isCompleted && test.bestSub ? test.bestSub.correctCount || 0 : 0;
      const y = test.isCompleted && test.bestSub ? test.bestSub.wrongCount || 0 : 0;
      const b = test.isCompleted && test.bestSub ? test.bestSub.blankCount || 0 : 0;
      const totalQ = d + y + b;
      const rate =
        test.isCompleted && test.bestScore !== null
          ? test.bestScore
          : totalQ > 0
          ? Math.round((d / totalQ) * 100)
          : 0;
      items.push({
        type: 'test',
        id: test.id,
        name: test.name || `Test ${test.index}`,
        displayName: `${test.name || `Test ${test.index}`} (%${rate})`,
        rate,
        totalQ,
        isCompleted: test.isCompleted,
        Doğru: d,
        Yanlış: y,
        Boş: b
      });
    });

    return items;
  }

  const targetTests =
    selectedChartTopic !== 'all'
      ? (subj.topics || []).find((t) => String(t.id) === String(selectedChartTopic))?.tests ||
        subj.tests
      : subj.tests;

  return targetTests.map((test) => {
    const d = test.isCompleted && test.bestSub ? test.bestSub.correctCount || 0 : 0;
    const y = test.isCompleted && test.bestSub ? test.bestSub.wrongCount || 0 : 0;
    const b = test.isCompleted && test.bestSub ? test.bestSub.blankCount || 0 : 0;
    const totalQ = d + y + b;
    const rate =
      test.isCompleted && test.bestScore !== null
        ? test.bestScore
        : totalQ > 0
        ? Math.round((d / totalQ) * 100)
        : 0;
    return {
      type: 'test',
      id: test.id,
      name: test.name || `Test ${test.index}`,
      displayName: `${test.name || `Test ${test.index}`} (%${rate})`,
      rate,
      totalQ,
      isCompleted: test.isCompleted,
      Doğru: d,
      Yanlış: y,
      Boş: b
    };
  });
}

export function computeBookMistakeStats({
  subjectProgress = [],
  studentId,
  submissions = [],
  homeworks = [],
  currentUser
}) {
  const reasonDefs = {};
  BOOK_REASON_DEFS.forEach((d) => {
    reasonDefs[d.key] = { ...d, count: 0 };
  });

  let totalWrongInBook = 0;
  let totalClassified = 0;
  const questionsList = [];
  const testsWithMistakesList = [];

  const allBookTestsHierarchical = [];
  subjectProgress.forEach((subj) => {
    (subj.topics || []).forEach((topic) => {
      (topic.tests || []).forEach((t) => {
        allBookTestsHierarchical.push({
          ...t,
          subjectId: subj.id,
          subjectName: subj.name,
          topicId: topic.id,
          topicName: topic.name || topic.title || ''
        });
      });
    });
    (subj.directTests || []).forEach((t) => {
      allBookTestsHierarchical.push({
        ...t,
        subjectId: subj.id,
        subjectName: subj.name,
        topicId: null,
        topicName: ''
      });
    });
  });

  const studentIdStr = String(studentId || '');
  const studentUuidStr = String(toUUID(studentId) || '');
  const currentUserIdStr = String(currentUser?.id || '');
  const currentUserUuidStr = String(toUUID(currentUser?.id) || '');

  const isMatchStudent = (sid) =>
    String(sid) === studentIdStr ||
    (studentUuidStr && String(sid) === studentUuidStr) ||
    (currentUserIdStr && String(sid) === currentUserIdStr) ||
    (currentUserUuidStr && String(sid) === currentUserUuidStr);

  const subsByTestKey = new Map();
  (submissions || []).forEach((s) => {
    if (!isMatchStudent(s.studentId)) return;
    const matchFields = [
      String(s.testId || ''),
      String(s.realTestId || ''),
      String(s.bookTestId || ''),
      String(s.metadata?.realTestId || ''),
      String(s.metadata?.bookTestId || ''),
      String(s.metadata?.realId || ''),
      ...(Array.isArray(s.bookTestIds) ? s.bookTestIds.map(String) : [])
    ].filter((f) => Boolean(f) && f.length >= 2 && f !== 'test_1');

    matchFields.forEach((f) => {
      if (!subsByTestKey.has(f)) subsByTestKey.set(f, []);
      subsByTestKey.get(f).push(s);
      const clean = f.replace(/^bt_/, '').replace(/^q_/, '');
      if (clean && clean !== f) {
        if (!subsByTestKey.has(clean)) subsByTestKey.set(clean, []);
        subsByTestKey.get(clean).push(s);
      }
      const u = toUUID(f);
      if (u && u !== f) {
        if (!subsByTestKey.has(u)) subsByTestKey.set(u, []);
        subsByTestKey.get(u).push(s);
      }
    });
  });

  const hwByTestKey = new Map();
  (homeworks || []).forEach((hw) => {
    if (!Array.isArray(hw.submissions) || hw.submissions.length === 0) return;
    const hwKeys = [String(hw.id || ''), String(hw.testId || ''), String(hw.bookTestId || '')].filter(
      (k) => k && k.length >= 2 && k !== 'test_1'
    );
    const validStudentHwSubs = hw.submissions.filter((hs) => isMatchStudent(hs.studentId));
    if (hwKeys.length === 0 || validStudentHwSubs.length === 0) return;

    hwKeys.forEach((k) => {
      if (!hwByTestKey.has(k)) hwByTestKey.set(k, []);
      hwByTestKey.get(k).push(...validStudentHwSubs);
      const clean = k.replace(/^bt_/, '').replace(/^q_/, '');
      if (clean && clean !== k) {
        if (!hwByTestKey.has(clean)) hwByTestKey.set(clean, []);
        hwByTestKey.get(clean).push(...validStudentHwSubs);
      }
    });
  });

  allBookTestsHierarchical.forEach((t) => {
    const sub = t.bestSub || t.latestSub;
    const testWrong = t.isCompleted ? sub?.wrongCount ?? 0 : 0;
    totalWrongInBook += testWrong;

    const tIdStr = String(t.id);
    const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
    const tUuidStr = String(toUUID(t.id) || '');

    const foundReasonsList = [];
    const matchingSubsSet = new Set();
    [tIdStr, tCleanId, tUuidStr].forEach((k) => {
      if (k && subsByTestKey.has(k)) subsByTestKey.get(k).forEach((s) => matchingSubsSet.add(s));
    });
    const matchingSubs = Array.from(matchingSubsSet);

    matchingSubs.forEach((s) => {
      if (s.mistakeReasons && typeof s.mistakeReasons === 'object') {
        foundReasonsList.push(s.mistakeReasons);
      }
      if (Array.isArray(s.answers)) {
        const aObj = {};
        s.answers.forEach((a, idx) => {
          const qNum = a.questionNo || idx + 1;
          const r = a.reason || a.mistakeReason || a.hataNedeni || a.hata_sebebi;
          if (r) aObj[qNum] = r;
        });
        if (Object.keys(aObj).length > 0) foundReasonsList.push(aObj);
      }
    });

    [tIdStr, tCleanId, tUuidStr].forEach((k) => {
      if (!k || !hwByTestKey.has(k)) return;
      hwByTestKey.get(k).forEach((hs) => {
        if (hs.mistakeReasons && typeof hs.mistakeReasons === 'object') {
          foundReasonsList.push(hs.mistakeReasons);
        }
        if (Array.isArray(hs.answers)) {
          const aObj = {};
          hs.answers.forEach((a, idx) => {
            const qNum = a.questionNo || idx + 1;
            const r = a.reason || a.mistakeReason || a.hataNedeni || a.hata_sebebi;
            if (r) aObj[qNum] = r;
          });
          if (Object.keys(aObj).length > 0) foundReasonsList.push(aObj);
        }
      });
    });

    const isValidSpecific = (id) =>
      Boolean(id && id !== 'test_1' && id !== '1' && String(id).trim().length >= 2);
    const localKeys = [];
    if (isValidSpecific(tIdStr)) {
      if (studentIdStr) {
        localKeys.push(
          `mistake_reasons_${tIdStr}_${studentIdStr}`,
          `mistake_reasons_bt_${tIdStr}_${studentIdStr}`
        );
      }
      if (currentUserIdStr) {
        localKeys.push(
          `mistake_reasons_${tIdStr}_${currentUserIdStr}`,
          `mistake_reasons_bt_${tIdStr}_${currentUserIdStr}`
        );
      }
    }
    if (isValidSpecific(tCleanId) && tCleanId !== tIdStr && studentIdStr) {
      localKeys.push(
        `mistake_reasons_${tCleanId}_${studentIdStr}`,
        `mistake_reasons_bt_${tCleanId}_${studentIdStr}`
      );
    }
    if (tUuidStr && tUuidStr.length > 5 && studentIdStr) {
      localKeys.push(
        `mistake_reasons_${tUuidStr}_${studentIdStr}`,
        `mistake_reasons_bt_${tUuidStr}_${studentIdStr}`
      );
    }

    localKeys.forEach((vk) => {
      try {
        const raw = localStorage.getItem(vk);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') foundReasonsList.push(parsed);
        }
      } catch {}
    });

    const testMergedReasons = {};
    foundReasonsList.forEach((rObj) => {
      Object.entries(rObj || {}).forEach(([qNo, r]) => {
        if (r && !testMergedReasons[qNo]) testMergedReasons[qNo] = r;
      });
    });

    const wrongQuestionsForTest = [];
    const seenQNos = new Set();

    matchingSubs.forEach((ms) => {
      if (!Array.isArray(ms.answers)) return;
      ms.answers.forEach((a, idx) => {
        const qNum = a.questionNo || idx + 1;
        if (a.isCorrect === false && !seenQNos.has(qNum)) {
          seenQNos.add(qNum);
          const rawReason = testMergedReasons[qNum] || a.reason || a.mistakeReason || null;
          const normKey = normalizeBookReason(rawReason);
          wrongQuestionsForTest.push({
            testId: t.id,
            testName: t.name,
            subjectName: t.subjectName,
            topicName: t.topicName,
            qNo: qNum,
            subId: ms.id,
            userAnswer: a.userAnswer || '—',
            correctAnswer: a.correctAnswer || '—',
            reason: normKey,
            rawReason
          });
          if (normKey && reasonDefs[normKey]) {
            reasonDefs[normKey].count++;
            totalClassified++;
            questionsList.push({
              testId: t.id,
              testName: t.name,
              subjectName: t.subjectName,
              topicName: t.topicName,
              qNo: qNum,
              reasonKey: normKey,
              reasonLabel: reasonDefs[normKey].label,
              rawReason
            });
          }
        }
      });
    });

    if (wrongQuestionsForTest.length === 0 && testWrong > 0) {
      for (let qNum = 1; qNum <= testWrong; qNum++) {
        const rawReason = testMergedReasons[qNum] || null;
        const normKey = normalizeBookReason(rawReason);
        wrongQuestionsForTest.push({
          testId: t.id,
          testName: t.name,
          subjectName: t.subjectName,
          topicName: t.topicName,
          qNo: qNum,
          subId: t.latestSubId,
          userAnswer: '—',
          correctAnswer: '—',
          reason: normKey,
          rawReason
        });
        if (normKey && reasonDefs[normKey]) {
          reasonDefs[normKey].count++;
          totalClassified++;
          questionsList.push({
            testId: t.id,
            testName: t.name,
            subjectName: t.subjectName,
            topicName: t.topicName,
            qNo: qNum,
            reasonKey: normKey,
            reasonLabel: reasonDefs[normKey].label,
            rawReason
          });
        }
      }
    }

    if (wrongQuestionsForTest.length > 0) {
      const pendingCount = wrongQuestionsForTest.filter((q) => !q.reason).length;
      const classifiedCount = wrongQuestionsForTest.filter((q) => Boolean(q.reason)).length;
      testsWithMistakesList.push({
        testId: t.id,
        testName: t.name,
        subjectId: t.subjectId,
        subjectName: t.subjectName,
        topicId: t.topicId,
        topicName: t.topicName,
        latestSubId: t.latestSubId,
        wrongCount: wrongQuestionsForTest.length,
        pendingCount,
        classifiedCount,
        wrongQuestions: wrongQuestionsForTest
      });
    }
  });

  const unclassifiedCount = Math.max(0, totalWrongInBook - totalClassified);
  let topReason = null;
  let maxCount = 0;
  Object.values(reasonDefs).forEach((r) => {
    if (r.count > maxCount) {
      maxCount = r.count;
      topReason = r;
    }
  });

  return {
    reasonDefs,
    totalWrongInBook,
    totalClassified,
    unclassifiedCount,
    topReason,
    questionsList,
    testsWithMistakesList,
    pendingTestsList: testsWithMistakesList.filter((t) => t.pendingCount > 0),
    classifiedTestsList: testsWithMistakesList.filter((t) => t.classifiedCount > 0)
  };
}

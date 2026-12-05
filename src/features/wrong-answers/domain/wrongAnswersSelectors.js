import {
  GraduationCap,
  Ruler,
  TestTube2,
  BookCopy,
  Globe,
  MessageSquare,
  BookOpen,
  Trophy
} from 'lucide-react';
import { toUUID } from '../../../services/supabaseService';
import { resolveTestQuestions, sortItemsByBookOrder } from '../../../utils/testResolver';

export const DAYS_LIST = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];

export const REASON_PRESETS = [
  '⚡ İşlem Hatası',
  '⚠️ Dikkat / Yanlış Okuma',
  '📖 Formül / Bilgi Unutuldu',
  '🧠 Konu Eksiği Var',
  '🧩 Soru Tarzını Anlamadım',
  '⏱️ Zaman Yetmedi'
];

export const SUBJECT_CONFIG = {
  Tümü: {
    label: 'Tüm Dersler',
    icon: GraduationCap,
    color: '#6366f1',
    pillClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25'
  },
  Matematik: {
    label: 'Matematik',
    icon: Ruler,
    color: '#3b82f6',
    pillClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
  },
  'Fen Bilimleri': {
    label: 'Fen Bilimleri',
    icon: TestTube2,
    color: '#10b981',
    pillClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
  },
  Türkçe: {
    label: 'Türkçe',
    icon: BookCopy,
    color: '#f97316',
    pillClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25'
  },
  'Sosyal Bilgiler': {
    label: 'Sosyal Bilgiler',
    icon: Globe,
    color: '#a855f7',
    pillClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25'
  },
  İngilizce: {
    label: 'İngilizce',
    icon: MessageSquare,
    color: '#f43f5e',
    pillClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
  },
  'Din Kültürü': {
    label: 'Din Kültürü',
    icon: BookOpen,
    color: '#14b8a6',
    pillClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25'
  },
  'Genel Testler': {
    label: 'Genel Testler',
    icon: Trophy,
    color: '#6366f1',
    pillClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25'
  }
};

export function getSubjectBadge(subj) {
  return SUBJECT_CONFIG[subj] || SUBJECT_CONFIG['Genel Testler'];
}

export const isErrorResolved = (err) => Boolean(err?.isResolved || err?.status === 'resolved');

export function isSubjectName(str) {
  if (!str) return false;
  const lower = String(str).toLowerCase().trim();
  return [
    'matematik',
    'fen bilimleri',
    'fen',
    'türkçe',
    'turkce',
    'sosyal bilgiler',
    'sosyal',
    'ingilizce',
    'din kültürü',
    'din kulturu',
    'din',
    'genel testler',
    'fizik',
    'kimya',
    'biyoloji',
    'tarih',
    'coğrafya',
    'cografya',
    'edebiyat',
    'geometri'
  ].includes(lower);
}

export function checkSubjectName(str) {
  if (!str) return '';
  const lower = String(str).toLowerCase();
  if (lower.includes('mat') || lower.includes('geometri')) return 'Matematik';
  if (
    lower.includes('fen') ||
    lower.includes('fizik') ||
    lower.includes('kimya') ||
    lower.includes('biyo')
  ) {
    return 'Fen Bilimleri';
  }
  if (
    lower.includes('türk') ||
    lower.includes('turk') ||
    lower.includes('paragraf') ||
    lower.includes('edebiyat')
  ) {
    return 'Türkçe';
  }
  if (
    lower.includes('sosyal') ||
    lower.includes('inkılap') ||
    lower.includes('inkilap') ||
    lower.includes('tarih') ||
    lower.includes('coğrafya')
  ) {
    return 'Sosyal Bilgiler';
  }
  if (lower.includes('ing') || lower.includes('english')) return 'İngilizce';
  if (lower.includes('din')) return 'Din Kültürü';
  if (
    lower.includes('deneme') ||
    lower.includes('lgs') ||
    lower.includes('yks') ||
    lower.includes('tyt') ||
    lower.includes('ayt')
  ) {
    return 'Genel Testler';
  }
  return '';
}

export function readDeletedIdSet(storageKey, cleanPrefixes = []) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    const arr = Array.isArray(parsed) ? parsed : [];
    const set = new Set();
    arr.forEach((id) => {
      if (!id) return;
      const s = String(id).trim();
      set.add(s);
      set.add(s.toLowerCase());
      const u = toUUID(s);
      if (u) {
        set.add(String(u));
        set.add(String(u).toLowerCase());
      }
      cleanPrefixes.forEach((pref) => {
        if (s.startsWith(pref)) {
          const clean = s.slice(pref.length);
          if (clean) {
            set.add(clean);
            set.add(clean.toLowerCase());
          }
        }
      });
    });
    return set;
  } catch {
    return new Set();
  }
}

export function filterActiveBooksAndCheck(books = [], deletedBookIdsSet) {
  const activeBooks = (books || []).filter((b) => {
    if (!b || b.isDeleted || b.deleted || b.deleted_at) return false;
    const sId = String(b.id || '').trim();
    const uId = toUUID(sId);
    return !(
      deletedBookIdsSet.has(sId) ||
      (uId && deletedBookIdsSet.has(String(uId)))
    );
  });

  const idSet = new Set();
  const titleSet = new Set();
  activeBooks.forEach((b) => {
    const sId = String(b.id || '').trim();
    idSet.add(sId);
    idSet.add(sId.replace(/^b_/, ''));
    const uId = toUUID(sId);
    if (uId) idSet.add(String(uId));
    const bt = (b.title || '')
      .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
      .replace(/\s*\(Tüm Kitap\)/gi, '')
      .replace(/\s*\(Kendi Eklediğim\)/gi, '')
      .trim()
      .toLowerCase();
    if (bt) titleSet.add(bt);
  });

  return { activeBooks, activeBookCheck: { idSet, titleSet } };
}

export function buildCurTestsMap(curData) {
  const map = new Map();
  if (!curData) return map;

  (curData.tests || []).forEach((t) => {
    if (!t.id) return;
    const info = {
      title: t.title || t.name,
      subject: t.subjectName || t.subject,
      unit: t.unitName || t.unit || '',
      topic: t.topicName || t.topic || ''
    };
    map.set(String(t.id), info);
    const uuid = toUUID(t.id);
    if (uuid) map.set(String(uuid), info);
  });

  (curData.grades || []).forEach((g) => {
    (g.subjects || []).forEach((s) => {
      (s.units || []).forEach((u) => {
        (u.topics || []).forEach((top) => {
          (top.tests || []).forEach((t) => {
            if (!t.id) return;
            const info = {
              title: t.title || t.name,
              subject: s.name,
              unit: u.name || u.title || '',
              topic: top.name || top.title || ''
            };
            map.set(String(t.id), info);
            const uuid = toUUID(t.id);
            if (uuid) map.set(String(uuid), info);
          });
        });
      });
    });
  });

  return map;
}

export function buildAllBookTestsMap(activeBooks = [], activeBookTests = []) {
  const map = new Map();

  const register = (idVal, info) => {
    if (!idVal) return;
    const sId = String(idVal);
    map.set(sId, info);
    const clean = sId.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '');
    if (clean && clean !== sId) map.set(clean, info);
    const uuid = toUUID(sId);
    if (uuid) {
      map.set(String(uuid), info);
      map.set(String(uuid).replace(/-/g, ''), info);
    }
  };

  (activeBooks || []).forEach((b) => {
    if (!b) return;
    const bTitle = (b.title || '')
      .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
      .replace(/\s*\(Tüm Kitap\)/gi, '')
      .replace(/\s*\(Kendi Eklediğim\)/gi, '')
      .trim();
    const bSubj = b.subject || b.subjectName || '';

    (b.subjects || []).forEach((s) => {
      const subName = isSubjectName(s?.name)
        ? s.name
        : bSubj || checkSubjectName(bTitle) || 'Matematik';

      (s.tests || []).forEach((t, tIdx) => {
        if (!t) return;
        const tId = t.id || t.testId;
        register(tId, {
          testName: t.name || t.title || t.testName || `Test ${tIdx + 1}`,
          bookTitle: bTitle || 'Kitap',
          subject: subName,
          unit: isSubjectName(s?.name) ? '' : s?.name || b.unit || b.unitName || '',
          topic: '',
          bookId: b.id,
          testId: tId,
          orderIndex: Number(t.order ?? t.order_index ?? tIdx + 1)
        });
      });

      (s.topics || []).forEach((tp) => {
        const uName = isSubjectName(s?.name)
          ? tp.name || ''
          : s?.name || b.unit || b.unitName || '';
        const topName = tp.name && tp.name !== uName ? tp.name : '';

        (tp.tests || []).forEach((t, tIdx) => {
          if (!t) return;
          const tId = t.id || t.testId;
          register(tId, {
            testName: t.name || t.title || t.testName || `Test ${tIdx + 1}`,
            bookTitle: bTitle || 'Kitap',
            subject: subName,
            unit: isSubjectName(uName) ? '' : uName,
            topic: topName,
            bookId: b.id,
            testId: tId,
            orderIndex: Number(t.order ?? t.order_index ?? tIdx + 1)
          });
        });
      });
    });

    const bTests = (activeBookTests || []).filter(
      (bt) =>
        String(bt.bookId) === String(b.id) ||
        (toUUID(bt.bookId) && String(toUUID(bt.bookId)) === String(toUUID(b.id)))
    );

    bTests.forEach((bt, idx) => {
      let parentSubject = (b.subjects || []).find(
        (s) =>
          String(s.id) === String(bt.subjectId) ||
          (s.topics &&
            s.topics.some(
              (tp) =>
                String(tp.id) === String(bt.topicId) ||
                (tp.tests &&
                  tp.tests.some(
                    (tId) =>
                      String(tId) === String(bt.id) ||
                      (toUUID(tId) && toUUID(tId) === toUUID(bt.id))
                  ))
            )) ||
          (s.tests &&
            s.tests.some(
              (tId) =>
                String(tId) === String(bt.id) ||
                (toUUID(tId) && toUUID(tId) === toUUID(bt.id))
            ))
      );

      let parentTopic = parentSubject?.topics?.find(
        (tp) =>
          String(tp.id) === String(bt.topicId) ||
          (tp.tests &&
            tp.tests.some(
              (tId) =>
                String(tId) === String(bt.id) || (toUUID(tId) && toUUID(tId) === toUUID(bt.id))
            ))
      );

      if (!parentTopic && Array.isArray(b.subjects)) {
        for (const s of b.subjects) {
          const tp = s.topics?.find(
            (tItem) =>
              String(tItem.id) === String(bt.topicId) ||
              (tItem.tests &&
                tItem.tests.some(
                  (tId) =>
                    String(tId) === String(bt.id) ||
                    (toUUID(tId) && toUUID(tId) === toUUID(bt.id))
                ))
          );
          if (tp) {
            parentTopic = tp;
            if (!parentSubject) parentSubject = s;
            break;
          }
        }
      }

      let subName = b.subject || b.subjectName || '';
      if (!subName && parentSubject?.name && isSubjectName(parentSubject.name)) {
        subName = parentSubject.name;
      }
      if (!subName) subName = checkSubjectName(b.title || '') || 'Matematik';

      let unitName = bt.unit || bt.unitName || '';
      let topicName = bt.topic || bt.topicName || '';

      if (parentSubject?.name) {
        if (isSubjectName(parentSubject.name)) {
          if (!unitName && parentTopic?.name) unitName = parentTopic.name;
        } else {
          if (!unitName) unitName = parentSubject.name;
          if (!topicName && parentTopic?.name) topicName = parentTopic.name;
        }
      } else if (parentTopic?.name && !unitName) {
        unitName = parentTopic.name;
      }

      if (!unitName) unitName = b.unit || b.unitName || '';

      register(bt.id, {
        testName: bt.name || bt.title || bt.testName || 'Test',
        bookTitle: bTitle || 'Kitap',
        subject: subName,
        unit: isSubjectName(unitName) ? '' : unitName,
        topic: topicName && topicName !== unitName && !isSubjectName(topicName) ? topicName : '',
        bookId: b.id,
        testId: bt.id,
        orderIndex: Number(bt.order ?? bt.order_index ?? idx + 1)
      });
    });
  });

  (activeBookTests || []).forEach((bt, idx) => {
    if (!bt?.id || map.has(String(bt.id))) return;
    const bTitle = (bt.bookTitle || 'Kitap')
      .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
      .replace(/\s*\(Tüm Kitap\)/gi, '')
      .trim();
    register(bt.id, {
      testName: bt.name || bt.title || bt.testName || 'Test',
      bookTitle: bTitle,
      subject: bt.subject || checkSubjectName(bTitle) || 'Matematik',
      unit: bt.unit || bt.unitName || '',
      topic: bt.topic || bt.topicName || '',
      bookId: bt.bookId || null,
      testId: bt.id,
      orderIndex: Number(bt.order ?? bt.order_index ?? idx + 1)
    });
  });

  return map;
}

export function computeRemedialTests({
  bankQuestions = [],
  activeHomeworks = [],
  submissions = [],
  allStudentIds,
  currentStudentId,
  deletedSubmissionsSet,
  deletedHwIdsSet,
  deletedBookIdsSet,
  activeBookCheck
}) {
  const rawAll = [...(bankQuestions || []), ...(activeHomeworks || [])];
  const seenIds = new Set();
  const result = [];

  rawAll.forEach((item) => {
    if (!item) return;
    const raw = item.raw_data || {};
    const q = { ...raw, ...item };

    const qIdStr = String(q.id || q.testId || '');
    if (deletedSubmissionsSet.has(qIdStr) || deletedHwIdsSet.has(qIdStr)) return;
    const qBookId = String(q.bookId || (q.raw_data && q.raw_data.bookId) || '').trim();
    if (qBookId) {
      const qBookUuid = toUUID(qBookId);
      const isDel =
        deletedBookIdsSet.has(qBookId) || (qBookUuid && deletedBookIdsSet.has(String(qBookUuid)));
      const isAct =
        activeBookCheck?.idSet?.has(qBookId) ||
        (qBookUuid && activeBookCheck?.idSet?.has(String(qBookUuid)));
      if (isDel || !isAct) return;
    }

    const isExplicitRemedial =
      q.isRemedialTest === true ||
      q.isRemedial === true ||
      q.isTeacherRemedial === true ||
      q.sourceType === 'pdfSlicer' ||
      q.sourceType === 'pdfSlicerRemedial' ||
      q.type === 'remedial' ||
      q.type === 'remedialTest';
    const titleLower = (q.title || q.name || '').toLowerCase();
    const isRemedialTitle = titleLower.includes('telafi') || titleLower.includes('kırpılmış');
    if (!isExplicitRemedial && !isRemedialTitle) return;

    const testStudentId = String(
      q.studentId ||
        q.student_id ||
        q.targetStudentId ||
        q.assignedStudentId ||
        q.targetStudent ||
        ''
    );
    const rawTargetIds = [
      ...(Array.isArray(q.targetIds) ? q.targetIds : []),
      ...(Array.isArray(q.target_ids) ? q.target_ids : []),
      ...(Array.isArray(q.targetStudentIds) ? q.targetStudentIds : []),
      ...(Array.isArray(q.assignedTo) ? q.assignedTo : []),
      ...(Array.isArray(q.studentIds) ? q.studentIds : []),
      ...(testStudentId && testStudentId !== 'undefined' ? [testStudentId] : [])
    ]
      .filter(Boolean)
      .map(String);

    const isDirectTarget = rawTargetIds.some(
      (tid) => allStudentIds.has(tid) || (toUUID(tid) && allStudentIds.has(toUUID(tid)))
    );

    const creatorId = String(q.createdBy || q.created_by || q.authorId || q.author || '');
    const isCreatedByThisStudent =
      creatorId &&
      (allStudentIds.has(creatorId) || (toUUID(creatorId) && allStudentIds.has(toUUID(creatorId))));

    const hasSolvedSub = (submissions || []).some((s) => {
      if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
      const sSid = String(s.studentId || s.student_id || s.userId || s.user_id || '');
      const isMatchSt =
        allStudentIds.has(sSid) || (toUUID(sSid) && allStudentIds.has(toUUID(sSid)));
      if (!isMatchSt) return false;
      const sTestId = String(s.testId || s.hwId || s.id || '');
      return sTestId === String(q.id) || (toUUID(q.id) && toUUID(sTestId) === toUUID(q.id));
    });

    if (!isDirectTarget && !isCreatedByThisStudent && !hasSolvedSub) return;

    if (qIdStr && !seenIds.has(qIdStr)) {
      seenIds.add(qIdStr);
      if (toUUID(qIdStr)) seenIds.add(String(toUUID(qIdStr)));
      if (q.testId) seenIds.add(String(q.testId));
      if (q.realTestId) seenIds.add(String(q.realTestId));
      result.push(q);
    }
  });

  (submissions || []).forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const sSid = String(s.studentId || s.student_id || s.userId || s.user_id || '');
    const isMatchSt =
      allStudentIds.has(sSid) || (toUUID(sSid) && allStudentIds.has(toUUID(sSid)));
    if (!isMatchSt) return;

    const sIdStr = String(s.id || '');
    if (deletedSubmissionsSet.has(sIdStr)) return;
    const sBookId = String(s.bookId || s.metadata?.bookId || '').trim();
    if (sBookId) {
      const sBookUuid = toUUID(sBookId);
      const isDel =
        deletedBookIdsSet.has(sBookId) || (sBookUuid && deletedBookIdsSet.has(String(sBookUuid)));
      const isAct =
        activeBookCheck?.idSet?.has(sBookId) ||
        (sBookUuid && activeBookCheck?.idSet?.has(String(sBookUuid)));
      if (isDel || !isAct) return;
    }

    const isRem =
      s.isRemedial === true ||
      s.isRemedialTest === true ||
      s.sourceType === 'pdfSlicerRemedial' ||
      s.type === 'remedialTest' ||
      String(s.testTitle || s.title || '').toLowerCase().includes('telafi');

    if (isRem) {
      const sTestId = String(s.testId || s.hwId || s.metadata?.realTestId || '');
      if (
        sTestId &&
        !seenIds.has(sTestId) &&
        (!toUUID(sTestId) || !seenIds.has(toUUID(sTestId)))
      ) {
        seenIds.add(sTestId);
        if (toUUID(sTestId)) seenIds.add(String(toUUID(sTestId)));
        result.push({
          id: sTestId,
          title: s.testTitle || s.title || 'Özel Telafi Testi',
          subject: s.subject || 'Genel',
          grade: s.grade || '',
          questionCount: s.totalQuestions || s.questionsList?.length || 1,
          totalQuestions: s.totalQuestions || s.questionsList?.length || 1,
          questionsList: s.questionsList || [],
          imageUrls: s.imageUrls || [],
          imageUrl: s.imageUrl || (s.imageUrls && s.imageUrls[0]) || '',
          contentPayload: s.contentPayload || '',
          isRemedial: true,
          isRemedialTest: true,
          isTeacherRemedial: true,
          teacherAssigned: true,
          createdByRole: 'teacher',
          assignedBy: 'teacher',
          sourceType: 'pdfSlicerRemedial',
          studentId: currentStudentId,
          assignedStudentId: currentStudentId,
          repetitionIntervals: s.repetitionIntervals || [1, 3, 7, 15],
          createdAt: s.createdAt || s.created_at || new Date().toISOString()
        });
      }
    }
  });

  return result;
}

export function computeTestGroupedSubmissions({
  submissions = [],
  activeHomeworks = [],
  activeBooks = [],
  activeBookCheck,
  allBookTestsMap,
  allCurTestsMap,
  bankQuestions = [],
  activeStudent,
  reviewedSubSet,
  deletedSubmissionsSet,
  deletedHwIdsSet,
  deletedBookIdsSet
}) {
  if (!activeStudent?.id) return { allSubmissions: [], testGroupedSubmissions: [] };
  const studentIdStr = String(activeStudent.id).trim();
  const studentUuidStr = String(toUUID(studentIdStr) || '').trim();

  const isMatchStudent = (sid) => {
    if (!sid) return false;
    const str = String(sid).trim();
    if (str === studentIdStr || str.toLowerCase() === studentIdStr.toLowerCase()) return true;
    if (studentUuidStr && (str === studentUuidStr || String(toUUID(str)) === studentUuidStr)) {
      return true;
    }
    return false;
  };

  const baseSubs = (submissions || []).filter((s) => {
    if (!s) return false;
    const sid =
      s.studentId ||
      s.student_id ||
      s.userId ||
      s.user_id ||
      (s.raw_data && (s.raw_data.studentId || s.raw_data.student_id));
    if (!isMatchStudent(sid)) return false;

    const subIdStr = String(s.id || '').trim();
    if (subIdStr.startsWith('draft_') || subIdStr.startsWith('64726166')) return false;
    if (s.status === 'in_progress' || s.status === 'draft') return false;
    if (s.isSubmitted === false) return false;
    if (s.raw_data && (s.raw_data.status === 'draft' || s.raw_data.status === 'in_progress')) {
      return false;
    }

    if (
      deletedSubmissionsSet.has(subIdStr) ||
      (toUUID(subIdStr) && deletedSubmissionsSet.has(String(toUUID(subIdStr))))
    ) {
      return false;
    }
    if (s.isDeleted || s.deleted || s.deleted_at) return false;

    const hwIdStr = String(s.hwId || '').trim();
    if (
      hwIdStr &&
      (deletedHwIdsSet.has(hwIdStr) || (toUUID(hwIdStr) && deletedHwIdsSet.has(String(toUUID(hwIdStr)))))
    ) {
      return false;
    }

    const c = s.correctCount ?? s.correct ?? 0;
    const w = s.wrongCount ?? s.wrong ?? 0;
    const e = s.emptyCount ?? s.blankCount ?? s.empty ?? 0;
    if (c === 0 && w === 0 && e === 0 && (!s.answers || s.answers.length === 0)) return false;

    const candIds = [
      s.testId,
      s.bookTestId,
      s.realTestId,
      s.metadata?.realTestId,
      s.metadata?.bookTestId,
      s.metadata?.testId,
      s.id
    ]
      .filter(Boolean)
      .map(String);

    let matchedBookTest = null;
    for (const cid of candIds) {
      matchedBookTest =
        allBookTestsMap.get(cid) ||
        allBookTestsMap.get(cid.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '')) ||
        (toUUID(cid) ? allBookTestsMap.get(toUUID(cid)) : null);
      if (matchedBookTest) break;
    }
    const matchedCurTest = allCurTestsMap.get(String(s.testId));
    const parentHw = (activeHomeworks || []).find(
      (h) =>
        String(h.id) === String(s.hwId) ||
        String(h.id) === String(s.testId) ||
        String(h.id) === String(s.id) ||
        (toUUID(h.id) &&
          String(toUUID(h.id)) === String(toUUID(s.hwId || s.testId || s.id)))
    );

    const candBookIds = [
      s.bookId,
      s.book_id,
      matchedBookTest?.bookId,
      s.metadata?.bookId,
      parentHw?.bookId,
      s.raw_data && s.raw_data.bookId
    ]
      .filter(Boolean)
      .map(String);

    const hasDeletedBookId = candBookIds.some((bid) => {
      const str = String(bid).trim();
      const u = toUUID(str);
      return deletedBookIdsSet.has(str) || (u && deletedBookIdsSet.has(String(u)));
    });
    if (hasDeletedBookId) return false;

    const isBookSubmission = Boolean(
      s.bookTestId ||
        s.bookId ||
        s.type === 'book' ||
        s.type === 'tracked_book' ||
        s.sourceType === 'tracked_book' ||
        s.sourceType === 'book' ||
        (s.testId && (String(s.testId).startsWith('tbt_') || String(s.testId).startsWith('bt_'))) ||
        (parentHw &&
          (parentHw.isBookAssignment ||
            parentHw.bookId ||
            String(parentHw.title || '').includes('(Tüm Kitap'))) ||
        String(s.testTitle || s.title || '').includes('(Tüm Kitap')
    );

    if (isBookSubmission) {
      const matchesActiveBook =
        (matchedBookTest && activeBookCheck.idSet.has(String(matchedBookTest.bookId))) ||
        candBookIds.some((bid) => activeBookCheck.idSet.has(bid)) ||
        Array.from(activeBookCheck.titleSet).some((bt) => {
          if (bt.length < 4) return false;
          const fullTitle =
            `${s.testTitle || ''} ${s.title || ''} ${parentHw?.title || ''}`.toLowerCase();
          return fullTitle.includes(bt);
        });
      if (!matchesActiveBook) return false;
    }

    const isRemedial = Boolean(
      s.isRemedial === true ||
        s.isRemedialTest === true ||
        s.isTeacherRemedial === true ||
        s.teacherAssigned === true ||
        s.sourceType === 'pdfSlicerRemedial' ||
        s.sourceType === 'pdfSlicer' ||
        s.sourceType === 'questionBank' ||
        s.sourceType === 'bank' ||
        s.type === 'remedial' ||
        s.type === 'remedialTest' ||
        String(s.testTitle || s.title || '').toLowerCase().includes('telafi') ||
        String(s.testTitle || s.title || '').toLowerCase().includes('kırpılmış') ||
        String(s.testTitle || s.title || '').toLowerCase().includes('kirpilmis')
    );

    if (isRemedial) return true;

    const isHwSub = Boolean(
      s.hwId || s.isHomework || (s.testId && !matchedBookTest && !matchedCurTest)
    );
    if (isHwSub && !parentHw) return false;
    if (s.bookTestId && !matchedBookTest && !parentHw && !s.hwId && !s.testTitle) return false;

    return true;
  });

  const hwSubs = [];
  (activeHomeworks || []).forEach((hw) => {
    if (!hw) return;
    (hw.submissions || []).forEach((sub) => {
      const sid = sub.studentId || sub.student_id || sub.userId || sub.user_id;
      if (!isMatchStudent(sid)) return;
      const subIdStr = String(sub.id || '');
      if (subIdStr.startsWith('draft_') || sub.status === 'in_progress' || sub.status === 'draft') {
        return;
      }
      if (sub.isSubmitted === false) return;
      if (
        deletedSubmissionsSet.has(subIdStr) ||
        (toUUID(subIdStr) && deletedSubmissionsSet.has(String(toUUID(subIdStr))))
      ) {
        return;
      }

      const subBookIds = [
        sub.bookId,
        hw.bookId,
        sub.raw_data && sub.raw_data.bookId,
        hw.raw_data && hw.raw_data.bookId
      ]
        .filter(Boolean)
        .map(String);
      if (
        subBookIds.some(
          (bid) => deletedBookIdsSet.has(bid) || (toUUID(bid) && deletedBookIdsSet.has(String(toUUID(bid))))
        )
      ) {
        return;
      }

      const alreadyExists = baseSubs.some(
        (s) =>
          String(s.hwId || s.testId || s.id) === String(hw.id) ||
          (toUUID(s.hwId || s.testId || s.id) &&
            String(toUUID(s.hwId || s.testId || s.id)) === String(toUUID(hw.id)))
      );

      if (!alreadyExists) {
        hwSubs.push({
          id: `hw_sub_${hw.id}_${studentIdStr}`,
          hwId: hw.id,
          testId: sub.testId || sub.bookTestId || hw.id,
          bookTestId: sub.bookTestId || null,
          bookId: sub.bookId || hw.bookId || null,
          testTitle: sub.testTitle || sub.testName || sub.title || hw.title,
          testName: sub.testName || sub.testTitle || sub.title || '',
          subject: hw.subject || sub.subject,
          unit: sub.unit || hw.unit || hw.unitName || '',
          topic: sub.topic || hw.topic || hw.topicName || '',
          studentId: studentIdStr,
          score: sub.score,
          submittedAt:
            sub.completedAt || sub.submittedAt || sub.createdAt || new Date().toISOString(),
          isHomework: true,
          type: hw.type || 'homework',
          totalQuestions: hw.totalQuestions || sub.totalQuestions || 0,
          correctCount: sub.correctCount,
          wrongCount: sub.wrongCount,
          blankCount: sub.blankCount,
          answers: sub.answers || sub.studentAnswers || []
        });
      }
    });
  });

  const allSubmissions = [...baseSubs, ...hwSubs];

  const testGroupedSubmissions = allSubmissions
    .filter(Boolean)
    .map((sub) => {
      const wrongQuestions = [];
      const blankQuestions = [];
      let correctCount = 0;

      let rawAnswers = [];
      if (Array.isArray(sub.answers)) rawAnswers = sub.answers;
      else if (Array.isArray(sub.studentAnswers)) rawAnswers = sub.studentAnswers;
      else if (typeof sub.answers === 'string') {
        try {
          rawAnswers = JSON.parse(sub.answers);
        } catch {}
      } else if (typeof sub.studentAnswers === 'string') {
        try {
          rawAnswers = JSON.parse(sub.studentAnswers);
        } catch {}
      }
      if (!Array.isArray(rawAnswers)) rawAnswers = [];

      if (rawAnswers.length > 0) {
        rawAnswers.forEach((ans, idx) => {
          if (!ans) return;
          const qNum =
            ans.subIndex !== undefined ? ans.subIndex + 1 : ans.questionNo || idx + 1;
          if (ans.isCorrect === true) {
            correctCount++;
          } else if (ans.isCorrect === false) {
            const isBlank =
              ans.userAnswer === null ||
              ans.userAnswer === undefined ||
              ans.userAnswer === '' ||
              (typeof ans.userAnswer === 'string' && ans.userAnswer.trim() === '');
            if (isBlank) {
              blankQuestions.push({ qNum, questionId: ans.questionId, subIndex: ans.subIndex });
            } else {
              wrongQuestions.push({ qNum, questionId: ans.questionId, subIndex: ans.subIndex });
            }
          }
        });
      } else {
        const wCount = sub.wrongCount !== undefined ? sub.wrongCount : sub.wrong_count || 0;
        const eCount =
          sub.emptyCount !== undefined ? sub.emptyCount : sub.empty_count || sub.blankCount || 0;
        correctCount = sub.correctCount !== undefined ? sub.correctCount : sub.correct_count || 0;
        for (let i = 1; i <= wCount; i++) wrongQuestions.push({ qNum: i });
        for (let j = 1; j <= eCount; j++) blankQuestions.push({ qNum: wCount + j });
      }

      const candIds = [
        sub.testId,
        sub.bookTestId,
        sub.realTestId,
        sub.metadata?.realTestId,
        sub.metadata?.bookTestId,
        sub.metadata?.testId,
        sub.id
      ]
        .filter(Boolean)
        .map(String);

      let matchedBookTest = null;
      for (const cid of candIds) {
        matchedBookTest =
          allBookTestsMap.get(cid) ||
          allBookTestsMap.get(cid.replace(/^tbt_/, '').replace(/^bt_/, '').replace(/^q_/, '')) ||
          (toUUID(cid) ? allBookTestsMap.get(toUUID(cid)) : null);
        if (matchedBookTest) break;
      }

      const matchedHw = (activeHomeworks || []).find(
        (h) =>
          String(h.id) === String(sub.hwId) ||
          String(h.id) === String(sub.testId) ||
          String(h.id) === String(sub.id) ||
          (toUUID(h.id) &&
            String(toUUID(h.id)) === String(toUUID(sub.hwId || sub.testId || sub.id)))
      );

      let matchedCurTest = null;
      for (const cid of candIds) {
        matchedCurTest = allCurTestsMap.get(cid);
        if (matchedCurTest) break;
      }

      const candBookIds = [
        sub.bookId,
        matchedBookTest?.bookId,
        sub.metadata?.bookId,
        matchedHw?.bookId
      ]
        .filter(Boolean)
        .map(String);

      const isAnyBookDeleted = candBookIds.some((bid) => {
        const str = String(bid).trim();
        const u = toUUID(str);
        return deletedBookIdsSet.has(str) || (u && deletedBookIdsSet.has(String(u)));
      });

      let matchedBook = null;
      if (!isAnyBookDeleted) {
        matchedBook = (activeBooks || []).find((b) =>
          candBookIds.some(
            (bid) => String(b.id) === bid || (toUUID(b.id) && toUUID(b.id) === toUUID(bid))
          )
        );
        if (!matchedBook && (matchedHw?.title || sub.testTitle || sub.title)) {
          const titleStr =
            `${matchedHw?.title || ''} ${sub.testTitle || ''} ${sub.title || ''}`.toLowerCase();
          matchedBook = (activeBooks || []).find((b) => {
            const btClean = String(b.title || '')
              .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
              .replace(/\s*\(Tüm Kitap\)/gi, '')
              .trim()
              .toLowerCase();
            return btClean.length >= 4 && titleStr.includes(btClean);
          });
        }
      }

      if (!matchedBookTest && matchedBook) {
        for (const s of matchedBook.subjects || []) {
          const found = (s.tests || []).find((t) =>
            candIds.some(
              (cid) =>
                String(t.id) === cid ||
                String(t.id).replace(/^tbt_/, '').replace(/^bt_/, '') ===
                  cid.replace(/^tbt_/, '').replace(/^bt_/, '')
            )
          );
          if (found) {
            matchedBookTest = {
              id: found.id,
              testId: found.id,
              testName: found.name || found.title || 'Test',
              bookTitle: matchedBook.title,
              bookId: matchedBook.id,
              subject: s.name || matchedBook.subject,
              unit: s.name,
              topic: '',
              orderIndex: Number(found.order ?? 1)
            };
            break;
          }
          for (const tp of s.topics || []) {
            const foundTp = (tp.tests || []).find((t) =>
              candIds.some(
                (cid) =>
                  String(t.id) === cid ||
                  String(t.id).replace(/^tbt_/, '').replace(/^bt_/, '') ===
                    cid.replace(/^tbt_/, '').replace(/^bt_/, '')
              )
            );
            if (foundTp) {
              matchedBookTest = {
                id: foundTp.id,
                testId: foundTp.id,
                testName: foundTp.name || foundTp.title || 'Test',
                bookTitle: matchedBook.title,
                bookId: matchedBook.id,
                subject: s.name || matchedBook.subject,
                unit: s.name,
                topic: tp.name,
                orderIndex: Number(foundTp.order ?? 1)
              };
              break;
            }
          }
          if (matchedBookTest) break;
        }
      }

      let specificTestName =
        matchedBookTest?.testName ||
        sub.testName ||
        sub.metadata?.testName ||
        sub.metadata?.name ||
        '';
      if (
        specificTestName.includes('(Tüm Kitap Görevi)') ||
        specificTestName.includes('(Tüm Kitap)')
      ) {
        specificTestName = '';
      }
      if (!specificTestName) {
        const tTitle = sub.testTitle || sub.title || sub.metadata?.testTitle || '';
        if (tTitle.includes('—')) {
          const parts = tTitle.split('—').map((p) => p.trim());
          const lastPart = parts[parts.length - 1];
          if (lastPart && !lastPart.includes('(Tüm Kitap')) specificTestName = lastPart;
        } else if (!tTitle.includes('(Tüm Kitap Görevi)') && !tTitle.includes('(Tüm Kitap)')) {
          specificTestName = tTitle;
        }
      }

      const isGeneric =
        !specificTestName ||
        ['test sınavı', 'test sinavi', 'test', 'ödev', 'odev'].includes(
          specificTestName.trim().toLowerCase()
        );

      if (isGeneric || !specificTestName) {
        for (const cid of candIds) {
          const m = String(cid).match(
            /(Test[-\s]?\d+|Yeni Nesil[-\s]?\d+|Ü\.?\s?Değ\.?[-\s]?\d+|Ünite Değerlendirme[-\s]?\d+)/i
          );
          if (m && !m[0].includes('Tüm Kitap')) {
            specificTestName = m[0].replace(/Ünite Değerlendirme/i, 'Ü. Değ.');
            break;
          }
          const numMatch = String(cid).match(/_(\d+)$/);
          if (numMatch) {
            specificTestName = `Test ${numMatch[1]}`;
            break;
          }
        }
      }

      const cleanBookTitle = (
        matchedBook?.title ||
        matchedBookTest?.bookTitle ||
        matchedHw?.title ||
        ''
      )
        .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
        .replace(/\s*\(Tüm Kitap\)/gi, '')
        .replace(/\s*\(Kendi Eklediğim\)/gi, '')
        .trim();

      let resolvedTitle = '';
      if (cleanBookTitle && specificTestName && !isGeneric) {
        resolvedTitle = `${cleanBookTitle} — ${specificTestName}`;
      } else if (specificTestName && !isGeneric) {
        resolvedTitle = specificTestName;
      } else if (matchedCurTest?.title) {
        resolvedTitle = matchedCurTest.title;
      } else if (matchedHw?.title && !matchedHw.title.includes('(Tüm Kitap')) {
        resolvedTitle = matchedHw.title;
      } else if (cleanBookTitle) {
        resolvedTitle = specificTestName
          ? `${cleanBookTitle} — ${specificTestName}`
          : `${cleanBookTitle} — Test`;
      } else if (matchedHw?.subject) {
        resolvedTitle = `${matchedHw.subject} Ödevi`;
      } else {
        resolvedTitle = 'Sınav Testi';
      }

      let subject =
        matchedBookTest?.subject ||
        matchedHw?.subject ||
        matchedCurTest?.subject ||
        (sub.subject && sub.subject !== 'Genel' ? sub.subject : '');

      const directMatched = checkSubjectName(subject);
      if (directMatched) {
        subject = directMatched;
      } else {
        const titleMatched = checkSubjectName(
          `${resolvedTitle} ${matchedHw?.title || ''} ${sub.topic || ''}`
        );
        subject = titleMatched || (SUBJECT_CONFIG[subject] ? subject : 'Matematik');
      }

      let unit =
        sub.unit ||
        sub.unitName ||
        matchedBookTest?.unit ||
        matchedHw?.unit ||
        matchedHw?.unitName ||
        matchedCurTest?.unit ||
        '';
      let topic =
        sub.topic ||
        sub.topicName ||
        matchedBookTest?.topic ||
        matchedHw?.topic ||
        matchedHw?.topicName ||
        matchedCurTest?.topic ||
        '';

      if (
        unit &&
        (isSubjectName(unit) || unit.toLowerCase().trim() === subject.toLowerCase().trim())
      ) {
        if (topic) {
          unit = topic;
          topic = '';
        } else {
          unit = '';
        }
      }

      if (
        topic &&
        (topic.toLowerCase().includes('ünite') || topic.toLowerCase().includes('unite') || !unit)
      ) {
        unit = topic;
        topic = '';
      }

      if (!unit && Array.isArray(sub.answers)) {
        for (const ans of sub.answers) {
          const uCandidate = ans.unit || ans.unitName;
          if (uCandidate && !isSubjectName(uCandidate)) {
            unit = uCandidate;
            break;
          }
          if (ans.questionId && bankQuestions?.length > 0) {
            const bq = bankQuestions.find(
              (q) =>
                String(q.id) === String(ans.questionId) ||
                (toUUID(q.id) && String(toUUID(q.id)) === String(ans.questionId))
            );
            const bqCandidate = bq?.unit || bq?.unitName;
            if (bqCandidate && !isSubjectName(bqCandidate)) {
              unit = bqCandidate;
              break;
            }
          }
        }
      }

      if (!topic && Array.isArray(sub.answers)) {
        for (const ans of sub.answers) {
          const tCandidate = ans.topic || ans.topicName;
          if (tCandidate && tCandidate !== unit && !isSubjectName(tCandidate)) {
            topic = tCandidate;
            break;
          }
          if (ans.questionId && bankQuestions?.length > 0) {
            const bq = bankQuestions.find(
              (q) =>
                String(q.id) === String(ans.questionId) ||
                (toUUID(q.id) && String(toUUID(q.id)) === String(ans.questionId))
            );
            const bqTopic = bq?.topic || bq?.topicName;
            if (bqTopic && bqTopic !== unit && !isSubjectName(bqTopic)) {
              topic = bqTopic;
              break;
            }
          }
        }
      }

      if (
        topic &&
        (topic.toLowerCase().trim() === unit.toLowerCase().trim() || isSubjectName(topic))
      ) {
        topic = '';
      }

      const isReviewed = reviewedSubSet.has(sub.id);
      const dateStr =
        sub.submittedAt || sub.createdAt || sub.created_at || new Date().toISOString();
      const totQ =
        sub.totalQuestions ||
        rawAnswers.length ||
        wrongQuestions.length + blankQuestions.length + correctCount ||
        10;

      return {
        ...sub,
        testTitle: resolvedTitle,
        subject,
        unit,
        topic,
        bookId: matchedBook?.id || matchedBookTest?.bookId || sub.bookId || null,
        bookTitle: cleanBookTitle,
        specificTestName: specificTestName || resolvedTitle,
        orderIndex:
          matchedBookTest?.orderIndex ??
          matchedCurTest?.orderIndex ??
          (parseInt((resolvedTitle || '').replace(/\D/g, ''), 10) || 9999),
        submittedAt: dateStr,
        wrongQuestions,
        blankQuestions,
        correctCount:
          correctCount || Math.max(0, totQ - wrongQuestions.length - blankQuestions.length),
        totalQuestions: totQ,
        isReviewed,
        hasErrors: wrongQuestions.length > 0 || blankQuestions.length > 0
      };
    });

  return { allSubmissions, testGroupedSubmissions };
}

export function computeAvailableBooks(testGroupedSubmissions = [], activeBooks = []) {
  const bMap = new Map();
  testGroupedSubmissions.forEach((sub) => {
    const bTitle = (sub.bookTitle || '').trim();
    const bId = sub.bookId || bTitle;
    if (!bTitle && !sub.bookId) return;

    const bIdStr = String(sub.bookId || '');
    const bTitleLower = bTitle.toLowerCase();
    const isActive = activeBooks.some((b) => {
      if (!b || b.isDeleted || b.deleted || b.deleted_at) return false;
      const bid = String(b.id || '');
      if (
        bIdStr &&
        (bid === bIdStr ||
          toUUID(bid) === toUUID(bIdStr) ||
          bid.replace(/^b_/, '') === bIdStr.replace(/^b_/, ''))
      ) {
        return true;
      }
      const bt = String(b.title || '')
        .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
        .replace(/\s*\(Tüm Kitap\)/gi, '')
        .trim()
        .toLowerCase();
      return bt && (bt === bTitleLower || bTitleLower.includes(bt) || bt.includes(bTitleLower));
    });
    if (!isActive) return;

    const key = String(bId);
    if (!bMap.has(key)) {
      bMap.set(key, {
        id: key,
        bookId: sub.bookId,
        title: bTitle || 'Kitap',
        totalTests: 0,
        totalWrong: 0,
        totalBlank: 0,
        totalMistakes: 0
      });
    }
    const item = bMap.get(key);
    item.totalTests += 1;
    const wCount = sub.wrongQuestions?.length || 0;
    const bCount = sub.blankQuestions?.length || 0;
    item.totalWrong += wCount;
    item.totalBlank += bCount;
    item.totalMistakes += wCount + bCount;
  });

  return Array.from(bMap.values()).sort((a, b) => b.totalTests - a.totalTests);
}

export function filterAndSortWaSubmissions({
  currentTabBaseList = [],
  selectedSubject = 'Tümü',
  searchQuery = '',
  wrongOnlyFilter = false,
  sortBy = 'date_desc',
  selectedBookId = 'all',
  activeBooks = [],
  activeBookTests = []
}) {
  const q = searchQuery.toLowerCase().trim();
  const list = currentTabBaseList.filter((sub) => {
    const textMatch =
      !q ||
      (sub.testTitle || '').toLowerCase().includes(q) ||
      (sub.subject || '').toLowerCase().includes(q) ||
      (sub.unit || '').toLowerCase().includes(q) ||
      (sub.topic || '').toLowerCase().includes(q) ||
      (sub.bookTitle || '').toLowerCase().includes(q);
    const subjectMatch =
      !selectedSubject || selectedSubject === 'Tümü' || sub.subject === selectedSubject;
    const wrongMatch = !wrongOnlyFilter || (sub.wrongQuestions?.length || 0) > 0;
    const bookMatch =
      !selectedBookId ||
      selectedBookId === 'all' ||
      String(sub.bookId) === String(selectedBookId) ||
      String(sub.bookTitle).toLowerCase() === String(selectedBookId).toLowerCase() ||
      (sub.testTitle && sub.testTitle.toLowerCase().includes(String(selectedBookId).toLowerCase()));
    return textMatch && subjectMatch && wrongMatch && bookMatch;
  });

  if (sortBy === 'book_order') {
    return sortItemsByBookOrder(list, activeBooks, activeBookTests);
  }

  return [...list].sort((a, b) => {
    if (sortBy === 'date_asc') {
      return new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0);
    }
    if (sortBy === 'wrong_desc') {
      return (b.wrongQuestions?.length || 0) - (a.wrongQuestions?.length || 0);
    }
    return new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0);
  });
}

export function computeBookSequentialMistakes({
  filteredTestSubmissions = [],
  activeBooks = [],
  activeBookTests = [],
  bankQuestions = [],
  sortBy
}) {
  const orderedSubs =
    sortBy === 'book_order'
      ? filteredTestSubmissions
      : sortItemsByBookOrder(filteredTestSubmissions, activeBooks, activeBookTests);

  const questionsList = [];
  (orderedSubs || []).forEach((sub) => {
    if (!sub) return;
    let rawAnswers = [];
    if (Array.isArray(sub.answers)) rawAnswers = sub.answers;
    else if (Array.isArray(sub.studentAnswers)) rawAnswers = sub.studentAnswers;
    else if (typeof sub.answers === 'string') {
      try {
        rawAnswers = JSON.parse(sub.answers);
      } catch {}
    } else if (typeof sub.studentAnswers === 'string') {
      try {
        rawAnswers = JSON.parse(sub.studentAnswers);
      } catch {}
    }
    if (!Array.isArray(rawAnswers)) rawAnswers = [];

    const testName =
      sub.specificTestName ||
      (sub.testTitle?.includes('—') ? sub.testTitle.split('—').slice(1).join('—').trim() : sub.testTitle) ||
      'Test';

    const pushEntry = (qItem, isWrong) => {
      if (!qItem) return;
      const ans =
        rawAnswers.find((a, idx) => {
          if (!a) return false;
          const qNum = a.subIndex !== undefined ? a.subIndex + 1 : a.questionNo || idx + 1;
          return qNum === qItem.qNum;
        }) || {};
      const bq =
        ans.questionId && Array.isArray(bankQuestions)
          ? bankQuestions.find(
              (q) =>
                q &&
                (String(q.id) === String(ans.questionId) ||
                  (toUUID(q.id) && String(toUUID(q.id)) === String(ans.questionId)))
            )
          : null;
      questionsList.push({
        subId: sub.id,
        testId: sub.testId,
        testName,
        bookTitle: sub.bookTitle,
        subject: sub.subject,
        unit: sub.unit,
        topic: sub.topic,
        qNum: qItem.qNum,
        userAnswer: isWrong ? ans.userAnswer || 'Yanlış' : 'Boş Bırakıldı',
        correctAnswer: ans.correctAnswer || ans.key || bq?.correctAnswer || bq?.answer || '',
        isWrong,
        imageUrl: ans.imageUrl || ans.image || ans.photoUrl || bq?.imageUrl || bq?.image || bq?.photoUrl || null,
        questionText: ans.questionText || ans.text || bq?.questionText || bq?.text || null,
        submittedAt: sub.submittedAt
      });
    };

    (sub.wrongQuestions || []).forEach((wq) => pushEntry(wq, true));
    (sub.blankQuestions || []).forEach((bq) => pushEntry(bq, false));
  });

  return questionsList;
}

export function exportBookMistakesCSV(bookTitleName, subsToExport, activeBooks, activeBookTests) {
  const rows = [
    ['Kitap Adı', 'Ders', 'Ünite', 'Konu', 'Test Adı', 'Soru No', 'Öğrenci Cevabı', 'Doğru Cevap', 'Durum', 'Tarih']
  ];
  const orderedSubs = sortItemsByBookOrder(subsToExport || [], activeBooks, activeBookTests);

  orderedSubs.forEach((sub) => {
    if (!sub) return;
    const rawAnswers = Array.isArray(sub.answers)
      ? sub.answers
      : Array.isArray(sub.studentAnswers)
      ? sub.studentAnswers
      : [];
    const testName =
      sub.specificTestName ||
      (sub.testTitle?.includes('—') ? sub.testTitle.split('—').slice(1).join('—').trim() : sub.testTitle) ||
      'Test';

    const appendRow = (item, label) => {
      if (!item) return;
      const ans =
        rawAnswers.find((a, idx) => {
          if (!a) return false;
          const qNum = a.subIndex !== undefined ? a.subIndex + 1 : a.questionNo || idx + 1;
          return qNum === item.qNum;
        }) || {};
      rows.push([
        sub.bookTitle || bookTitleName || 'Kitap',
        sub.subject || '',
        sub.unit || '',
        sub.topic || '',
        testName,
        `Soru ${item.qNum}`,
        label === 'Boş' ? 'Boş' : ans.userAnswer || 'Yanlış',
        ans.correctAnswer || ans.key || '',
        label,
        sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString('tr-TR') : ''
      ]);
    };

    (sub.wrongQuestions || []).forEach((wq) => appendRow(wq, 'Yanlış'));
    (sub.blankQuestions || []).forEach((bq) => appendRow(bq, 'Boş'));
  });

  const csvContent =
    '\uFEFF' +
    rows
      .map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const cleanName = (bookTitleName || 'Kitap_Yanlislari').replace(
    /[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_]/g,
    '_'
  );
  link.setAttribute('download', `${cleanName}_Sıralı_Yanlışlar.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function computeAllFlatWrongQuestions({
  testGroupedSubmissions = [],
  remedialTests = [],
  submissions = [],
  bankQuestions = [],
  allStudentIds
}) {
  const list = [];
  const seenKeys = new Set();
  const remedialMap = new Map();

  (remedialTests || []).forEach((rt) => {
    if (rt?.id) {
      remedialMap.set(String(rt.id), rt);
      if (toUUID(rt.id)) remedialMap.set(String(toUUID(rt.id)), rt);
    }
  });

  (testGroupedSubmissions || []).forEach((sub) => {
    const subIdStr = String(sub.testId || sub.hwId || sub.id || '');
    const subTitle = String(sub.testTitle || sub.title || 'Test');
    const titleLower = subTitle.toLowerCase();
    const matchedRemedial =
      remedialMap.get(subIdStr) ||
      (sub.metadata?.realTestId ? remedialMap.get(String(sub.metadata.realTestId)) : null) ||
      (sub.testId ? remedialMap.get(String(sub.testId)) : null) ||
      (sub.hwId ? remedialMap.get(String(sub.hwId)) : null);

    const isRemedial = Boolean(
      matchedRemedial ||
        sub.isRemedialTest === true ||
        sub.isRemedial === true ||
        sub.isTeacherRemedial === true ||
        sub.teacherAssigned === true ||
        sub.sourceType === 'pdfSlicerRemedial' ||
        sub.sourceType === 'pdfSlicer' ||
        sub.type === 'remedial' ||
        sub.type === 'remedialTest' ||
        sub.taskType === 'remedialTest' ||
        titleLower.includes('telafi') ||
        titleLower.includes('kırpılmış') ||
        titleLower.includes('kirpilmis')
    );
    if (!isRemedial) return;

    const testSourceObj = matchedRemedial || sub;
    const resolvedQuestions =
      testSourceObj?.questionsList?.length > 0
        ? testSourceObj.questionsList
        : resolveTestQuestions(testSourceObj, bankQuestions || []);

    (sub.wrongQuestions || []).forEach((wq) => {
      const qNum = wq.qNum || 1;
      const qIdx = typeof qNum === 'number' ? qNum - 1 : 0;
      const resolvedQ = resolvedQuestions[qIdx] || {};
      const qKey = `${sub.id || subIdStr}_${qNum}`;
      if (seenKeys.has(qKey)) return;
      seenKeys.add(qKey);

      const qOptions = resolvedQ.options || wq.options || ['A', 'B', 'C', 'D', 'E'];
      const qCorrect =
        resolvedQ.correctAnswer !== undefined
          ? resolvedQ.correctAnswer
          : typeof resolvedQ.correctAnswerLetter === 'string'
          ? resolvedQ.correctAnswerLetter.toUpperCase().charCodeAt(0) - 65
          : wq.correctAnswer ?? 0;

      list.push({
        id: qKey,
        questionId: wq.questionId || qKey,
        testId: sub.id || subIdStr,
        testTitle: sub.testTitle || subTitle,
        subject: sub.subject || resolvedQ.subject || 'Ders',
        questionNo: qNum,
        questionText:
          resolvedQ.questionText ||
          resolvedQ.text ||
          resolvedQ.title ||
          wq.questionText ||
          `${subTitle} — Soru ${qNum}`,
        options: qOptions,
        optionCount: resolvedQ.optionCount || qOptions.length || 5,
        correctAnswer: qCorrect,
        correctAnswerLetter: resolvedQ.correctAnswerLetter || String.fromCharCode(65 + qCorrect),
        imageUrl:
          resolvedQ.imageUrl ||
          wq.imageUrl ||
          (Array.isArray(testSourceObj?.imageUrls) ? testSourceObj.imageUrls[qIdx] : null) ||
          (testSourceObj?.imageUrl && qIdx === 0 ? testSourceObj.imageUrl : null) ||
          null,
        isRemedialTest: true,
        isQuestionBank: false
      });
    });
  });

  (remedialTests || []).forEach((test) => {
    const sub = (submissions || []).find((s) => {
      if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
      const sStdId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
      const isMatchStudent =
        allStudentIds.has(sStdId) || (toUUID(sStdId) && allStudentIds.has(toUUID(sStdId)));
      if (!isMatchStudent) return false;
      return (
        String(s.testId) === String(test.id) ||
        String(s.id) === String(test.id) ||
        (toUUID(test.id) && toUUID(s.testId) === toUUID(test.id)) ||
        (s.metadata?.realTestId && String(s.metadata.realTestId) === String(test.id))
      );
    });
    if (!sub) return;

    const rawAnswers = sub.answers || sub.studentAnswers || [];
    const resolvedQuestions =
      test.questionsList?.length > 0
        ? test.questionsList
        : resolveTestQuestions(test, bankQuestions || []);

    const wrongList = [];
    if (Array.isArray(rawAnswers) && rawAnswers.length > 0) {
      rawAnswers.forEach((ans, idx) => {
        const qNum = ans.subIndex !== undefined ? ans.subIndex + 1 : ans.questionNo || idx + 1;
        if (ans.isCorrect === false) wrongList.push({ qNum, questionId: ans.questionId, ...ans });
      });
    } else {
      const wCount = sub.wrongCount !== undefined ? sub.wrongCount : sub.wrong_count || 0;
      for (let i = 1; i <= wCount; i++) wrongList.push({ qNum: i });
    }

    wrongList.forEach((wq) => {
      const qNum = wq.qNum || 1;
      const qIdx = typeof qNum === 'number' ? qNum - 1 : 0;
      const resolvedQ = resolvedQuestions[qIdx] || {};
      const qKey = `${test.id}_${qNum}`;
      if (seenKeys.has(qKey)) return;
      seenKeys.add(qKey);

      const qOptions = resolvedQ.options || wq.options || ['A', 'B', 'C', 'D', 'E'];
      const qCorrect =
        resolvedQ.correctAnswer !== undefined
          ? resolvedQ.correctAnswer
          : typeof resolvedQ.correctAnswerLetter === 'string'
          ? resolvedQ.correctAnswerLetter.toUpperCase().charCodeAt(0) - 65
          : wq.correctAnswer ?? 0;

      list.push({
        id: qKey,
        questionId: wq.questionId || qKey,
        testId: test.id,
        testTitle: test.title || test.name || 'Özel Telafi Testi',
        subject: test.subject || resolvedQ.subject || 'Ders',
        questionNo: qNum,
        questionText:
          resolvedQ.questionText ||
          resolvedQ.text ||
          resolvedQ.title ||
          wq.questionText ||
          `${test.title || test.name || 'Telafi Testi'} — Soru ${qNum}`,
        options: qOptions,
        optionCount: resolvedQ.optionCount || qOptions.length || 5,
        correctAnswer: qCorrect,
        correctAnswerLetter: resolvedQ.correctAnswerLetter || String.fromCharCode(65 + qCorrect),
        imageUrl:
          resolvedQ.imageUrl ||
          wq.imageUrl ||
          (Array.isArray(test.imageUrls) ? test.imageUrls[qIdx] : null) ||
          (test.imageUrl && qIdx === 0 ? test.imageUrl : null) ||
          null,
        isRemedialTest: true,
        isQuestionBank: false
      });
    });
  });

  return list;
}

export function computeRemedialTestsLeitnerData({
  remedialTests = [],
  submissions = [],
  allStudentIds
}) {
  const boxCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const categorizedTests = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const allEnrichedTests = [];

  (remedialTests || []).forEach((test) => {
    const testSubs = (submissions || [])
      .filter((s) => {
        if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
        const sStdId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
        const isMatchStudent =
          allStudentIds.has(sStdId) || (toUUID(sStdId) && allStudentIds.has(toUUID(sStdId)));
        if (!isMatchStudent) return false;
        const sTestId = String(s.testId || s.hwId || s.metadata?.realTestId || '');
        const tId = String(test.id || test.testId || '');
        return Boolean(
          sTestId && (sTestId === tId || (toUUID(tId) && toUUID(sTestId) === toUUID(tId)))
        );
      })
      .sort(
        (a, b) =>
          new Date(a.submittedAt || a.createdAt || 0) -
          new Date(b.submittedAt || b.createdAt || 0)
      );

    const totalQ = Number(
      test.questionCount || test.totalQuestions || test.questionsList?.length || 1
    );
    const solveCount = testSubs.length;

    const stageResults = [1, 2, 3, 4, 5].map((stgNum) => {
      const subForStage = testSubs[stgNum - 1] || null;
      if (!subForStage) return null;
      const c = subForStage.correctCount ?? subForStage.correct_count ?? subForStage.correct ?? 0;
      const w = subForStage.wrongCount ?? subForStage.wrong_count ?? subForStage.wrong ?? 0;
      const e =
        subForStage.emptyCount ??
        subForStage.blankCount ??
        subForStage.empty ??
        Math.max(0, totalQ - c - w);
      const net = subForStage.net ?? subForStage.netScore ?? Number(Math.max(0, c - w / 3).toFixed(2));
      const pct = subForStage.scorePercentage ?? (totalQ > 0 ? Math.round((c / totalQ) * 100) : 0);
      return {
        stage: stgNum,
        submissionId: subForStage.id,
        correct: c,
        wrong: w,
        blank: e,
        net,
        scorePercentage: pct,
        date: subForStage.submittedAt || subForStage.createdAt,
        subObj: subForStage
      };
    });

    const latestSub = testSubs.length > 0 ? testSubs[testSubs.length - 1] : null;
    const latestStageResult = latestSub ? stageResults[testSubs.length - 1] : null;
    const isMastered =
      latestStageResult?.scorePercentage === 100 ||
      (latestStageResult && latestStageResult.wrong === 0 && latestStageResult.blank === 0);

    let activeBoxLevel = 1;
    if (isMastered || solveCount >= 4) activeBoxLevel = 5;
    else if (solveCount === 1) activeBoxLevel = 2;
    else if (solveCount === 2) activeBoxLevel = 3;
    else if (solveCount === 3) activeBoxLevel = 4;

    const enrichedItem = {
      ...test,
      solveCount,
      isSolved: solveCount > 0,
      isMastered,
      activeBoxLevel,
      totalQuestions: totalQ,
      stageResults,
      latestStageResult,
      submissions: testSubs,
      latestSub
    };

    allEnrichedTests.push(enrichedItem);
    boxCounts[activeBoxLevel] = (boxCounts[activeBoxLevel] || 0) + 1;
    categorizedTests[activeBoxLevel].push(enrichedItem);
  });

  return {
    boxCounts,
    categorizedTests,
    allEnrichedTests,
    totalTests: allEnrichedTests.length
  };
}

export function computeOverallMistakeStats({
  allSubmissions = [],
  activeHomeworks = [],
  studentErrors = [],
  currentWrongCount = 0,
  currentBlankCount = 0,
  studentId
}) {
  const studentIdStr = String(studentId || '');
  const studentUuidStr = String(toUUID(studentIdStr) || '');

  const reasonDefs = {
    '⚡ İşlem Hatası': { key: '⚡ İşlem Hatası', count: 0, color: '#f59e0b' },
    '⚠️ Dikkat / Yanlış Okuma': { key: '⚠️ Dikkat / Yanlış Okuma', count: 0, color: '#f43f5e' },
    '📖 Formül / Bilgi Unutuldu': { key: '📖 Formül / Bilgi Unutuldu', count: 0, color: '#3b82f6' },
    '🧠 Konu Eksiği Var': { key: '🧠 Konu Eksiği Var', count: 0, color: '#8b5cf6' },
    '🧩 Soru Tarzını Anlamadım': { key: '🧩 Soru Tarzını Anlamadım', count: 0, color: '#ec4899' },
    '⏱️ Zaman Yetmedi': { key: '⏱️ Zaman Yetmedi', count: 0, color: '#10b981' }
  };

  const matchReason = (rawReason) =>
    Object.keys(reasonDefs).find(
      (rk) =>
        rawReason.includes(rk) ||
        rk.includes(rawReason) ||
        (rawReason.includes('İşlem') && rk.includes('İşlem')) ||
        (rawReason.includes('Dikkat') && rk.includes('Dikkat')) ||
        (rawReason.includes('Formül') && rk.includes('Formül')) ||
        (rawReason.includes('Konu') && rk.includes('Konu')) ||
        (rawReason.includes('Zaman') && rk.includes('Zaman'))
    );

  const questionsList = [];
  const countedKeys = new Set();

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('eTestMistakeReasons_')) {
        const valStr = localStorage.getItem(k);
        if (valStr) {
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
                    testTitle: 'Test / Ödev',
                    subject: subKey.includes('_') ? subKey.split('_')[0] : 'Genel',
                    qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
                    reason: matchedKey,
                    def: reasonDefs[matchedKey]
                  });
                }
              });
            }
          } catch {}
        }
      }
    }
  } catch {}

  (allSubmissions || []).forEach((sub) => {
    const isMatch =
      String(sub.studentId) === studentIdStr ||
      (studentUuidStr && String(sub.studentId) === studentUuidStr);
    if (!isMatch || !sub.mistakeReasons) return;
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
          testTitle: sub.testTitle || sub.title || 'Test / Deneme',
          subject: subKey.includes('_') ? subKey.split('_')[0] : sub.subject || 'Soru',
          qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
          reason: matchedKey,
          def: reasonDefs[matchedKey]
        });
      }
    });
  });

  (activeHomeworks || []).forEach((hw) => {
    (hw.submissions || []).forEach((hs) => {
      const isMatch =
        String(hs.studentId) === studentIdStr ||
        (studentUuidStr && String(hs.studentId) === studentUuidStr);
      if (!isMatch || !hs.mistakeReasons) return;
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
            testTitle: hw.title || 'Ödev / Test',
            subject: subKey.includes('_') ? subKey.split('_')[0] : hw.subject || 'Soru',
            qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
            reason: matchedKey,
            def: reasonDefs[matchedKey]
          });
        }
      });
    });
  });

  (studentErrors || []).forEach((err) => {
    if (!err.reason) return;
    const dedupeKey = `err_${err.id}`;
    if (countedKeys.has(dedupeKey)) return;
    countedKeys.add(dedupeKey);
    const matchedKey = matchReason(err.reason);
    if (matchedKey) {
      reasonDefs[matchedKey].count++;
      questionsList.push({
        id: dedupeKey,
        testTitle: err.testTitle || 'Hata Defteri',
        subject: err.subject || 'Soru',
        qNo: err.questionNo || '—',
        reason: matchedKey,
        def: reasonDefs[matchedKey]
      });
    }
  });

  const totalWrongAndBlank = currentWrongCount + currentBlankCount;
  const totalClassified = Object.values(reasonDefs).reduce((acc, r) => acc + r.count, 0);
  const unclassifiedCount = Math.max(0, totalWrongAndBlank - totalClassified);
  const sortedReasons = Object.values(reasonDefs).sort((a, b) => b.count - a.count);
  const topReason = sortedReasons[0]?.count > 0 ? sortedReasons[0] : null;

  const chartData = Object.values(reasonDefs).map((r) => ({
    name: r.key || '',
    shortName: (r.key || '').replace(/^[^\w\s\u00C0-\u017F]*\s*/, ''),
    count: Number(r.count) || 0,
    percentage: totalClassified > 0 ? Math.round(((r.count || 0) / totalClassified) * 100) : 0,
    color: r.color || '#3b82f6'
  }));

  return {
    reasonDefs,
    totalWrongAndBlank,
    totalClassified,
    unclassifiedCount,
    topReason,
    sortedReasons,
    questionsList,
    chartData
  };
}

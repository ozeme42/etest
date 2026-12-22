import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useStudyPlan } from '../../../context/StudyPlanContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useSchedule } from '../../../context/ScheduleContext';
import { useReading } from '../../../context/ReadingContext';
import { toUUID, isValidUUID } from '../../../services/supabaseService';
import { getRemedialLockStatus } from '../../../services/remedialSpacedRepetitionService';
import {
  isHomeworkForStudent,
  isSubmissionMatchingBookTest,
  isExamBook,
  sortItemsByBookOrder,
  getBookOrderSortMaps
} from '../../../utils/testResolver';
import { normalizeWeeklyProgram, checkIsTaskSolved, buildSolvedIndex } from '../../../utils/programHelpers';
import { parseDailyHabitList, WEEK_DAYS } from '../../goals/domain/goalsSelectors';

const EMPTY_HABIT_DAYS = { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false };

const extractHabitIdFromRoutine = (taskOrId, rawId = '') => {
  if (taskOrId && typeof taskOrId === 'object') {
    if (taskOrId.habitId) return String(taskOrId.habitId);
    if (taskOrId.isDailyHabit || taskOrId.taskType === 'rutin') {
      return String(taskOrId.id || rawId || '').replace(/^routine_/, '');
    }
    return '';
  }
  const idStr = String(taskOrId || rawId || '');
  if (idStr.startsWith('routine_')) return idStr.replace(/^routine_/, '');
  return '';
};

export const SUBJECT_ROW_THEMES = {
  'matematik':       { bg: '#f0f7ff', border: '#bfdbfe', accent: '#3b82f6', text: '#1d4ed8', badgeBg: '#dbeafe' },
  'türkçe':          { bg: '#fff1f2', border: '#fecdd3', accent: '#f43f5e', text: '#be123c', badgeBg: '#ffe4e6' },
  'fen':             { bg: '#f0fdf4', border: '#bbf7d0', accent: '#10b981', text: '#15803d', badgeBg: '#dcfce7' },
  'sosyal':          { bg: '#fffbeb', border: '#fde68a', accent: '#f59e0b', text: '#b45309', badgeBg: '#fef3c7' },
  'inkılap':         { bg: '#fff7ed', border: '#fed7aa', accent: '#ea580c', text: '#c2410c', badgeBg: '#ffedd5' },
  'ingilizce':       { bg: '#faf5ff', border: '#e9d5ff', accent: '#8b5cf6', text: '#6d28d9', badgeBg: '#f3e8ff' },
  'yabancı dil':     { bg: '#faf5ff', border: '#e9d5ff', accent: '#8b5cf6', text: '#6d28d9', badgeBg: '#f3e8ff' },
  'din':             { bg: '#ecfeff', border: '#a5f3fc', accent: '#06b6d4', text: '#0e7490', badgeBg: '#cffafe' },
  'geometri':        { bg: '#f0fdfa', border: '#99f6e4', accent: '#0d9488', text: '#0f766e', badgeBg: '#ccfbf1' },
  'fizik':           { bg: '#f5f3ff', border: '#ddd6fe', accent: '#6366f1', text: '#4338ca', badgeBg: '#ede9fe' },
  'kimya':           { bg: '#fdf4ff', border: '#f5d0fe', accent: '#c026d3', text: '#a21caf', badgeBg: '#fae8ff' },
  'biyoloji':        { bg: '#f0fdf4', border: '#a7f3d0', accent: '#059669', text: '#047857', badgeBg: '#d1fae5' },
  'tarih':           { bg: '#fffbeb', border: '#fed7aa', accent: '#d97706', text: '#9a3412', badgeBg: '#ffedd5' },
  'coğrafya':        { bg: '#f0fdf4', border: '#bbf7d0', accent: '#16a34a', text: '#166534', badgeBg: '#dcfce7' },
  'felsefe':         { bg: '#fdf2f8', border: '#fbcfe8', accent: '#ec4899', text: '#be185d', badgeBg: '#fce7f3' },
};

export const PALETTES_LIST = [
  { bg: '#f0f7ff', border: '#bfdbfe', accent: '#3b82f6', text: '#1d4ed8', badgeBg: '#dbeafe' },
  { bg: '#fff1f2', border: '#fecdd3', accent: '#f43f5e', text: '#be123c', badgeBg: '#ffe4e6' },
  { bg: '#f0fdf4', border: '#bbf7d0', accent: '#10b981', text: '#15803d', badgeBg: '#dcfce7' },
  { bg: '#faf5ff', border: '#e9d5ff', accent: '#8b5cf6', text: '#6d28d9', badgeBg: '#f3e8ff' },
  { bg: '#fffbeb', border: '#fde68a', accent: '#f59e0b', text: '#b45309', badgeBg: '#fef3c7' },
  { bg: '#ecfeff', border: '#a5f3fc', accent: '#06b6d4', text: '#0e7490', badgeBg: '#cffafe' },
];

export const getRowTheme = (subject, idx = 0) => {
  if (subject) {
    const sLower = String(subject).toLowerCase();
    for (const [key, val] of Object.entries(SUBJECT_ROW_THEMES)) {
      if (sLower.includes(key)) return val;
    }
  }
  return PALETTES_LIST[idx % PALETTES_LIST.length];
};

export const DAYS_OF_WEEK = [
  { key: 'Pzt', name: 'Pazartesi', short: 'Pzt', icon: '⚡', color: '#4f46e5', bg: '#eef2ff' },
  { key: 'Sal', name: 'Salı', short: 'Sal', icon: '🎯', color: '#0891b2', bg: '#ecfeff' },
  { key: 'Çrş', name: 'Çarşamba', short: 'Çrş', icon: '🌿', color: '#059669', bg: '#ecfdf5' },
  { key: 'Prş', name: 'Perşembe', short: 'Prş', icon: '🔥', color: '#d97706', bg: '#fffbeb' },
  { key: 'Cum', name: 'Cuma', short: 'Cum', icon: '✨', color: '#7c3aed', bg: '#faf5ff' },
  { key: 'Cts', name: 'Cumartesi', short: 'Cts', icon: '🚀', color: '#e11d48', bg: '#fff1f2' },
  { key: 'Paz', name: 'Pazar', short: 'Paz', icon: '🏖️', color: '#2563eb', bg: '#eff6ff' }
];

export function formatLocalYMD(d) {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function extractItemYMD(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    const str = item.trim();
    const isoMatch = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    const trMatch = str.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (trMatch) return `${trMatch[3]}-${trMatch[2].padStart(2, '0')}-${trMatch[1].padStart(2, '0')}`;
    return null;
  }
  if (item instanceof Date && !isNaN(item.getTime())) {
    return formatLocalYMD(item);
  }
  if (typeof item !== 'object') return null;

  const candidates = [
    item.singleDate,
    item.specificDate,
    item.scheduledDate,
    item.date,
    item.targetDate,
    item.dueDate,
    item.assignedDueDate,
    item.time,
    item.saat,
    item.note
  ];

  for (const val of candidates) {
    if (!val) continue;
    if (val instanceof Date && !isNaN(val.getTime())) {
      const res = formatLocalYMD(val);
      if (res) return res;
    }
    const str = String(val).trim();
    const isoMatch = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    const trMatch = str.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (trMatch) {
      const d = trMatch[1].padStart(2, '0');
      const m = trMatch[2].padStart(2, '0');
      const y = trMatch[3];
      return `${y}-${m}-${d}`;
    }
  }
  return null;
}

export function useStudentWeeklySchedule(overrideStudentId = null, overrideStudentObj = null) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { coachingProfile, coachingProfiles = [], getCoachingProfileForStudent, saveCoachingProfile, refreshCoaching } = useCoaching();
  const { homeworks = [] } = useHomework();
  const { books = [], bookTests = [] } = useTrackedBooks();
  const { submissions = [] } = useEvaluation();
  const { studyPlans = [], studyAssignments = [], updateStudyAssignment } = useStudyPlan();
  const { schedules = [], toggleScheduleDone, refreshSchedules } = useSchedule() || {};
  const { books: readingBooksList = [], updateReadingProgress } = useReading() || {};
  const { curData } = useCurriculum();

  const effectiveStudent = useMemo(() => {
    if (overrideStudentObj) return overrideStudentObj;
    if (currentUser?.role === 'student') return currentUser;
    return currentUser;
  }, [overrideStudentObj, currentUser]);

  const studentId = overrideStudentId || effectiveStudent?.id || currentUser?.id;
  const sUuid = toUUID(studentId);

  // Today key: 'Pzt' | 'Sal' | 'Çrş' | 'Prş' | 'Cum' | 'Cts' | 'Paz'
  const todayDayKey = useMemo(() => {
    const d = new Date().getDay();
    const map = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
    return map[d] || 'Pzt';
  }, []);

  const [activeDayKey, setActiveDayKey] = useState(todayDayKey);
  const [weekOffset, setWeekOffset] = useState(0);

  const handlePrevWeek = useCallback(() => {
    setWeekOffset(prev => prev - 1);
  }, []);

  const handleNextWeek = useCallback(() => {
    setWeekOffset(prev => prev + 1);
  }, []);

  const handleCurrentWeek = useCallback(() => {
    setWeekOffset(0);
    setActiveDayKey(todayDayKey);
  }, [todayDayKey]);

  // Week date range calculation
  const weekInfo = useMemo(() => {
    const now = new Date();
    const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (weekOffset * 7), 12, 0, 0);
    const currentDayIdx = targetDate.getDay();
    const mondayDiff = targetDate.getDate() - (currentDayIdx === 0 ? 6 : currentDayIdx - 1);
    const mondayDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), mondayDiff, 12, 0, 0);

    const MONTHS_SHORT_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

    const dayDateMap = {};
    DAYS_OF_WEEK.forEach((d, idx) => {
      const dObj = new Date(mondayDate.getFullYear(), mondayDate.getMonth(), mondayDate.getDate() + idx, 12, 0, 0);
      const ymd = formatLocalYMD(dObj);
      const dayNum = dObj.getDate();
      const mShort = MONTHS_SHORT_TR[dObj.getMonth()];
      const mLong = MONTHS_TR[dObj.getMonth()];

      dayDateMap[d.key] = {
        key: d.key,
        name: d.name,
        short: d.short,
        ymd,
        time: dObj.getTime(),
        dayNumber: dayNum,
        monthShort: mShort,
        monthLong: mLong,
        dateLabel: `${dayNum} ${mShort}`,
        fullDateLabel: `${dayNum} ${mLong} ${d.name}`
      };
    });

    const sundayDate = new Date(mondayDate.getFullYear(), mondayDate.getMonth(), mondayDate.getDate() + 6, 12, 0, 0);
    const weekRangeLabel = `${mondayDate.getDate()} ${MONTHS_SHORT_TR[mondayDate.getMonth()]} - ${sundayDate.getDate()} ${MONTHS_SHORT_TR[sundayDate.getMonth()]} ${sundayDate.getFullYear()}`;

    return { mondayDate, sundayDate, dayDateMap, weekRangeLabel, weekOffset };
  }, [weekOffset]);

  // Student coaching profile
  const activeProfile = useMemo(() => {
    if (coachingProfile && String(coachingProfile.studentId || coachingProfile.userId || '') === String(studentId)) {
      return coachingProfile;
    }
    const found = (coachingProfiles || []).find(p => {
      if (!p) return false;
      const pSid = String(p.studentId || p.userId || p.id || '');
      return pSid === String(studentId) || (sUuid && (pSid === sUuid || toUUID(pSid) === sUuid));
    });
    if (found) return found;
    return getCoachingProfileForStudent?.(studentId) || { studentId, weeklyProgram: [], topicPool: [] };
  }, [coachingProfile, coachingProfiles, getCoachingProfileForStudent, studentId, sUuid]);

  // Pre-index books map
  const booksByIdMap = useMemo(() => {
    const map = new Map();
    (books || []).forEach(b => {
      if (!b?.id) return;
      const bId = String(b.id);
      map.set(bId, b);
      const bUuid = toUUID(bId);
      if (bUuid) map.set(bUuid, b);
    });
    return map;
  }, [books]);

  // Pre-index book test info cache (deeply indexing both bookTests and books.subjects.topics.tests)
  const bookTestInfoCache = useMemo(() => {
    const cache = new Map();
    const addToCache = (testId, info) => {
      if (!testId) return;
      const idStr = String(testId);
      const idClean = idStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      const idUuid = String(toUUID(idStr) || '');
      cache.set(idStr, info);
      cache.set(idClean, info);
      cache.set(`bt_${idClean}`, info);
      cache.set(`tbt_${idClean}`, info);
      cache.set(`q_${idClean}`, info);
      if (idUuid && idUuid !== idStr) cache.set(idUuid, info);
    };

    // 1. Index from bookTests array
    (bookTests || []).forEach(bt => {
      if (!bt?.id) return;
      const bookId = String(bt.bookId || bt.book_id || '');
      const currentBook = booksByIdMap.get(bookId) || (toUUID(bookId) && booksByIdMap.get(toUUID(bookId))) || null;
      let subjObj = null;
      let topicObj = null;
      if (currentBook?.subjects) {
        let subs = currentBook.subjects;
        if (typeof subs === 'string') { try { subs = JSON.parse(subs); } catch(e){} }
        if (Array.isArray(subs)) {
          const sId = String(bt.subject_id || bt.subjectId || '');
          const topId = String(bt.topic_id || bt.topicId || '');
          for (const s of subs) {
            if (!s || s.__meta || !s.name) continue;
            if (sId && (String(s.id) === sId || ((isValidUUID(s.id) || isValidUUID(sId)) && toUUID(s.id) === toUUID(sId)))) {
              subjObj = s;
              if (topId && s.topics) {
                topicObj = s.topics.find(tp => String(tp.id) === topId || ((isValidUUID(tp.id) || isValidUUID(topId)) && toUUID(tp.id) === toUUID(topId))) || null;
              }
              break;
            }
          }
        }
      }
      const tName = bt.name || bt.title || bt.testName || 'Test';
      const qCount = Number(bt.questionCount || bt.question_count) || (bt.answerKey ? Object.keys(bt.answerKey).filter(k => k !== '__meta' && k !== 'meta').length : 12);
      addToCache(bt.id, {
        tObj: bt,
        testTitle: tName,
        cleanBookTitle: currentBook?.title || 'Kitap',
        resolvedSubject: bt.subject || subjObj?.name || currentBook?.subject || 'Genel Ders',
        resolvedUnit: bt.unit || bt.topic || topicObj?.name || '',
        qCount
      });
    });

    // 2. Index from books.subjects.topics.tests (deep scan)
    (books || []).forEach(book => {
      if (!book) return;
      let subs = book.subjects;
      if (typeof subs === 'string') { try { subs = JSON.parse(subs); } catch(e){} }
      if (!Array.isArray(subs)) return;

      const cleanBookTitle = (book.title || 'Kitap')
        .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
        .replace(/\s*\(Tüm Kitap\)/gi, '')
        .trim();

      subs.forEach(subj => {
        if (!subj || subj.__meta) return;
        const subjName = subj.name || book.subject || 'Genel Ders';

        (subj.tests || []).forEach(t => {
          if (!t) return;
          const tName = t.name || t.title || t.testName || 'Test';
          const qCount = Number(t.questionCount || t.question_count) || (t.answerKey ? Object.keys(t.answerKey).filter(k => k !== '__meta' && k !== 'meta').length : 12);
          addToCache(t.id, {
            tObj: t,
            testTitle: tName,
            cleanBookTitle,
            resolvedSubject: subjName,
            resolvedUnit: '',
            qCount
          });
        });

        (subj.topics || []).forEach(topic => {
          if (!topic) return;
          const topicName = topic.name || topic.title || '';

          (topic.tests || []).forEach(t => {
            if (!t) return;
            const tName = t.name || t.title || t.testName || 'Test';
            const qCount = Number(t.questionCount || t.question_count) || (t.answerKey ? Object.keys(t.answerKey).filter(k => k !== '__meta' && k !== 'meta').length : 12);
            addToCache(t.id, {
              tObj: t,
              testTitle: tName,
              cleanBookTitle,
              resolvedSubject: subjName,
              resolvedUnit: topicName,
              qCount
            });
          });
        });
      });
    });

    return cache;
  }, [bookTests, books, booksByIdMap]);

  // Pre-filter submissions ONCE for this student & precompute fast O(1) lookup maps
  const studentSubmissions = useMemo(() => {
    const studentIdStr = String(studentId || '');
    const studentUuidStr = String(sUuid || '');
    return (submissions || []).filter(s => {
      if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
      const sId = String(s.studentId ?? s.userId ?? s.student_id ?? '');
      return !studentIdStr || sId === studentIdStr || (studentUuidStr && (sId === studentUuidStr || toUUID(sId) === studentUuidStr));
    });
  }, [submissions, studentId, sUuid]);

  const studentSolvedIndex = useMemo(
    () => buildSolvedIndex(studentId, studentSubmissions, homeworks),
    [studentId, studentSubmissions, homeworks]
  );

  const studentSubByIdMap = useMemo(() => {
    const map = new Map();
    const indexKey = (k, s) => {
      if (!k) return;
      const str = String(k);
      const clean = str.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      if (!map.has(str)) map.set(str, s);
      if (clean && !map.has(clean)) map.set(clean, s);
      const u = toUUID(clean || str);
      if (u && !map.has(u)) map.set(u, s);
    };
    studentSubmissions.forEach(s => {
      indexKey(s.testId, s);
      indexKey(s.bookTestId, s);
      indexKey(s.realTestId, s);
      if (Array.isArray(s.bookTestIds)) s.bookTestIds.forEach(id => indexKey(id, s));
      if (!s.testId && !s.bookTestId && !s.realTestId && (s.hwId || s.homeworkId)) {
        const hwKey = `hw_${String(s.hwId || s.homeworkId)}`;
        if (!map.has(hwKey)) map.set(hwKey, s);
      }
    });
    return map;
  }, [studentSubmissions]);

  // Precompute book order sort maps ONCE instead of 7x inside weekly day loop
  const bookOrderSortMaps = useMemo(
    () => getBookOrderSortMaps(books, bookTests),
    [books, bookTests]
  );

  // Full processed week map (tasks grouped by day)
  const fullProcessedWeekMap = useMemo(() => {
    try {
      const rawProg = normalizeWeeklyProgram(activeProfile?.weeklyProgram);
      const gradesList = curData?.grades || [];

      const studentHomeworks = (homeworks || []).filter(hw => {
        if (!effectiveStudent || !hw) return false;
        return isHomeworkForStudent(hw, effectiveStudent, gradesList);
      });

      const allDailyItems = [];
      if (Array.isArray(rawProg)) {
        rawProg.forEach(dObj => {
          (dObj?.items || []).forEach(item => {
            if (!item) return;
            if ((item.repeatType === 'daily' || item.isDaily) && !allDailyItems.some(i => i?.id === item.id)) {
              allDailyItems.push({ ...item, isDaily: true });
            }
          });
        });
      }

      const resultMap = {};

      DAYS_OF_WEEK.forEach(dayMeta => {
        const dayInfo = weekInfo?.dayDateMap?.[dayMeta.key];
        const dayYMD = dayInfo?.ymd || '';

        let dayManualItems = [];
        if (Array.isArray(rawProg)) {
          const found = rawProg.find(r => r?.day === dayMeta.key);
          if (found && Array.isArray(found.items)) {
            found.items.forEach(item => {
              if (!item) return;
              if (item.isTeacherRemedial || item.type === 'remedialTest' || item.isRemedial || item.isRemedialTest || item.isSpacedRepetition) {
                const itemYMD = extractItemYMD(item) || item.scheduledDate || item.date || item.specificDate || item.singleDate;
                if (itemYMD && dayYMD && itemYMD !== dayYMD) return;
                dayManualItems.push({ ...item, isWeeklyProgItem: true });
                return;
              }
              const isReading = item.taskType === 'okuma' || Boolean(item.readingBookId) || String(item.subject || '').includes('Okuma');
              const itemYMD = item.singleDate || item.specificDate || item.scheduledDate || extractItemYMD(item) || (item.repeatType === 'none' || item.isRecurring === false ? (item.date || item.targetDate) : null);
              if (isReading) {
                const readDate = itemYMD || item.date || item.targetDate || item.createdYMD;
                if (readDate && readDate !== dayYMD) return;
              }
              if (itemYMD && itemYMD !== dayYMD) return;
              if (item.repeatEndDate && dayYMD > item.repeatEndDate) return;
              dayManualItems.push({ ...item, isWeeklyProgItem: true });
            });
          }

          rawProg.forEach(dObj => {
            if (dObj?.day !== dayMeta.key) {
              (dObj?.items || []).forEach(item => {
                if (!item) return;
                const itYMD = extractItemYMD(item);
                if (itYMD && itYMD === dayYMD) {
                  if (!dayManualItems.some(i => i?.id === item.id)) {
                    dayManualItems.push({ ...item, isWeeklyProgItem: true });
                  }
                }
              });
            }
          });
        }

        allDailyItems.forEach(dItem => {
          if (!dItem) return;
          const itemYMD = extractItemYMD(dItem);
          if (itemYMD && itemYMD !== dayYMD) return;
          if (dItem.createdYMD && dayYMD < dItem.createdYMD) return;
          if (dItem.repeatEndDate && dayYMD > dItem.repeatEndDate) return;
          if (!dayManualItems.some(i => i?.id === dItem.id)) {
            dayManualItems.push({ ...dItem, done: false, isWeeklyProgItem: true });
          }
        });

        // Scheduled book tests for this day
        const scheduledBookItems = [];
        const seenDayBtKeys = new Set();
        (studentHomeworks || []).forEach(hw => {
          const testDates = hw.testDueDates || hw.scheduleDates || hw.test_due_dates || hw.raw_data?.testDueDates || hw.raw_data?.scheduleDates || {};
          if (typeof testDates !== 'object' || Object.keys(testDates).length === 0) return;

          const hwBookKey = String(hw.bookId || hw.raw_data?.bookId || '');
          const bookObj = hwBookKey ? (booksByIdMap.get(hwBookKey) || (toUUID(hwBookKey) && booksByIdMap.get(toUUID(hwBookKey))) || null) : null;
          const cleanBookTitle = (bookObj?.title || hw.title || 'Kitap')
            .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
            .replace(/\s*\(Tüm Kitap\)/gi, '')
            .trim();

          Object.entries(testDates).forEach(([testIdKey, tDateStr]) => {
            if (!tDateStr) return;
            const isMatchDate = dayYMD && String(tDateStr).startsWith(dayYMD);
            if (!isMatchDate) return;

            const rawTestKey = String(testIdKey);
            const cleanTestId = rawTestKey.replace(/^bt_/, '').replace(/^q_/, '');
            const canonicalTestId = toUUID(cleanTestId) || cleanTestId;
            const dedupeKey = `bt_${canonicalTestId}`;
            if (seenDayBtKeys.has(dedupeKey)) return;
            seenDayBtKeys.add(dedupeKey);

            const cached = bookTestInfoCache.get(rawTestKey) ||
                           bookTestInfoCache.get(cleanTestId) ||
                           bookTestInfoCache.get(canonicalTestId) ||
                           bookTestInfoCache.get(cleanTestId.replace(/^tbt_/, '')) ||
                           {};

            const bt = cached?.tObj;
            const resolvedSubject = cached?.resolvedSubject || bookObj?.subject || hw.subject || 'Genel Ders';
            const resolvedUnit = cached?.resolvedUnit || '';
            const testTitle = cached?.testTitle || bt?.name || bt?.title || (cleanBookTitle ? `${cleanBookTitle} Testi` : 'Test');
            const qCount = cached?.qCount || Number(bt?.questionCount || bt?.question_count) || (bt?.answerKey ? Object.keys(bt.answerKey).filter(k => k !== '__meta' && k !== 'meta').length : 12);

            scheduledBookItems.push({
              id: dedupeKey,
              testId: cleanTestId,
              bookTestId: cleanTestId,
              realTestId: cleanTestId,
              canonicalTestId,
              hwId: hw.id,
              bookId: hw.bookId || bookObj?.id,
              bookTitle: cleanBookTitle,
              title: testTitle,
              testName: testTitle,
              subject: resolvedSubject,
              unitTopic: resolvedUnit,
              topic: resolvedUnit,
              questionCount: qCount,
              targetQuestionCount: qCount,
              categoryType: 'kitap',
              isBookTask: true,
              isAutoHomework: true,
              dueDateStr: tDateStr,
              time: `Son Teslim: ${new Date(tDateStr).toLocaleDateString('tr-TR')}`,
              done: false
            });
          });
        });

        // Study plan / roadmap tasks for this day
        const autoHwItems = [];
        (studyAssignments || []).filter(a => String(a?.studentId) === String(studentId)).forEach(assignment => {
          if (!assignment || assignment.status === 'completed' || assignment.status === 'done') return;
          const plan = (studyPlans || []).find(p => String(p?.id) === String(assignment.planId || assignment.studyPlanId));
          if (!plan) return;

          let compTopics = [];
          if (Array.isArray(assignment.completedTopics)) compTopics = assignment.completedTopics;
          else if (typeof assignment.completedTopics === 'string') {
            try { compTopics = JSON.parse(assignment.completedTopics); } catch {}
          }
          const completedTopicsSet = new Set(compTopics.map(String));

          (plan.subjects || []).forEach(subject => {
            (subject?.topics || []).forEach(topic => {
              if (topic?.dueDate) {
                const tYMD = extractItemYMD(topic.dueDate);
                if (dayYMD === tYMD) {
                  const isCompleted = completedTopicsSet.has(String(topic.id)) || completedTopicsSet.has(topic.name);
                  const autoId = `roadmap_top_${assignment.id}_${topic.id}_${dayYMD}`;
                  autoHwItems.push({
                    id: autoId,
                    roadmapAssignmentId: assignment.id,
                    isAutoHomework: true,
                    isRoadmapTask: true,
                    taskType: 'konu',
                    subject: subject.name || 'Genel',
                    bookTitle: plan.title,
                    unitTopic: subject.name,
                    title: topic.name,
                    topic: topic.name,
                    topicId: topic.id,
                    time: `Hedef: ${new Date(topic.dueDate).toLocaleDateString('tr-TR')}`,
                    dueDate: topic.dueDate,
                    done: isCompleted
                  });
                }
              }
            });
          });
        });

        // Daily routine / habit items scheduled for this day (managed from goals + task flow)
        const routineItems = [];
        const parsedHabits = parseDailyHabitList(activeProfile?.dailyGoals || activeProfile?.goals?.dailyGoals, []);
        parsedHabits.forEach((habit) => {
          if (!habit || !habit.text) return;
          const targetDays =
            Array.isArray(habit.targetDays) && habit.targetDays.length > 0 ? habit.targetDays : WEEK_DAYS;
          if (!targetDays.includes(dayMeta.key)) return;
          if (habit.startDate && dayYMD && dayYMD < habit.startDate) return;
          if (habit.endDate && dayYMD && dayYMD > habit.endDate) return;
          routineItems.push({
            id: `routine_${habit.id}`,
            habitId: habit.id,
            isDailyHabit: true,
            isRoutine: true,
            taskType: 'rutin',
            subject: 'Rutin',
            category: habit.category || 'Genel',
            title: habit.text,
            topic: habit.text,
            unit: '',
            hours: '',
            questionCount: 0,
            reminderTime: habit.reminderTime || '',
            targetDays,
            habitStartDate: habit.startDate || '',
            habitEndDate: habit.endDate || '',
            routineDayKey: dayMeta.key,
            repeatType: 'daily',
            isRecurring: true,
            isDaily: true,
            done: Boolean(habit.days?.[dayMeta.key])
          });
        });

        // Combined raw items (routines stay pinned at the top of the day)
        const combinedRaw = [...scheduledBookItems, ...autoHwItems, ...dayManualItems];
        const sortedNonRoutineItems = combinedRaw.length > 1
          ? sortItemsByBookOrder(combinedRaw, books, bookTests, bookOrderSortMaps)
          : combinedRaw;
        const rawAllItems = [...routineItems, ...sortedNonRoutineItems];

        // Deduplication & done checking
        const seenIds = new Set();
        const allItems = [];

        rawAllItems.forEach(item => {
          if (!item) return;
          const itemKey = String(item.id || item.testId || item.title || '');
          if (seenIds.has(itemKey)) return;
          seenIds.add(itemKey);

          const isSolved = checkIsTaskSolved(item, studentId, studentSubmissions, homeworks, studyAssignments, studentSolvedIndex, bookTests, books);

          const rawSubj = typeof item.subject === 'object' ? (item.subject?.name || item.subject?.title || 'Ders') : (item.subject || 'Ders');
          const cleanSubj = String(rawSubj).trim();

          const rawTopic = typeof item.topic === 'object' ? (item.topic?.name || item.topic?.title || '') : (item.topic || item.unitTopic || '');
          const cleanTopic = String(rawTopic).trim();

          const rawTitle = typeof item.title === 'object' ? (item.title?.name || item.title?.title || '') : (item.title || item.testName || '');
          const cleanTitle = String(rawTitle).trim();

          const rawTestName = typeof item.testName === 'object' ? (item.testName?.name || item.testName?.title || '') : (item.testName || '');
          const cleanTestName = String(rawTestName).trim();

          const rawBook = typeof item.bookTitle === 'object' ? (item.bookTitle?.title || item.bookTitle?.name || '') : (item.bookTitle || '');
          const cleanBookTitle = String(rawBook).trim();

          // O(1) lookup first; only scan studentSubmissions (not global submissions) if unresolved
          let matchedSub = null;
          if (studentSubmissions.length > 0) {
            const targetTid = String(item.testId || item.bookTestId || item.realTestId || '');
            const cleanTid = targetTid.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
            const uuidTid = targetTid ? toUUID(cleanTid || targetTid) : '';
            matchedSub =
              (targetTid && studentSubByIdMap.get(targetTid)) ||
              (cleanTid && studentSubByIdMap.get(cleanTid)) ||
              (uuidTid && studentSubByIdMap.get(uuidTid)) ||
              null;

            if (!matchedSub && isSolved) {
              matchedSub = studentSubmissions.find(s => isSubmissionMatchingBookTest(s, item, bookTests, books)) || null;
            }

            const isSpecificTestItem = Boolean(
              item.testId || item.bookTestId || item.realTestId || item.testName ||
              (item.title && /etkinlik|test|deneme|soru|kazanım|bumerang|kavratan/i.test(item.title))
            );
            if (!matchedSub && item.hwId && !isSpecificTestItem) {
              matchedSub = studentSubByIdMap.get(`hw_${String(item.hwId)}`) || null;
            }
          }

          let testResult = null;
          if (matchedSub) {
            const c = Number(matchedSub.correctCount ?? matchedSub.correct_count ?? matchedSub.correct ?? 0);
            const w = Number(matchedSub.wrongCount ?? matchedSub.wrong_count ?? matchedSub.wrong ?? 0);
            const e = Number(matchedSub.emptyCount ?? matchedSub.empty_count ?? matchedSub.blankCount ?? matchedSub.blank_count ?? 0);
            const explicitQ = Number(matchedSub.totalQuestions ?? matchedSub.questionCount ?? item.questionCount ?? 0);
            const q = (c + w + e > 0) ? (c + w + e) : explicitQ;

            // Accurate success percentage calculation:
            let scoreVal = 0;
            const explicitPct = matchedSub.scorePercentage ?? matchedSub.scorePct ?? matchedSub.accuracy ?? matchedSub.successRate;
            if (explicitPct !== undefined && explicitPct !== null && !isNaN(Number(explicitPct))) {
              scoreVal = Math.min(100, Math.max(0, Math.round(Number(explicitPct))));
            } else if (q > 0) {
              scoreVal = Math.min(100, Math.max(0, Math.round((c / q) * 100)));
            } else if (c > 0 && w === 0) {
              scoreVal = 100;
            } else if (c + w > 0) {
              scoreVal = Math.min(100, Math.max(0, Math.round((c / (c + w)) * 100)));
            } else if (matchedSub.score !== undefined && matchedSub.score !== null && !isNaN(Number(matchedSub.score))) {
              scoreVal = Math.min(100, Math.max(0, Math.round(Number(matchedSub.score))));
            }

            const netVal = (matchedSub.net !== undefined && matchedSub.net !== null && !isNaN(Number(matchedSub.net)))
              ? Number(matchedSub.net)
              : Math.max(0, Math.round((c - (w / 3)) * 100) / 100);

            testResult = {
              score: scoreVal,
              correctCount: c,
              wrongCount: w,
              emptyCount: e,
              totalQuestions: q,
              net: netVal,
              submissionId: matchedSub.id,
              isPendingApproval: Boolean(matchedSub.isPendingApproval),
              isPendingEval: Boolean(matchedSub.isPendingEval)
            };
          }

          allItems.push({
            ...item,
            subject: cleanSubj,
            topic: cleanTopic,
            title: cleanTitle || cleanTopic || cleanSubj || 'Görev',
            testName: cleanTestName,
            bookTitle: cleanBookTitle,
            done: Boolean(item.done || isSolved),
            submission: matchedSub,
            testResult: testResult
          });
        });

        const completedItems = allItems.filter(i => i.done);

        resultMap[dayMeta.key] = {
          dayKey: dayMeta.key,
          dayName: dayMeta.name,
          short: dayMeta.short,
          dateLabel: dayInfo?.dateLabel || '',
          fullDateLabel: dayInfo?.fullDateLabel || '',
          ymd: dayYMD,
          isToday: weekOffset === 0 && dayMeta.key === todayDayKey,
          items: allItems,
          totalCount: allItems.length,
          completedCount: completedItems.length,
          hasAllCompleted: allItems.length > 0 && completedItems.length === allItems.length
        };
      });

      return resultMap;
    } catch (err) {
      console.error('Error computing fullProcessedWeekMap:', err);
      return {};
    }
  }, [activeProfile, curData, homeworks, effectiveStudent, studentId, sUuid, weekInfo, booksByIdMap, bookTests, bookTestInfoCache, bookOrderSortMaps, studyAssignments, studyPlans, books, studentSubmissions, studentSolvedIndex, studentSubByIdMap, todayDayKey, weekOffset]);

  // Current active day info
  const dayProgramInfo = useMemo(() => {
    return fullProcessedWeekMap[activeDayKey] || {
      dayKey: activeDayKey,
      dayName: 'Bugün',
      isToday: weekOffset === 0 && activeDayKey === todayDayKey,
      totalCount: 0,
      completedCount: 0,
      items: [],
      hasAllCompleted: false
    };
  }, [fullProcessedWeekMap, activeDayKey, todayDayKey]);

  // Tasks count per day map
  const weekTasksCountMap = useMemo(() => {
    const map = {};
    DAYS_OF_WEEK.forEach(d => {
      map[d.key] = fullProcessedWeekMap[d.key]?.totalCount || 0;
    });
    return map;
  }, [fullProcessedWeekMap]);

  // Catch-up tasks (tasks from earlier days this week that are not completed)
  const catchUpTasks = useMemo(() => {
    const list = [];
    const todayIndex = DAYS_OF_WEEK.findIndex(d => d.key === todayDayKey);
    if (todayIndex <= 0) return [];

    for (let i = 0; i < todayIndex; i++) {
      const pastDayKey = DAYS_OF_WEEK[i].key;
      const pastDay = fullProcessedWeekMap[pastDayKey];
      if (pastDay && pastDay.items) {
        pastDay.items.filter(it => !it.done && !it.isDailyHabit).forEach(item => {
          list.push({ ...item, pastDayKey, pastDayName: pastDay.dayName });
        });
      }
    }
    return list;
  }, [fullProcessedWeekMap, todayDayKey]);

  // Toggle task handler
  const handleToggleTask = useCallback(async (taskOrId) => {
    if (!taskOrId) return;
    const isObj = typeof taskOrId === 'object' && taskOrId !== null;
    const taskId = isObj ? (taskOrId.id || taskOrId.uniqueKey) : taskOrId;

    // Daily routine (habit) completion: persist into coachingProfile.dailyGoals
    const routineHabitId = extractHabitIdFromRoutine(taskOrId, taskId);
    if (routineHabitId) {
      if (activeProfile && saveCoachingProfile) {
        const routineDayKey = (isObj && taskOrId.routineDayKey) || activeDayKey;
        const currentHabits = parseDailyHabitList(activeProfile.dailyGoals || activeProfile.goals?.dailyGoals, []);
        const nextHabits = currentHabits.map((habit) => {
          if (String(habit.id) !== String(routineHabitId)) return habit;
          const prevDone = Boolean(habit.days?.[routineDayKey]);
          return {
            ...habit,
            days: { ...(habit.days || {}), [routineDayKey]: !prevDone }
          };
        });
        await saveCoachingProfile({
          ...activeProfile,
          studentId,
          dailyGoals: nextHabits,
          goals: { ...(activeProfile.goals || {}), dailyGoals: nextHabits }
        });
        refreshCoaching?.(true);
      }
      return;
    }

    // Reading task: sync reading progress
    if (isObj && (taskOrId.taskType === 'okuma' || taskOrId.readingBookId)) {
      const targetBookId = taskOrId.readingBookId || (readingBooksList || []).find(b =>
        (taskOrId.bookTitle && b.title && b.title.trim().toLowerCase() === taskOrId.bookTitle.trim().toLowerCase())
      )?.id;

      if (targetBookId && updateReadingProgress) {
        const toP = Number(taskOrId.toPage) || (taskOrId.pageCount ? Number(taskOrId.pageCount) : 0);
        updateReadingProgress(targetBookId, toP);
      }
    }

    // Roadmap task
    if (isObj && taskOrId.roadmapAssignmentId && updateStudyAssignment) {
      const assignment = (studyAssignments || []).find(a => String(a.id) === String(taskOrId.roadmapAssignmentId));
      if (assignment) {
        let compTopics = Array.isArray(assignment.completedTopics) ? [...assignment.completedTopics] : [];
        const targetTopicId = String(taskOrId.topicId || taskOrId.id);
        const idx = compTopics.indexOf(targetTopicId);
        if (idx >= 0) compTopics.splice(idx, 1);
        else compTopics.push(targetTopicId);
        await updateStudyAssignment(assignment.id, { completedTopics: compTopics });
        return;
      }
    }

    // Virtual auto-homework: do not modify weeklyProgram
    if (isObj && (taskOrId.isAutoHomework || taskOrId.hwId || taskOrId.roadmapAssignmentId)) {
      return;
    }

    if (activeProfile && saveCoachingProfile) {
      const rawWeekly = normalizeWeeklyProgram(activeProfile.weeklyProgram);
      const targetDayKey = (isObj && (taskOrId.pastDayKey || taskOrId.targetDayKey)) || activeDayKey;
      const updatedWeeklyProgram = rawWeekly.map(dayRow => {
        if (dayRow.day === targetDayKey) {
          return {
            ...dayRow,
            items: (dayRow.items || []).map(item => item.id === taskId ? { ...item, done: !item.done } : item)
          };
        }
        return dayRow;
      });

      await saveCoachingProfile({
        ...activeProfile,
        studentId,
        weeklyProgram: updatedWeeklyProgram
      });
      refreshCoaching?.(true);
    }
  }, [activeProfile, activeDayKey, readingBooksList, updateReadingProgress, studyAssignments, updateStudyAssignment, saveCoachingProfile, studentId, refreshCoaching]);

  // Add task to schedule (supports regular schedule tasks + daily routines/habits)
  const handleAddScheduleTask = useCallback(async (newItem, targetDayKey) => {
    try {
      if (!newItem) return;

      if (newItem.taskType === 'rutin' || newItem.isDailyHabit) {
        const cleanRoutineText = String(newItem.text || newItem.title || newItem.topic || '').trim();
        if (!cleanRoutineText) return;
        const currentHabits = parseDailyHabitList(activeProfile?.dailyGoals || activeProfile?.goals?.dailyGoals, []);
        const rawHabitId = newItem.habitId || String(newItem.id || '').replace(/^routine_/, '');
        const habitId =
          rawHabitId && !String(rawHabitId).startsWith('id_')
            ? String(rawHabitId)
            : `d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const nextHabit = {
          id: habitId,
          text: cleanRoutineText,
          category: newItem.category || 'Genel',
          startDate: newItem.startDate || '',
          endDate: newItem.endDate || '',
          reminderTime: newItem.reminderTime || '',
          targetDays:
            Array.isArray(newItem.targetDays) && newItem.targetDays.length > 0
              ? newItem.targetDays
              : [...WEEK_DAYS],
          days: newItem.days || { ...EMPTY_HABIT_DAYS }
        };
        const nextHabits = [...currentHabits.filter((h) => String(h.id) !== String(habitId)), nextHabit];
        await saveCoachingProfile({
          ...(activeProfile || {}),
          studentId,
          dailyGoals: nextHabits,
          goals: { ...((activeProfile && activeProfile.goals) || {}), dailyGoals: nextHabits }
        });
        refreshCoaching?.(true);
        refreshSchedules?.(true);
        return;
      }

      const dayToUse = targetDayKey || activeDayKey || 'Pzt';
      const rawWeekly = normalizeWeeklyProgram(activeProfile?.weeklyProgram);

      const updatedWeeklyProgram = rawWeekly.map(dayRow => {
        if (dayRow.day === dayToUse) {
          return {
            ...dayRow,
            items: [...(dayRow.items || []), newItem]
          };
        }
        return dayRow;
      });

      await saveCoachingProfile({
        ...activeProfile,
        studentId,
        weeklyProgram: updatedWeeklyProgram
      });

      refreshCoaching?.(true);
      refreshSchedules?.(true);
    } catch (e) {
      console.error('Error adding schedule task:', e);
    }
  }, [activeDayKey, activeProfile, saveCoachingProfile, studentId, refreshCoaching, refreshSchedules]);

  // Edit an existing schedule task or daily routine
  const handleEditScheduleTask = useCallback(async (updatedItem, targetDayKey) => {
    try {
      if (!updatedItem || !activeProfile || !saveCoachingProfile) return;

      const isRoutine = updatedItem.taskType === 'rutin' || updatedItem.isDailyHabit;
      if (isRoutine) {
        const habitId = extractHabitIdFromRoutine(updatedItem);
        if (!habitId) return;
        const currentHabits = parseDailyHabitList(activeProfile.dailyGoals || activeProfile.goals?.dailyGoals, []);
        const nextHabits = currentHabits.map((habit) => {
          if (String(habit.id) !== String(habitId)) return habit;
          const cleanText = String(updatedItem.text || updatedItem.title || updatedItem.topic || habit.text || '').trim();
          return {
            ...habit,
            text: cleanText || habit.text,
            category: updatedItem.category || habit.category || 'Genel',
            startDate: updatedItem.startDate || '',
            endDate: updatedItem.endDate || '',
            reminderTime: updatedItem.reminderTime || '',
            targetDays:
              Array.isArray(updatedItem.targetDays) && updatedItem.targetDays.length > 0
                ? updatedItem.targetDays
                : habit.targetDays
          };
        });
        await saveCoachingProfile({
          ...activeProfile,
          studentId,
          dailyGoals: nextHabits,
          goals: { ...(activeProfile.goals || {}), dailyGoals: nextHabits }
        });
        refreshCoaching?.(true);
        return;
      }

      const targetId = updatedItem.id;
      if (!targetId) return;
      const rawWeekly = normalizeWeeklyProgram(activeProfile.weeklyProgram);
      const exists = rawWeekly.some((dayRow) =>
        (dayRow.items || []).some((item) => item && String(item.id) === String(targetId))
      );
      if (!exists) return;

      const dayToUse = targetDayKey || activeDayKey || 'Pzt';
      const updatedWeeklyProgram = rawWeekly.map((dayRow) => {
        const items = dayRow.items || [];
        const hasTask = items.some((item) => item && String(item.id) === String(targetId));
        if (dayRow.day === dayToUse) {
          if (hasTask) {
            return {
              ...dayRow,
              items: items.map((item) =>
                item && String(item.id) === String(targetId) ? { ...item, ...updatedItem } : item
              )
            };
          }
          return { ...dayRow, items: [...items, updatedItem] };
        }
        if (hasTask) {
          return {
            ...dayRow,
            items: items.filter((item) => !(item && String(item.id) === String(targetId)))
          };
        }
        return dayRow;
      });

      await saveCoachingProfile({
        ...activeProfile,
        studentId,
        weeklyProgram: updatedWeeklyProgram
      });

      refreshCoaching?.(true);
      refreshSchedules?.(true);
    } catch (e) {
      console.error('Error editing schedule task:', e);
    }
  }, [activeDayKey, activeProfile, saveCoachingProfile, studentId, refreshCoaching, refreshSchedules]);

  // Delete task from schedule (or a daily routine/habit)
  const handleDeleteScheduleTask = useCallback(async (taskOrId, targetDayKey) => {
    try {
      if (!taskOrId) return;
      const rawId =
        typeof taskOrId === 'object' && taskOrId !== null
          ? (taskOrId.id || taskOrId.uniqueKey || '')
          : taskOrId;
      const routineHabitId = extractHabitIdFromRoutine(taskOrId, rawId);
      const isRoutineTarget =
        Boolean(routineHabitId) ||
        (typeof taskOrId === 'object' && taskOrId !== null && (taskOrId.isDailyHabit || taskOrId.taskType === 'rutin'));

      if (isRoutineTarget) {
        if (!activeProfile || !saveCoachingProfile) return;
        const habitId =
          routineHabitId ||
          (typeof taskOrId === 'object' && taskOrId !== null
            ? String(taskOrId.habitId || '').replace(/^routine_/, '')
            : String(rawId).replace(/^routine_/, ''));
        if (!habitId) return;
        const currentHabits = parseDailyHabitList(activeProfile.dailyGoals || activeProfile.goals?.dailyGoals, []);
        const nextHabits = currentHabits.filter((habit) => String(habit.id) !== String(habitId));
        await saveCoachingProfile({
          ...activeProfile,
          studentId,
          dailyGoals: nextHabits,
          goals: { ...(activeProfile.goals || {}), dailyGoals: nextHabits }
        });
        refreshCoaching?.(true);
        return;
      }

      const dayToUse = targetDayKey || activeDayKey || 'Pzt';
      const rawWeekly = normalizeWeeklyProgram(activeProfile?.weeklyProgram);

      const updatedWeeklyProgram = rawWeekly.map(dayRow => {
        if (dayRow.day === dayToUse) {
          return {
            ...dayRow,
            items: (dayRow.items || []).filter(item => item.id !== rawId)
          };
        }
        return dayRow;
      });

      await saveCoachingProfile({
        ...activeProfile,
        studentId,
        weeklyProgram: updatedWeeklyProgram
      });

      refreshCoaching?.(true);
    } catch (e) {
      console.error('Error deleting schedule task:', e);
    }
  }, [activeDayKey, activeProfile, saveCoachingProfile, studentId, refreshCoaching]);

  const activeDayConfig = useMemo(() => {
    return DAYS_OF_WEEK.find(d => d.key === activeDayKey) || DAYS_OF_WEEK[0];
  }, [activeDayKey]);

  // Task click / action navigation handler
  const handleTaskAction = useCallback((task, customNavigate) => {
    const nav = customNavigate || navigate;
    if (!task || !nav) return;

    // Daily routine (habit): toggle completion directly
    if (task.isDailyHabit || task.taskType === 'rutin') {
      handleToggleTask(task);
      return;
    }

    // Reading task
    const isReading = task.taskType === 'okuma' ||
      task.subject === 'Kitap Okuma' ||
      String(task.topic || '').toLowerCase().includes('kitap okuma') ||
      String(task.title || '').toLowerCase().includes('kitap okuma');
    if (isReading) {
      handleToggleTask(task);
      return;
    }

    if (task.roadmapAssignmentId) {
      nav(`/student/study-plan/${task.roadmapAssignmentId}`, { state: { from: '/my-program' } });
      return;
    }

    if (task.type === 'remedialTest' || task.taskType === 'remedial' || task.isRemedial) {
      const testTargetId = task.testId || task.realTestId || task.id;
      if (task.done) {
        nav(`/quiz-review/${testTargetId}?studentId=${studentId}`, { state: { from: '/my-program' } });
        return;
      }
      const lockStatus = getRemedialLockStatus(task, null, submissions, studentId);
      if (lockStatus.isLocked) {
        alert(lockStatus.lockMessage);
        return;
      }
      nav(`/quiz/${testTargetId}?studentId=${studentId}&retake=true&mode=solve`, { state: { from: '/my-program', retake: true, mode: 'solve' } });
      return;
    }

    const isExam = task.isExamTask || task.taskType === 'deneme';
    if (isExam) {
      nav(`/physical-exam/${task.hwId || task.realTestId || task.id}?studentId=${studentId}`, { state: { from: '/my-program' } });
      return;
    }

    if (task.done) {
      const reviewTargetId = task.bookTestId || task.testId || task.realTestId || task.hwId;
      if (reviewTargetId) {
        nav(`/quiz-review/${reviewTargetId}?studentId=${studentId}`, { state: { from: '/my-program' } });
        return;
      }
    }

    const targetBookTestId = task.bookTestId || task.testId || task.realTestId;
    if (targetBookTestId && (task.isBookTask || task.isBookAssignment || task.taskType === 'kitap')) {
      nav(`/book-quiz/${targetBookTestId}?studentId=${studentId}`, { state: { from: '/my-program' } });
      return;
    }

    const quizTargetId = task.realTestId || task.hwId || task.testId || (task.id && String(task.id).startsWith('hw_') ? task.id : null);
    if (quizTargetId) {
      nav(`/quiz/${quizTargetId}?studentId=${studentId}`, { state: { from: '/my-program' } });
      return;
    }

    const extUrl = task.externalUrl || task.dersligUrl;
    if (extUrl && /^https?:\/\//i.test(String(extUrl))) {
      window.open(extUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    handleToggleTask(task);
  }, [studentId, submissions, handleToggleTask, navigate]);

  return {
    daysOfWeek: DAYS_OF_WEEK,
    weekInfo,
    weekOffset,
    setWeekOffset,
    handlePrevWeek,
    handleNextWeek,
    handleCurrentWeek,
    todayDayKey,
    activeDayKey,
    setActiveDayKey,
    activeDayConfig,
    fullProcessedWeekMap,
    dayProgramInfo,
    weekTasksCountMap,
    catchUpTasks,
    handleToggleTask,
    handleTaskAction,
    handleAddScheduleTask,
    handleEditScheduleTask,
    handleDeleteScheduleTask,
    getRowTheme,
    coachingProfile: activeProfile,
    topicPool: Array.isArray(activeProfile?.topicPool) ? activeProfile.topicPool : [],
    rawWeeklyProgram: normalizeWeeklyProgram(activeProfile?.weeklyProgram)
  };
}

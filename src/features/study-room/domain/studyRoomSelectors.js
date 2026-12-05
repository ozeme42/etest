import { toUUID } from '../../../services/supabaseService';
import { checkIsTaskSolved } from '../../../components/ProgramCenter';
import { isHomeworkForStudent } from '../../../utils/testResolver';
import { STUDY_SUBJECTS, getSpeedEvaluation } from '../constants/studyRoomConstants';

export const WEEK_DAYS_CONFIG = [
  { key: 'Pzt', long: 'Pazartesi', aliases: ['pzt', 'pazartesi', 'monday', 'mon'], icon: '⚡', color: '#4f46e5' },
  { key: 'Sal', long: 'Salı', aliases: ['sal', 'salı', 'sali', 'tuesday', 'tue'], icon: '🎯', color: '#0891b2' },
  { key: 'Çrş', long: 'Çarşamba', aliases: ['çrş', 'crs', 'çarşamba', 'carsamba', 'wednesday', 'wed'], icon: '🌿', color: '#059669' },
  { key: 'Prş', long: 'Perşembe', aliases: ['prş', 'prs', 'perşembe', 'persembe', 'thursday', 'thu'], icon: '🔥', color: '#d97706' },
  { key: 'Cum', long: 'Cuma', aliases: ['cum', 'cuma', 'friday', 'fri'], icon: '✨', color: '#7c3aed' },
  { key: 'Cts', long: 'Cumartesi', aliases: ['cts', 'cumartesi', 'saturday', 'sat'], icon: '🚀', color: '#e11d48' },
  { key: 'Paz', long: 'Pazar', aliases: ['paz', 'pazar', 'sunday', 'sun'], icon: '🏖️', color: '#2563eb' },
];

export function buildWeekDayDateMap() {
  const d = new Date();
  const dayOfWeek = d.getDay();
  const diffToMonday = d.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diffToMonday);
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const map = {};
  WEEK_DAYS_CONFIG.forEach((cfg, idx) => {
    const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const ymd = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    map[cfg.key] = {
      ymd,
      time: cur.getTime(),
      dateLabel: `${cur.getDate()} ${months[cur.getMonth()]}`,
    };
  });
  return map;
}

export function resolveDayKey(input, weekDayDateMap) {
  if (!input) return null;
  const str = String(input).trim().toLowerCase();
  if (str.includes('-') || str.includes('t') || str.includes('.')) {
    const ymd = str.split('t')[0].split(' ')[0].replace(/\//g, '-');
    for (const [k, v] of Object.entries(weekDayDateMap || {})) {
      if (v.ymd === ymd) return k;
    }
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      const map = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
      return map[parsed.getDay()];
    }
  }
  for (const cfg of WEEK_DAYS_CONFIG) {
    if (
      cfg.key.toLowerCase() === str ||
      cfg.long.toLowerCase() === str ||
      cfg.aliases.some((a) => str === a || str.startsWith(a))
    ) {
      return cfg.key;
    }
  }
  return null;
}

export function isReadingStudyTask(task) {
  if (!task) return false;
  return Boolean(
    task.isReadingTask ||
      task.taskType === 'okuma' ||
      task.subject === 'Kitap Okuma' ||
      String(task.topic || '').toLowerCase().includes('kitap okuma') ||
      String(task.title || '').toLowerCase().includes('kitap okuma') ||
      String(task.taskType || '').toLowerCase().includes('okuma') ||
      task.readingBookId
  );
}

function isStudentHwMatch(hw, currentUser, studentIdStr, studentUuidStr) {
  if (!hw || !currentUser) return false;
  if (isHomeworkForStudent(hw, currentUser, [])) return true;
  if (hw.studentId === currentUser.id || hw.student_id === currentUser.id) return true;
  if (studentUuidStr && (hw.studentId === studentUuidStr || hw.student_id === studentUuidStr)) return true;
  if (Array.isArray(hw.targetIds)) {
    if (hw.targetIds.includes(currentUser.id) || (studentUuidStr && hw.targetIds.includes(studentUuidStr))) {
      return true;
    }
    if (
      hw.targetIds.some(
        (tid) => String(tid) === studentIdStr || (studentUuidStr && String(tid) === studentUuidStr)
      )
    ) {
      return true;
    }
  }
  return false;
}

function detectIsExamHw(hw, bookObj) {
  return Boolean(
    hw.type === 'physicalExam' ||
      hw.contentType === 'physicalExam' ||
      hw.raw_data?.type === 'physicalExam' ||
      hw.raw_data?.contentType === 'physicalExam' ||
      hw.isPhysical ||
      hw.raw_data?.isPhysical ||
      hw.bookType === 'exam' ||
      bookObj?.bookType === 'exam' ||
      (hw.title && /deneme|sınav|hazır bulunuşluk|hazir bulunusluk/i.test(hw.title))
  );
}

export function buildAssignedStudyTasks({
  currentUser,
  studentIdStr,
  studentUuidStr,
  homeworks,
  books,
  bookTests,
  submissions,
  studyAssignments,
  coachingProfile,
  precomputedSolvedIndex,
  weekDayDateMap,
}) {
  if (!currentUser) return [];
  const taskList = [];
  const seenTaskKeys = new Set();
  const studentHws = (homeworks || []).filter((hw) =>
    isStudentHwMatch(hw, currentUser, studentIdStr, studentUuidStr)
  );

  // A. Atanmış Ödevler & Denemeler
  studentHws.forEach((hw) => {
    const bookObj = (books || []).find(
      (b) =>
        String(b.id) === String(hw.bookId || hw.raw_data?.bookId) ||
        (toUUID(b.id) && toUUID(b.id) === toUUID(hw.bookId || hw.raw_data?.bookId))
    );
    const cleanBookTitle = (bookObj?.title || hw.title || 'Kitap')
      .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
      .trim();
    const isExam = detectIsExamHw(hw, bookObj);
    const testDates = {
      ...(hw.test_due_dates ||
        hw.testDueDates ||
        hw.scheduleDates ||
        hw.raw_data?.testDueDates ||
        hw.raw_data?.scheduleDates ||
        {}),
    };
    const hasIndividualTestDates = !isExam && Object.keys(testDates).length > 0;

    if (isExam || !hasIndividualTestDates) {
      const isSolved = checkIsTaskSolved(
        { hwId: hw.id, id: hw.id },
        currentUser.id,
        submissions,
        homeworks,
        studyAssignments,
        precomputedSolvedIndex,
        bookTests,
        books
      );
      const qCount =
        Number(
          hw.totalQuestions ||
            hw.questionCount ||
            (Array.isArray(hw.tests)
              ? hw.tests.length
              : Array.isArray(hw.questions)
              ? hw.questions.length
              : 0)
        ) || (isExam ? 54 : 10);
      const hwDueDate = hw.dueDate || hw.due_date || hw.raw_data?.dueDate;
      const assignedDayKey = resolveDayKey(
        hwDueDate || hw.startDate || hw.assignedAt,
        weekDayDateMap
      );
      const dedupeKey = `hw_${hw.id}`;
      if (!seenTaskKeys.has(dedupeKey)) {
        seenTaskKeys.add(dedupeKey);
        taskList.push({
          id: hw.id,
          dedupeKey,
          title: hw.title || (isExam ? 'Deneme Sınavı' : 'Ödev'),
          subtitle: isExam ? '📋 Deneme Sınavı' : hw.subject || 'Ödev Görevi',
          subject: isExam ? '📋 Deneme' : hw.subject || 'Genel',
          unit: hw.unit || '',
          topic: hw.topic || (isExam ? cleanBookTitle : ''),
          questionCount: qCount,
          dueDate: hwDueDate,
          dayKey: assignedDayKey,
          dayName: assignedDayKey
            ? WEEK_DAYS_CONFIG.find((d) => d.key === assignedDayKey)?.long
            : null,
          sourceType: 'homework',
          sourceLabel: isExam ? '📋 Deneme Sınavı' : '📝 Atanmış Ödev',
          type: hw.type || (isExam ? 'physicalExam' : 'standard'),
          isExamTask: isExam,
          isPhysical: isExam || hw.isPhysical || hw.raw_data?.isPhysical,
          realTestId: hw.realTestId || hw.testId || hw.id,
          hwId: hw.id,
          isCompleted: isSolved,
        });
      }
    }
  });

  // B. Kitap Testi Ödevleri
  studentHws.forEach((hw) => {
    const testDates = {
      ...(hw.test_due_dates ||
        hw.testDueDates ||
        hw.scheduleDates ||
        hw.raw_data?.testDueDates ||
        hw.raw_data?.scheduleDates ||
        {}),
    };
    if (Object.keys(testDates).length === 0) return;
    const bookObj = (books || []).find(
      (b) =>
        String(b.id) === String(hw.bookId || hw.raw_data?.bookId) ||
        (toUUID(b.id) && toUUID(b.id) === toUUID(hw.bookId || hw.raw_data?.bookId))
    );
    const cleanBookTitle = (bookObj?.title || hw.title || 'Kitap')
      .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
      .trim();

    Object.entries(testDates).forEach(([testId, dateVal]) => {
      const dedupeKey = `hw_${hw.id}_bt_${testId}`;
      if (seenTaskKeys.has(dedupeKey)) return;
      seenTaskKeys.add(dedupeKey);
      const cleanTestId = String(testId).replace(/^bt_/, '').replace(/^q_/, '');
      const bt = (bookTests || []).find(
        (t) =>
          String(t.id) === String(testId) ||
          String(t.id) === cleanTestId ||
          String(t.id) === `bt_${cleanTestId}`
      );
      const isSolved = checkIsTaskSolved(
        { testId: cleanTestId, bookTestId: cleanTestId, hwId: hw.id, taskType: 'kitap', bookTitle: cleanBookTitle },
        currentUser.id,
        submissions,
        homeworks,
        studyAssignments,
        precomputedSolvedIndex,
        bookTests,
        books
      );
      const qCount =
        Number(bt?.questionCount || bt?.question_count) ||
        (bt?.answerKey ? Object.keys(bt.answerKey).length : 12);
      const assignedDayKey = resolveDayKey(dateVal, weekDayDateMap);

      taskList.push({
        id: dedupeKey,
        dedupeKey,
        title: `${cleanBookTitle} — ${bt?.name || bt?.title || 'Test'}`,
        subtitle: `${cleanBookTitle} Ödevi`,
        subject: bt?.subject || hw.subject || bookObj?.subject || 'Genel',
        unit: bt?.unit || '',
        topic: bt?.topic || '',
        questionCount: qCount,
        dueDate: dateVal,
        dayKey: assignedDayKey,
        dayName: assignedDayKey
          ? WEEK_DAYS_CONFIG.find((d) => d.key === assignedDayKey)?.long
          : null,
        sourceType: 'homework',
        sourceLabel: '📚 Kitap Testi Ödevi',
        bookTestId: cleanTestId,
        realTestId: cleanTestId,
        bookId: bookObj?.id || hw.bookId,
        bookTitle: cleanBookTitle,
        testName: bt?.name || bt?.title,
        answerKey: bt?.answerKey || bt?.answer_key,
        isCompleted: isSolved,
        isBookAssignment: true,
      });
    });
  });

  // C. Haftalık Ders Programı Görevleri
  const weeklyProg = coachingProfile?.weeklyProgram || [];
  weeklyProg.forEach((dayObj) => {
    const rawDay = dayObj.day || 'Pzt';
    const dayKey = resolveDayKey(rawDay, weekDayDateMap) || rawDay;
    const dayCfg = WEEK_DAYS_CONFIG.find((d) => d.key === dayKey) || { long: rawDay };

    (dayObj.items || []).forEach((item, idx) => {
      const matchedBookTest = (bookTests || []).find(
        (bt) => String(bt.id) === String(item.bookTestId || item.testId || item.realTestId)
      );
      const matchedBook = (books || []).find(
        (b) => String(b.id) === String(matchedBookTest?.bookId || item.bookId)
      );
      if (matchedBookTest) {
        const existingBtTask = taskList.find(
          (t) => String(t.bookTestId || t.id) === String(matchedBookTest.id)
        );
        if (existingBtTask) {
          if (!existingBtTask.dayKey) {
            existingBtTask.dayKey = dayKey;
            existingBtTask.dayName = dayCfg.long;
          }
          return;
        }
      }

      const isReading = isReadingStudyTask(item);
      const dedupeKey = `prog_${dayKey}_${item.id || idx}_${item.text || item.topic}`;
      if (seenTaskKeys.has(dedupeKey)) return;
      seenTaskKeys.add(dedupeKey);

      const qCount = isReading ? 0 : Number(item.targetQuestions || item.questionCount) || 20;
      const isSolved = Boolean(
        item.done ||
          checkIsTaskSolved(
            item,
            currentUser.id,
            submissions,
            homeworks,
            studyAssignments,
            precomputedSolvedIndex,
            bookTests,
            books
          )
      );

      taskList.push({
        id: dedupeKey,
        dedupeKey,
        title: `${item.text || item.topic || `${item.subject || 'Ders'} Çalışması`}`,
        subtitle: `${dayCfg.long} Programı`,
        dayName: dayCfg.long,
        dayKey,
        subject: item.subject || 'Genel',
        unit: item.unit || '',
        topic: item.topic || item.text || '',
        questionCount: qCount,
        isReadingTask: isReading,
        sourceType: isReading ? 'okuma' : matchedBookTest ? 'bookTest' : 'program',
        sourceLabel: isReading
          ? '📖 Kitap Okuma'
          : matchedBookTest
          ? '📚 Kitap Testi'
          : '📅 Ders Programı',
        bookTestId: matchedBookTest?.id || item.bookTestId,
        realTestId: matchedBookTest?.id || item.realTestId || item.testId,
        bookTitle: matchedBook?.title,
        isCompleted: isSolved,
        programItem: item,
      });
    });
  });

  return taskList;
}

export function buildWeeklyProgramGrouped({
  currentUser,
  studentIdStr,
  studentUuidStr,
  coachingProfile,
  homeworks,
  books,
  bookTests,
  submissions,
  studyAssignments,
  precomputedSolvedIndex,
  weekDayDateMap,
}) {
  const weeklyProg = coachingProfile?.weeklyProgram || [];
  const studentHws = (homeworks || []).filter((hw) =>
    isStudentHwMatch(hw, currentUser, studentIdStr, studentUuidStr)
  );

  return WEEK_DAYS_CONFIG.map((dayCfg) => {
    const dayTasks = [];
    const seenDayTaskKeys = new Set();
    const dayInfo = weekDayDateMap[dayCfg.key] || {};

    const dayProgObj = weeklyProg.find((d) => resolveDayKey(d.day, weekDayDateMap) === dayCfg.key);
    (dayProgObj?.items || []).forEach((item, idx) => {
      const isReading = isReadingStudyTask(item);
      const dedupeKey = `prog_${dayCfg.key}_${item.id || idx}_${item.text || item.topic}`;
      if (seenDayTaskKeys.has(dedupeKey)) return;
      seenDayTaskKeys.add(dedupeKey);
      const qCount = isReading ? 0 : Number(item.targetQuestions || item.questionCount) || 20;
      const isSolved = Boolean(
        item.done ||
          checkIsTaskSolved(
            item,
            currentUser?.id,
            submissions,
            homeworks,
            studyAssignments,
            precomputedSolvedIndex,
            bookTests,
            books
          )
      );
      const matchedBookTest = (bookTests || []).find(
        (bt) => String(bt.id) === String(item.bookTestId || item.testId || item.realTestId)
      );
      const matchedBook = (books || []).find(
        (b) => String(b.id) === String(matchedBookTest?.bookId || item.bookId)
      );

      dayTasks.push({
        id: dedupeKey,
        dedupeKey,
        title: `${item.text || item.topic || `${item.subject || 'Ders'} Çalışması`}`,
        subtitle: `${dayCfg.long} Programı`,
        dayName: dayCfg.long,
        dayKey: dayCfg.key,
        subject: item.subject || matchedBook?.subject || 'Genel',
        unit: item.unit || matchedBookTest?.unit || '',
        topic: item.topic || item.text || matchedBookTest?.topic || '',
        questionCount: qCount,
        isReadingTask: isReading,
        sourceType: isReading ? 'okuma' : matchedBookTest ? 'bookTest' : 'program',
        sourceLabel: isReading
          ? '📖 Kitap Okuma'
          : matchedBookTest
          ? '📚 Kitap Testi'
          : '📅 Ders Programı',
        bookTestId: matchedBookTest?.id || item.bookTestId,
        realTestId: matchedBookTest?.id || item.realTestId || item.testId,
        bookTitle: matchedBook?.title,
        testName: matchedBookTest?.name || matchedBookTest?.title,
        isCompleted: isSolved,
        programItem: item,
      });
    });

    studentHws.forEach((hw) => {
      const isBook = Boolean(
        hw.isBookAssignment ||
          hw.sourceType === 'trackedBook' ||
          hw.bookId ||
          hw.raw_data?.bookId ||
          (hw.testDueDates && Object.keys(hw.testDueDates).length > 0) ||
          (hw.scheduleDates && Object.keys(hw.scheduleDates).length > 0) ||
          (hw.test_due_dates && Object.keys(hw.test_due_dates).length > 0) ||
          (hw.title && /kitap|seti|soru bankası|paragraf|atlı karınca|artıbir/i.test(hw.title))
      );
      const bookObj = (books || []).find(
        (b) =>
          String(b.id) === String(hw.bookId || hw.raw_data?.bookId) ||
          (toUUID(b.id) && toUUID(b.id) === toUUID(hw.bookId || hw.raw_data?.bookId))
      );
      if (isBook && !bookObj) return;

      const cleanBookTitle = (bookObj?.title || hw.title || 'Kitap')
        .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
        .replace(/\s*\(Tüm Kitap\)/gi, '')
        .trim();
      const testDates = {
        ...(hw.test_due_dates ||
          hw.testDueDates ||
          hw.scheduleDates ||
          hw.raw_data?.testDueDates ||
          hw.raw_data?.scheduleDates ||
          {}),
      };

      if (isBook && Object.keys(testDates).length > 0) {
        Object.entries(testDates).forEach(([testId, tDateStr]) => {
          if (!tDateStr) return;
          const cleanTestId = String(testId).replace(/^bt_/, '').replace(/^q_/, '');
          const testUuid = toUUID(cleanTestId);
          const targetDayKey = resolveDayKey(tDateStr, weekDayDateMap);
          const isExplicitDate = String(tDateStr).includes('-') || String(tDateStr).includes('.');
          const isMatchDate = isExplicitDate
            ? dayInfo.ymd && tDateStr.startsWith(dayInfo.ymd)
            : targetDayKey === dayCfg.key;
          if (!isMatchDate) return;

          const canonicalTestId = testUuid || cleanTestId;
          const dedupeKey = `bt_${canonicalTestId}`;
          if (seenDayTaskKeys.has(dedupeKey) || seenDayTaskKeys.has(`bt_${cleanTestId}`)) return;
          seenDayTaskKeys.add(dedupeKey);
          seenDayTaskKeys.add(`bt_${cleanTestId}`);

          let bt = (bookTests || []).find((b) => {
            const bId = String(b.id);
            return bId === cleanTestId || bId === String(testId) || (testUuid && toUUID(bId) === testUuid);
          });

          let resolvedSubject = bt?.subject || bt?.subjectName || '';
          let resolvedUnit = bt?.unit || bt?.unitName || '';
          const sId = bt?.subjectId || bt?.subject_id;
          const tId = bt?.topicId || bt?.topic_id;
          let bookSubjects = bookObj?.subjects || [];
          if (typeof bookSubjects === 'string') {
            try {
              bookSubjects = JSON.parse(bookSubjects);
            } catch {
              bookSubjects = [];
            }
          }

          if (Array.isArray(bookSubjects)) {
            for (const subj of bookSubjects) {
              if (!subj || subj.__meta === true || subj.id === '__book_meta__') continue;
              const isSubjMatch = sId && String(subj.id) === String(sId);
              let isTopicMatch = false;
              if (!bt && Array.isArray(subj.tests)) {
                const directTest = subj.tests.find((t) => {
                  const tid = String(t.id);
                  return tid === cleanTestId || tid === String(testId) || (testUuid && toUUID(tid) === testUuid);
                });
                if (directTest) {
                  bt = directTest;
                  if (!resolvedSubject) resolvedSubject = subj.name;
                  break;
                }
              }
              for (const top of subj.topics || []) {
                const topTest = (top.tests || []).find((t) => {
                  const tid = String(t.id);
                  return tid === cleanTestId || tid === String(testId) || (testUuid && toUUID(tid) === testUuid);
                });
                if ((tId && String(top.id) === String(tId)) || topTest) {
                  resolvedUnit = top.name;
                  isTopicMatch = true;
                  if (!bt && topTest) bt = topTest;
                  break;
                }
              }
              if (isSubjMatch || isTopicMatch) {
                if (!resolvedSubject) resolvedSubject = subj.name;
                break;
              }
            }
          }

          if (!resolvedSubject) resolvedSubject = hw.subject || bookObj?.subject || 'Genel';
          const qCount =
            Number(bt?.questionCount || bt?.question_count) ||
            (bt?.answerKey
              ? Object.keys(bt.answerKey).filter((k) => k !== '__meta' && k !== 'meta').length
              : 12);
          const isSolved = checkIsTaskSolved(
            {
              testId: cleanTestId,
              bookTestId: cleanTestId,
              hwId: hw.id,
              taskType: 'kitap',
              subject: resolvedSubject,
              unitTopic: resolvedUnit,
              bookTitle: cleanBookTitle,
            },
            currentUser?.id,
            submissions,
            homeworks,
            studyAssignments,
            precomputedSolvedIndex,
            bookTests,
            books
          );

          dayTasks.push({
            id: dedupeKey,
            dedupeKey,
            title: `${cleanBookTitle} — ${bt?.name || bt?.title || 'Test'}`,
            subtitle: `${dayCfg.long} Kitap Testi`,
            dayName: dayCfg.long,
            dayKey: dayCfg.key,
            subject: resolvedSubject,
            unit: resolvedUnit || bt?.unit || bt?.unitName || '',
            topic: resolvedUnit || bt?.topic || bt?.topicName || '',
            questionCount: qCount,
            dueDate: tDateStr,
            sourceType: 'program',
            sourceLabel: '📚 Kitap Testi',
            bookTestId: cleanTestId,
            realTestId: cleanTestId,
            bookId: bookObj?.id || hw.bookId,
            bookTitle: cleanBookTitle,
            testName: bt?.name || bt?.title,
            answerKey: bt?.answerKey || bt?.answer_key,
            isCompleted: isSolved,
            isBookAssignment: true,
          });
        });
      }

      const hwDueDate = hw.dueDate || hw.due_date || hw.raw_data?.dueDate;
      const isExam = detectIsExamHw(hw, bookObj);
      if (hwDueDate && (isExam || !isBook || Object.keys(testDates).length === 0)) {
        const hwDayKey = resolveDayKey(hwDueDate, weekDayDateMap);
        const isExplicitDate = String(hwDueDate).includes('-') || String(hwDueDate).includes('.');
        const isDateMatch = isExplicitDate
          ? dayInfo.ymd && hwDueDate.startsWith(dayInfo.ymd)
          : hwDayKey === dayCfg.key;

        if (isDateMatch) {
          const dedupeKey = `hw_${hw.id}`;
          if (!seenDayTaskKeys.has(dedupeKey)) {
            seenDayTaskKeys.add(dedupeKey);
            const qCount =
              Number(
                hw.totalQuestions ||
                  hw.questionCount ||
                  (Array.isArray(hw.tests)
                    ? hw.tests.length
                    : Array.isArray(hw.questions)
                    ? hw.questions.length
                    : 0)
              ) || (isExam ? 54 : 12);
            const isSolved = checkIsTaskSolved(
              { hwId: hw.id, id: hw.id },
              currentUser?.id,
              submissions,
              homeworks,
              studyAssignments,
              precomputedSolvedIndex,
              bookTests,
              books
            );
            dayTasks.push({
              id: dedupeKey,
              dedupeKey,
              title: hw.title || (isExam ? 'Deneme Sınavı' : 'Ödev Görevi'),
              subtitle: isExam ? `${dayCfg.long} Denemesi` : `${dayCfg.long} Ödevi`,
              dayName: dayCfg.long,
              dayKey: dayCfg.key,
              subject: isExam ? '📋 Deneme' : hw.subject || 'Genel',
              unit: hw.unit || '',
              topic: hw.topic || (isExam ? cleanBookTitle : ''),
              questionCount: qCount,
              dueDate: hwDueDate,
              sourceType: 'program',
              sourceLabel: isExam ? '📋 Deneme Sınavı' : '📝 Atanmış Ödev',
              isExamTask: isExam,
              isPhysical: isExam || hw.isPhysical || hw.raw_data?.isPhysical,
              realTestId: hw.realTestId || hw.testId || hw.id,
              hwId: hw.id,
              isCompleted: isSolved,
            });
          }
        }
      }
    });

    return {
      ...dayCfg,
      dateLabel: dayInfo.dateLabel || '',
      tasks: dayTasks,
      totalQuestions: dayTasks.reduce((acc, t) => acc + (Number(t.questionCount) || 0), 0),
      completedCount: dayTasks.filter((t) => t.isCompleted).length,
    };
  });
}

export function findMatchedBookTest(selectedTask, bookTests = []) {
  if (!selectedTask || !Array.isArray(bookTests)) return null;
  const testId = String(
    selectedTask.bookTestId || selectedTask.realTestId || selectedTask.testId || selectedTask.id || ''
  );
  const cleanTId = testId.replace(/^bt_|^test_/, '');
  const found = bookTests.find((bt) => {
    const btId = String(bt.id || '');
    return btId === testId || btId.replace(/^bt_|^test_/, '') === cleanTId;
  });
  if (found) return found;

  if (selectedTask.bookId) {
    const byBook = bookTests.filter(
      (bt) => String(bt.book_id || bt.bookId) === String(selectedTask.bookId)
    );
    if (selectedTask.testOrder !== undefined) {
      const byOrder = byBook.find(
        (bt) => Number(bt.test_order || bt.testOrder) === Number(selectedTask.testOrder)
      );
      if (byOrder) return byOrder;
    }
    if (selectedTask.title) {
      const cleanTitle = (t) => String(t || '').trim().toLowerCase();
      const byTitle = byBook.find((bt) => cleanTitle(bt.title) === cleanTitle(selectedTask.title));
      if (byTitle) return byTitle;
    }
  }
  return null;
}

export function resolveTestAnswerKey(rawAnswerKey, targetGoalCount) {
  if (!rawAnswerKey) return null;
  if (typeof rawAnswerKey === 'object' && !Array.isArray(rawAnswerKey)) {
    const arr = [];
    const total = Math.max(
      Object.keys(rawAnswerKey).filter((k) => k !== '__meta' && k !== 'meta').length,
      targetGoalCount || 1
    );
    for (let i = 1; i <= total; i++) {
      const val = rawAnswerKey[String(i)] ?? rawAnswerKey[i] ?? rawAnswerKey[String(i - 1)] ?? rawAnswerKey[i - 1];
      arr.push(val !== undefined && val !== null ? String(val).trim() : null);
    }
    return arr.some(Boolean) ? arr : null;
  }
  if (Array.isArray(rawAnswerKey) && rawAnswerKey.length > 0) {
    return rawAnswerKey.map((k) => (k !== undefined && k !== null ? String(k).trim() : null));
  }
  return null;
}

export function detectIsOpenEndedTest(selectedTask, matchedTestObj, rawAnswerKey) {
  if (
    selectedTask?.isOpenEnded === true ||
    selectedTask?.questionType === 'acik_uclu' ||
    selectedTask?.type === 'acik_uclu'
  ) {
    return true;
  }
  if (
    matchedTestObj?.isOpenEnded === true ||
    matchedTestObj?.questionType === 'acik_uclu' ||
    matchedTestObj?.type === 'acik_uclu'
  ) {
    return true;
  }
  if (rawAnswerKey && typeof rawAnswerKey === 'object') {
    const meta = rawAnswerKey.__meta || rawAnswerKey.meta;
    if (meta && (meta.isOpenEnded || meta.type === 'acik_uclu')) return true;
    const nonMetaVals = Object.entries(rawAnswerKey)
      .filter(([k]) => k !== '__meta' && k !== 'meta')
      .map(([, v]) => String(v || '').trim());
    if (nonMetaVals.length > 0 && nonMetaVals.some((v) => v.length > 1 && !/^[A-E]$/i.test(v))) {
      return true;
    }
  }
  return false;
}

export function buildTrackedSubjectsList(subjectStats = {}) {
  return STUDY_SUBJECTS.map((subj) => {
    const stat = subjectStats[subj.id];
    const hasData = Boolean(stat && stat.totalQuestions > 0 && stat.totalSeconds > 0);
    const avgSec = hasData ? Math.round(stat.totalSeconds / stat.totalQuestions) : 0;
    return {
      ...subj,
      hasData,
      avgSec,
      totalQuestions: stat?.totalQuestions || 0,
      totalSeconds: stat?.totalSeconds || 0,
      sessionCount: stat?.sessionCount || 0,
      evaluation: getSpeedEvaluation(avgSec, subj.defaultMinPerQ),
    };
  });
}

import { isHomeworkForStudent, isExamBook } from '../../../utils/testResolver';
import { checkIsAnswerCorrect, resolveQuestionCorrectAnswer, formatAnswerLetter } from '../../../utils/answerEvaluation';
import { toUUID } from '../../../services/supabaseService';
import { cleanAssignmentTitle } from '../../../config/subjectThemes';

/**
 * Checks whether a submission belongs to the target student.
 */
function isSubmissionForStudent(sub, student) {
  if (!sub || !student) return false;
  const studentIdStr = String(student.id || '');
  const studentUuidStr = String(toUUID(student.id) || student.uuid || '');
  const sStudentId = String(sub.studentId || sub.student_id || sub.user_id || sub.userId || '');
  if (!sStudentId) return false;
  if (sStudentId === studentIdStr) return true;
  if (studentUuidStr && (sStudentId === studentUuidStr || toUUID(sStudentId) === studentUuidStr)) return true;
  if (studentIdStr && toUUID(studentIdStr) === sStudentId) return true;
  return false;
}

/**
 * Matches a submission to a homework assignment.
 */
function isSubmissionMatchingHomework(sub, hw, student) {
  if (!sub || !isSubmissionForStudent(sub, student)) return false;
  if (sub.status === 'in_progress' || sub.status === 'draft') return false;

  const hwIdStr = String(hw?.id || '');
  const cleanHwId = hwIdStr.replace(/^hw_/, '');
  const sHwId = String(sub.hwId || sub.homeworkId || '');
  const sTestId = String(sub.testId || '');
  const sRealTestId = String(sub.realTestId || sub.metadata?.realTestId || '');
  const sId = String(sub.id || '');

  if (sHwId && (sHwId === hwIdStr || sHwId === cleanHwId || sHwId.replace(/^hw_/, '') === cleanHwId)) return true;
  if (
    sTestId &&
    (sTestId === hwIdStr ||
      sTestId === cleanHwId ||
      sTestId.replace(/^hw_/, '') === cleanHwId ||
      sTestId.replace(/^q_/, '') === cleanHwId)
  ) {
    return true;
  }
  if (sId && (sId === hwIdStr || sId === cleanHwId)) return true;

  if (hw.questionIds?.length === 1 || hw.selectedQuestions?.length === 1) {
    const singleQId = String(hw.questionIds?.[0] || hw.selectedQuestions?.[0]);
    if (sTestId === singleQId || sRealTestId === singleQId) return true;
  }

  return false;
}

/**
 * Builds the student's normalized homework list (excluding tracked-book assignments).
 */
export function buildStudentHomeworkList({ homeworks = [], submissions = [], student, grades = [], books = [] }) {
  if (!student) return [];

  return homeworks
    .filter((hw) => {
      if (!hw || hw.id === 'global_ai_config' || hw.subject === 'SYSTEM' || String(hw.title || '').includes('GLOBAL_AI_CONFIG')) {
        return false;
      }
      return isHomeworkForStudent(hw, student, grades);
    })
    .flatMap((hw) => {
      const bookObj = books.find((b) => String(b.id) === String(hw.bookId));
      const isExam = hw.type === 'physicalExam' || hw.contentType === 'physicalExam' || bookObj?.bookType === 'exam' || hw.isPhysical;

      if (isExam) {
        const sub =
          (hw.submissions || []).find((s) => isSubmissionMatchingHomework(s, hw, student)) ||
          submissions.find((s) => isSubmissionMatchingHomework(s, hw, student));

        const qCount = hw.totalQuestions || (bookObj?.subjects || []).reduce((acc, s) => acc + (s.count || 20), 0) || 90;
        const correctAnswers = sub
          ? typeof sub.correctCount === 'number'
            ? sub.correctCount
            : typeof sub.score === 'number' && sub.score <= 100 && sub.totalQuestions
              ? Math.round((sub.score / 100) * sub.totalQuestions)
              : sub.score || 0
          : 0;
        const scorePct = sub
          ? sub.scorePercentage !== undefined && sub.scorePercentage !== null
            ? Math.round(Number(sub.scorePercentage))
            : typeof sub.score === 'number' && sub.score <= 100
              ? Math.round(sub.score)
              : sub.totalQuestions
                ? Math.round(((sub.correctCount || 0) / sub.totalQuestions) * 100)
                : null
          : null;

        return [
          {
            ...hw,
            type: 'physicalExam',
            contentType: 'physicalExam',
            isPhysical: true,
            status: sub ? 'Sonuçlandı' : 'Atandı',
            isDone: Boolean(sub),
            questionCount: qCount,
            correctAnswers,
            totalScoreQuestions: sub?.totalQuestions || qCount,
            scorePct,
            submissionId: sub?.id,
            submittedAt: sub?.submittedAt || sub?.createdAt,
            realTestId: hw.id,
            hwId: hw.id,
            bookId: hw.bookId || bookObj?.id,
            displayTitle: cleanAssignmentTitle(hw.title || hw.name || 'Deneme Sınavı', hw.bookTitle || '', hw.testName || '')
          }
        ];
      }

      const isBook = hw.isBookAssignment || hw.sourceType === 'trackedBook' || (hw.bookId && bookObj);
      if (isBook) return [];

      const sub =
        (hw.submissions || []).find((s) => isSubmissionMatchingHomework(s, hw, student)) ||
        submissions.find((s) => isSubmissionMatchingHomework(s, hw, student));

      let qCount = hw.totalQuestions || hw.questionCount || 0;
      if (!qCount && Array.isArray(hw.tests) && hw.tests.length > 0) {
        qCount = hw.tests.reduce((acc, t) => acc + (typeof t === 'object' ? t.questionCount || t.qCount || 12 : 12), 0);
      }
      if (!qCount && Array.isArray(hw.sections) && hw.sections.length > 0) {
        qCount = hw.sections.reduce((acc, sec) => acc + (sec.qCount || sec.questionCount || 0), 0);
      }
      if (!qCount && Array.isArray(hw.questionIds) && hw.questionIds.length > 0) {
        qCount = hw.questionIds.length;
      }
      if (!qCount) qCount = 1;

      const sectionCount =
        Array.isArray(hw.tests) && hw.tests.length > 1
          ? hw.tests.length
          : Array.isArray(hw.sections) && hw.sections.length > 1
            ? hw.sections.length
            : 1;

      let correctCount = 0;
      if (sub) {
        if (Array.isArray(sub.answers) && sub.answers.length > 0) {
          sub.answers.forEach((ans, aIdx) => {
            const qNo = ans.questionNoInSection || ans.questionNo || aIdx + 1;
            const userAns = ans.userAnswer;
            if (userAns === null || userAns === undefined || userAns === '' || userAns === 'empty') return;

            const resolvedCorrect = resolveQuestionCorrectAnswer(qNo, null, ans, hw, []);
            const uLetter = formatAnswerLetter(userAns);
            const cLetter = formatAnswerLetter(resolvedCorrect);

            const isRight =
              uLetter && cLetter
                ? uLetter === cLetter
                : ans.isCorrect !== undefined && ans.isCorrect !== null
                  ? ans.isCorrect
                  : checkIsAnswerCorrect(userAns, null, hw, qNo);

            if (isRight === true) correctCount++;
          });
        } else if (typeof sub.correctCount === 'number') {
          correctCount = sub.correctCount;
        } else if (typeof sub.score === 'number' && sub.score <= 100 && qCount > 0) {
          correctCount = Math.round((sub.score / 100) * qCount);
        }
      }

      let scorePct = null;
      if (sub) {
        if (qCount > 0) scorePct = Math.round((correctCount / qCount) * 100);
        else if (sub.scorePercentage !== undefined && sub.scorePercentage !== null) scorePct = Math.round(Number(sub.scorePercentage));
        else if (typeof sub.score === 'number' && sub.score <= 100) scorePct = Math.round(sub.score);
      }

      return [
        {
          ...hw,
          id: hw.id,
          realTestId: hw.id,
          testId: hw.id,
          hwId: hw.id,
          title: hw.title || hw.name || 'Ödev Testi',
          displayTitle: cleanAssignmentTitle(hw.title || hw.name || 'Ödev Testi', hw.bookTitle || '', hw.testName || ''),
          status: sub ? 'Sonuçlandı' : 'Atandı',
          isDone: Boolean(sub),
          questionCount: qCount,
          sectionCount,
          correctAnswers: correctCount,
          totalScoreQuestions: qCount,
          scorePct,
          submissionId: sub?.id,
          submittedAt: sub?.submittedAt || sub?.createdAt
        }
      ];
    });
}

/**
 * Filters and groups homeworks into overdue, today, tomorrow, future dates, undated, and completed.
 */
export function groupHomeworksByDueDate({ allTests = [], activeTab = 'pending', selectedSubject = 'all', searchQuery = '' }) {
  let list = allTests;
  if (activeTab === 'pending') list = allTests.filter((t) => !t.isDone);
  else if (activeTab === 'completed') list = allTests.filter((t) => t.isDone);

  if (selectedSubject !== 'all') {
    list = list.filter((t) => t.subject === selectedSubject);
  }

  const q = searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (t) =>
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.testName && t.testName.toLowerCase().includes(q)) ||
        (t.bookTitle && t.bookTitle.toLowerCase().includes(q)) ||
        (t.subject && t.subject.toLowerCase().includes(q))
    );
  }

  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);
  const todayTime = todayObj.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  const overdue = [];
  const todayItems = [];
  const tomorrowItems = [];
  const futureMap = {};
  const noDueDate = [];
  const completedList = [];

  list.forEach((task) => {
    if (activeTab === 'completed' || task.isDone) {
      completedList.push(task);
      return;
    }

    const rawDue = task.dueDate || task.assignedDueDate;
    if (!rawDue) {
      noDueDate.push(task);
      return;
    }

    const d = new Date(rawDue);
    if (isNaN(d.getTime())) {
      noDueDate.push(task);
      return;
    }

    const itemDayTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((itemDayTime - todayTime) / oneDayMs);

    const enriched = {
      ...task,
      diffDays,
      isOverdue: diffDays < 0,
      isDueToday: diffDays === 0,
      dueLabel: d.toLocaleDateString('tr-TR')
    };

    if (diffDays < 0) overdue.push(enriched);
    else if (diffDays === 0) todayItems.push(enriched);
    else if (diffDays === 1) tomorrowItems.push(enriched);
    else {
      const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!futureMap[ymd]) futureMap[ymd] = { dateObj: d, items: [] };
      futureMap[ymd].items.push(enriched);
    }
  });

  const groups = [];
  if (overdue.length > 0) {
    groups.push({ id: 'overdue', title: 'Süresi Dolan / Geciken Ödevler', emoji: '🔥', tone: 'rose', items: overdue });
  }
  if (todayItems.length > 0) {
    const todayFormatted = todayObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    groups.push({ id: 'today', title: `Bugünün Ödevleri (${todayFormatted})`, emoji: '⚡', tone: 'amber', isToday: true, items: todayItems });
  }
  if (tomorrowItems.length > 0) {
    const tomFormatted = new Date(todayTime + oneDayMs).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    groups.push({ id: 'tomorrow', title: `Yarının Ödevleri (${tomFormatted})`, emoji: '📅', tone: 'indigo', items: tomorrowItems });
  }

  Object.keys(futureMap)
    .sort()
    .forEach((ymd) => {
      const entry = futureMap[ymd];
      const formatted = entry.dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
      groups.push({ id: ymd, title: formatted, emoji: '📅', tone: 'sky', items: entry.items });
    });

  if (noDueDate.length > 0) {
    groups.push({ id: 'no_due', title: 'Tarihsiz / Genel Ödevler', emoji: '📌', tone: 'slate', items: noDueDate });
  }
  if (completedList.length > 0) {
    groups.push({ id: 'completed', title: 'Tamamlanan Ödevler', emoji: '✅', tone: 'emerald', items: completedList });
  }

  return groups;
}

/**
 * Determines whether a task represents a physical exam.
 */
export function isPhysicalHomeworkTask(task) {
  const isHtmlOrDigital = Boolean(
    task.isHtml ||
      task.contentType === 'html' ||
      task.formatType === 'html' ||
      task.htmlPayload ||
      task.raw_data?.contentType === 'html' ||
      task.raw_data?.htmlPayload ||
      task.sourceType === 'questionBank'
  );
  return (
    !isHtmlOrDigital &&
    (task.type === 'physicalExam' || task.isPhysical || task.contentType === 'physicalExam' || isExamBook(task))
  );
}

import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { MEB_6_WEEKLY_HOURS, buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import {
  MEB_5_WEEKLY_HOURS,
  MEB_2026_2027_CALENDAR_META,
  getMebWeeklyScheduleForSubjects,
  findActiveMebWeek
} from '../data/meb5WeeklyPlan';

function loadLocalMebMap(studentId) {
  if (!studentId) return {};
  try {
    const raw = localStorage.getItem(`etest_meb_studied_${studentId}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function shortSubjectName(name = '') {
  return String(name || '')
    .replace(' ve Ahlak Bilgisi', '')
    .replace(' Bilgisi', '')
    .replace(' Bilimleri', '')
    .trim();
}

export function computeMebPaceSummary({
  studentId,
  coachingProfile = null,
  gradeLevel = 5,
  curData = null,
  refDate = new Date()
}) {
  const gradeSubjects =
    Number(gradeLevel) === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS;
  const activeWeeklyHours = Number(gradeLevel) === 6 ? MEB_6_WEEKLY_HOURS : MEB_5_WEEKLY_HOURS;
  const schedule = getMebWeeklyScheduleForSubjects(gradeSubjects, activeWeeklyHours);
  const activeWeekRow = findActiveMebWeek(schedule.rows, refDate);

  const localMap = loadLocalMebMap(studentId);
  const remoteMap =
    coachingProfile?.mebStudiedMap && typeof coachingProfile.mebStudiedMap === 'object'
      ? coachingProfile.mebStudiedMap
      : {};
  const studiedMap = { ...remoteMap, ...localMap };

  const [sy, sm, sd] = String(MEB_2026_2027_CALENDAR_META.term1Start).split('-').map(Number);
  const [ey, em, ed] = String(MEB_2026_2027_CALENDAR_META.academicEnd).split('-').map(Number);
  const startDate = new Date(sy, (sm || 1) - 1, sd || 1);
  const endDate = new Date(ey, (em || 1) - 1, ed || 1, 23, 59, 59);
  const beforeStart = refDate < startDate;
  const afterEnd = refDate > endDate;

  let throughWeekNo = 0;
  if (beforeStart) {
    throughWeekNo = 0;
  } else if (afterEnd) {
    throughWeekNo = schedule.totalInstructionalWeeks;
  } else if (activeWeekRow) {
    if (activeWeekRow.isBreak) {
      const activeIdx = schedule.rows.findIndex((r) => r.id === activeWeekRow.id);
      for (let i = activeIdx - 1; i >= 0; i -= 1) {
        const r = schedule.rows[i];
        if (!r.isBreak && r.weekNo) {
          throughWeekNo = r.weekNo;
          break;
        }
      }
    } else {
      throughWeekNo = activeWeekRow.weekNo || 0;
    }
  }

  const subjectKeys = {};
  gradeSubjects.forEach((subj) => {
    subjectKeys[subj.id] = new Set();
  });
  const keyFirstWeek = new Map();
  schedule.rows.forEach((row) => {
    if (row.isBreak || row.weekNo == null) return;
    gradeSubjects.forEach((subj) => {
      const entries = row.subjects?.[subj.id]?.topicEntriesThisWeek || [];
      entries.forEach((entry) => {
        const k = entry?.key;
        if (!k || !subjectKeys[subj.id]) return;
        subjectKeys[subj.id].add(k);
        if (!keyFirstWeek.has(k)) keyFirstWeek.set(k, row.weekNo);
      });
    });
  });

  const isStudied = (key) => {
    const val = studiedMap[key];
    return val === true || val === 'studied';
  };

  let expectedCount = 0;
  let expectedDoneCount = 0;
  let aheadCount = 0;
  let behindCount = 0;
  let totalScheduledCount = 0;
  let studiedScheduledCount = 0;

  const subjects = gradeSubjects.map((subj) => {
    let expectedTotal = 0;
    let expectedDone = 0;
    let ahead = 0;
    let total = 0;
    subjectKeys[subj.id].forEach((k) => {
      total += 1;
      const firstWeek = keyFirstWeek.get(k) || 1;
      const done = isStudied(k);
      if (firstWeek <= throughWeekNo) {
        expectedTotal += 1;
        if (done) expectedDone += 1;
      } else if (done) {
        ahead += 1;
      }
    });
    const behind = expectedTotal - expectedDone;
    const studiedTotal = expectedDone + ahead;

    expectedCount += expectedTotal;
    expectedDoneCount += expectedDone;
    aheadCount += ahead;
    behindCount += behind;
    totalScheduledCount += total;
    studiedScheduledCount += studiedTotal;

    const currentCell =
      activeWeekRow && !activeWeekRow.isBreak ? activeWeekRow.subjects?.[subj.id] || null : null;

    return {
      id: subj.id,
      name: subj.name,
      shortName: shortSubjectName(subj.name),
      emoji: subj.emoji || '📘',
      expectedCount: expectedTotal,
      expectedDone,
      aheadCount: ahead,
      behindCount: behind,
      studiedTotal,
      totalCount: total,
      net: ahead - behind,
      expectedPct: expectedTotal > 0 ? Math.round((expectedDone / expectedTotal) * 100) : 100,
      overallPct: total > 0 ? Math.round((studiedTotal / total) * 100) : 0,
      currentTopic: currentCell?.themeName || ''
    };
  });

  const net = aheadCount - behindCount;
  const syncStatus = beforeStart
    ? 'pre'
    : behindCount > 0
      ? 'behind'
      : aheadCount > 0
        ? 'ahead'
        : 'synced';

  return {
    activeWeekRow,
    throughWeekNo,
    totalInstructionalWeeks: schedule.totalInstructionalWeeks,
    expectedCount,
    expectedDoneCount,
    aheadCount,
    behindCount,
    net,
    syncStatus,
    totalScheduledCount,
    studiedScheduledCount,
    expectedPct: expectedCount > 0 ? Math.round((expectedDoneCount / expectedCount) * 100) : 100,
    subjects
  };
}
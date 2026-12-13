import { DERSLIG_5_SUBJECTS } from './derslig5Curriculum';

/**
 * 2026-2027 MEB Resmi Çalışma Takvimi (Ortaokul 5. Sınıf - Türkiye Yüzyılı Maarif Modeli)
 * - 1. Dönem Başlangıcı: 14 Eylül 2026
 * - 1. Dönem Ara Tatili: 16-20 Kasım 2026
 * - Yarıyıl Tatili (Sömestr): 25 Ocak - 5 Şubat 2027 (2 hafta)
 * - 2. Dönem Başlangıcı: 8 Şubat 2027
 * - 2. Dönem Ara Tatili: 8-12 Mart 2027
 * - Okulların Kapanışı: 25 Haziran 2027
 */
export const MEB_2026_2027_CALENDAR_META = {
  academicYear: '2026-2027',
  term1Start: '2026-09-14',
  term1BreakStart: '2026-11-16',
  term1BreakEnd: '2026-11-20',
  term1End: '2027-01-22',
  semesterBreakStart: '2027-01-25',
  semesterBreakEnd: '2027-02-05',
  term2Start: '2027-02-08',
  term2BreakStart: '2027-03-08',
  term2BreakEnd: '2027-03-12',
  academicEnd: '2027-06-25'
};

export const MEB_5_WEEKLY_HOURS = {
  turkce: 6,
  matematik: 5,
  'fen-bilimleri': 4,
  'sosyal-bilgiler': 3,
  ingilizce: 3,
  'din-kulturu': 2
};

const MONTHS_SHORT_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function toYMD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatWeekRange(mon, fri) {
  const sameMonth = mon.getMonth() === fri.getMonth();
  if (sameMonth) {
    return `${mon.getDate()}–${fri.getDate()} ${MONTHS_SHORT_TR[fri.getMonth()]} ${fri.getFullYear()}`;
  }
  return `${mon.getDate()} ${MONTHS_SHORT_TR[mon.getMonth()]} – ${fri.getDate()} ${MONTHS_SHORT_TR[fri.getMonth()]} ${fri.getFullYear()}`;
}

const HOLIDAY_MONDAYS = {
  '2026-11-16': { title: '1. Dönem Ara Tatili', term: 1 },
  '2027-01-25': { title: 'Yarıyıl Tatili (1. Hafta)', term: 1 },
  '2027-02-01': { title: 'Yarıyıl Tatili (2. Hafta)', term: 1 },
  '2027-03-08': { title: '2. Dönem Ara Tatili', term: 2 }
};

export function buildMeb2026Calendar() {
  const weeks = [];
  const cursor = new Date(2026, 8, 14, 12, 0, 0); // 14 Eyl 2026
  const endLimit = new Date(2027, 5, 25, 12, 0, 0); // 25 Haz 2027
  let instructionalWeek = 0;

  while (cursor <= endLimit) {
    const mon = new Date(cursor);
    const fri = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 4, 12, 0, 0);
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 12, 0, 0);
    const startYMD = toYMD(mon);
    const friYMD = toYMD(fri);
    const endYMD = toYMD(sun);
    const term = startYMD >= '2027-02-08' ? 2 : 1;
    const holidayInfo = HOLIDAY_MONDAYS[startYMD] || null;

    if (holidayInfo) {
      weeks.push({
        id: `break_${startYMD}`,
        weekNo: null,
        isBreak: true,
        breakTitle: holidayInfo.title,
        term: holidayInfo.term,
        startYMD,
        friYMD,
        endYMD,
        dateRangeLabel: formatWeekRange(mon, fri),
        monthLabel: `${MONTHS_SHORT_TR[mon.getMonth()]} ${mon.getFullYear()}`
      });
    } else {
      instructionalWeek += 1;
      weeks.push({
        id: `week_${instructionalWeek}`,
        weekNo: instructionalWeek,
        isBreak: false,
        breakTitle: null,
        term,
        startYMD,
        friYMD,
        endYMD,
        dateRangeLabel: formatWeekRange(mon, fri),
        monthLabel: `${MONTHS_SHORT_TR[mon.getMonth()]} ${mon.getFullYear()}`
      });
    }

    cursor.setDate(cursor.getDate() + 7);
  }

  return weeks;
}

/**
 * Distributes all units of a subject across totalInstructionalWeeks proportionally
 * to each unit's official curriculum hours (largest-remainder rounding ensures exact sum).
 */
function allocateUnitsToWeeks(subject, totalInstructionalWeeks) {
  const flatUnits = [];
  subject.themes.forEach((theme) => {
    theme.units.forEach((unit) => {
      flatUnits.push({
        theme,
        unit,
        hours: Math.max(1, Number(unit.hours) || 10)
      });
    });
  });

  if (flatUnits.length === 0) return [];

  const totalHours = flatUnits.reduce((sum, entry) => sum + entry.hours, 0);
  const rawShares = flatUnits.map((entry, idx) => {
    const exact = (entry.hours / totalHours) * totalInstructionalWeeks;
    const base = Math.max(1, Math.floor(exact));
    return { idx, base, rem: exact - Math.floor(exact) };
  });

  let allocated = rawShares.reduce((s, r) => s + r.base, 0);

  // Adjust using largest-remainder / smallest-remainder while keeping every unit >= 1 week
  if (allocated < totalInstructionalWeeks) {
    const byRemDesc = [...rawShares].sort((a, b) => b.rem - a.rem);
    let ptr = 0;
    while (allocated < totalInstructionalWeeks) {
      byRemDesc[ptr % byRemDesc.length].base += 1;
      allocated += 1;
      ptr += 1;
    }
  } else if (allocated > totalInstructionalWeeks) {
    const byRemAsc = [...rawShares].sort((a, b) => a.rem - b.rem);
    let safety = 0;
    while (allocated > totalInstructionalWeeks && safety < 200) {
      safety += 1;
      for (const item of byRemAsc) {
        if (allocated <= totalInstructionalWeeks) break;
        if (item.base > 1) {
          item.base -= 1;
          allocated -= 1;
        }
      }
    }
  }

  const perWeekAssignments = [];
  flatUnits.forEach((entry, uIdx) => {
    const spanWeeks = rawShares[uIdx].base;
    const topics = entry.unit.topics || [];

    for (let w = 0; w < spanWeeks; w++) {
      // Slice topics cleanly across the unit's week span
      const startTopic = Math.floor((w / spanWeeks) * topics.length);
      const endTopic =
        w === spanWeeks - 1
          ? topics.length
          : Math.max(startTopic + (topics.length > spanWeeks ? 1 : 0), Math.floor(((w + 1) / spanWeeks) * topics.length));
      const sliceFromIdx =
        topics.slice(startTopic, endTopic).length > 0
          ? startTopic
          : Math.min(w, Math.max(0, topics.length - 1));
      const sliceToIdx =
        topics.slice(startTopic, endTopic).length > 0
          ? endTopic
          : sliceFromIdx + 1;
      const topicEntriesThisWeek = [];
      for (let tIdx = sliceFromIdx; tIdx < sliceToIdx && tIdx < topics.length; tIdx++) {
        topicEntriesThisWeek.push({
          name: topics[tIdx],
          key: `${entry.unit.id}__${tIdx}`,
          index: tIdx
        });
      }
      const topicsThisWeek = topicEntriesThisWeek.map((t) => t.name);

      perWeekAssignments.push({
        themeId: entry.theme.id,
        themeName: entry.theme.name,
        unitId: entry.unit.id,
        unitName: entry.unit.name,
        unitUrl: entry.unit.url,
        unitHours: entry.hours,
        weekInUnit: w + 1,
        unitSpanWeeks: spanWeeks,
        topicsThisWeek,
        topicEntriesThisWeek,
        allUnitTopics: topics
      });
    }
  });

  return perWeekAssignments;
}

let _cachedSchedule = null;

export function getMebWeeklyScheduleForSubjects(subjects = DERSLIG_5_SUBJECTS, weeklyHoursMap = MEB_5_WEEKLY_HOURS) {
  const calendarWeeks = buildMeb2026Calendar();
  const instructionalWeeks = calendarWeeks.filter((w) => !w.isBreak);
  const totalInstructionalWeeks = instructionalWeeks.length;

  const subjectSchedules = {};
  subjects.forEach((subj) => {
    subjectSchedules[subj.id] = allocateUnitsToWeeks(subj, totalInstructionalWeeks);
  });

  let instIndex = 0;
  const rows = calendarWeeks.map((calWeek) => {
    if (calWeek.isBreak) {
      return {
        ...calWeek,
        subjects: {}
      };
    }

    const subjMap = {};
    subjects.forEach((subj) => {
      subjMap[subj.id] = subjectSchedules[subj.id]?.[instIndex] || null;
    });
    instIndex += 1;

    return {
      ...calWeek,
      subjects: subjMap
    };
  });

  return {
    rows,
    totalInstructionalWeeks,
    totalCalendarWeeks: calendarWeeks.length,
    weeklyHoursTotal: Object.values(weeklyHoursMap || MEB_5_WEEKLY_HOURS).reduce((a, b) => a + b, 0)
  };
}

export function getMeb5WeeklySchedule() {
  if (_cachedSchedule) return _cachedSchedule;
  _cachedSchedule = getMebWeeklyScheduleForSubjects(DERSLIG_5_SUBJECTS, MEB_5_WEEKLY_HOURS);
  return _cachedSchedule;
}

export function findActiveMebWeek(rows = [], dateInput = new Date()) {
  if (!rows.length) return null;
  const todayYMD = toYMD(dateInput);

  if (todayYMD < rows[0].startYMD) {
    return rows.find((r) => !r.isBreak) || rows[0];
  }
  if (todayYMD > rows[rows.length - 1].endYMD) {
    return [...rows].reverse().find((r) => !r.isBreak) || rows[rows.length - 1];
  }

  const exact = rows.find((r) => todayYMD >= r.startYMD && todayYMD <= r.endYMD);
  if (exact) {
    // If on a break week, still surface it cleanly; caller can also jump to nearest instructional week
    return exact;
  }
  return rows.find((r) => !r.isBreak) || rows[0];
}

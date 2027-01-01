import { dayKeyFromYMD } from '../../../utils/dersligPoolHelpers';
import { normalizeWeeklyProgram } from '../../../utils/programHelpers';

export function coachLocalYMD(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Koç planındaki bir görevin ana sayfa planındaki tekrarını engellemek için
 * kalıcı referans anahtarı üretir.
 */
export function buildCoachTaskRefKey(item) {
  if (!item) return '';
  const track = String(item.track || 'roadmap');
  if (track === 'school') return `school:${item.topicKey || item.id || ''}`;
  if (track === 'questionBank') {
    return `questionBank:${item.bookId || ''}:${item.testId || item.id || ''}`;
  }
  if (track === 'reading') return `reading:${item.bookId || item.id || ''}`;
  return `roadmap:${item.topicKey || item.id || ''}`;
}

export function collectTransferredCoachRefKeys(weeklyProgram) {
  const keys = new Set();
  normalizeWeeklyProgram(weeklyProgram).forEach((dayRow) => {
    (dayRow.items || []).forEach((it) => {
      if (it?.coachRefKey) keys.add(String(it.coachRefKey));
    });
  });
  return keys;
}

export function isCoachTaskTransferred(weeklyProgram, refKey) {
  if (!refKey) return false;
  const base = normalizeWeeklyProgram(weeklyProgram);
  return base.some((dayRow) =>
    (dayRow.items || []).some((it) => it && String(it.coachRefKey || '') === String(refKey))
  );
}

function resolveSourceFields(item) {
  const track = String(item?.track || 'roadmap');
  const defaultKey =
    track === 'school' ? 'meb' : track === 'reading' ? 'student' : track === 'questionBank' ? 'book' : 'roadmap';
  const defaultLabel =
    track === 'school'
      ? 'MEB'
      : track === 'reading'
        ? 'Öğrenci ekledi'
        : track === 'questionBank'
          ? 'Atanan kitap'
          : 'Yol haritası';
  const defaultTone =
    track === 'school'
      ? 'sky'
      : track === 'reading'
        ? 'emerald'
        : track === 'questionBank'
          ? 'amber'
          : 'indigo';
  return {
    sourceKey: item?.sourceKey || defaultKey,
    sourceLabel: item?.sourceLabel || defaultLabel,
    sourceTone: item?.sourceTone || defaultTone
  };
}

/**
 * Koç plan satırını ana sayfadaki günlük planın (weeklyProgram) anlayacağı
 * görev nesnesine dönüştürür.
 */
export function buildCoachWeeklyTask(item, ymd) {
  const targetYMD = ymd || coachLocalYMD();
  const refKey = buildCoachTaskRefKey(item);
  const { sourceKey, sourceLabel, sourceTone } = resolveSourceFields(item);
  const track = String(item?.track || 'roadmap');
  const title = item?.title || item?.topicName || 'Görev';
  const subject =
    track === 'reading' ? 'Kitap Okuma' : item?.subject?.name || item?.subjectName || 'Genel';

  const base = {
    id: `coach_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    subject,
    topic: title,
    title,
    unit: item?.unitName || item?.bookTitle || '',
    taskType: 'konu',
    note: `Koç planından aktarıldı • Kaynak: ${sourceLabel}`,
    done: false,
    repeatType: 'none',
    isRecurring: false,
    singleDate: targetYMD,
    scheduledDate: targetYMD,
    date: targetYMD,
    targetDate: targetYMD,
    specificDate: targetYMD,
    createdYMD: targetYMD,
    coachTrack: track,
    coachRefKey: refKey,
    sourceKey,
    sourceLabel,
    sourceTone
  };

  if (track === 'questionBank') {
    return {
      ...base,
      taskType: 'kitap',
      isBookTask: true,
      bookId: item?.bookId || '',
      bookTitle: item?.bookTitle || '',
      testId: item?.testId || null,
      bookTestId: item?.testId || null,
      testName: item?.title || '',
      unit: item?.unitName || item?.bookTitle || '',
      unitTopic: item?.unitName || '',
      questionCount: Number(item?.questionCount) || 0,
      note: `${item?.bookTitle || 'Soru bankası'} • Kaynak: ${sourceLabel}`
    };
  }

  if (track === 'reading') {
    return {
      ...base,
      taskType: 'okuma',
      subject: 'Kitap Okuma',
      bookName: item?.title || '',
      bookTitle: item?.title || '',
      readingBookId: item?.bookId || null,
      pageCount: item?.totalPages ? `${item.currentPage || 0}/${item.totalPages}` : '',
      unit: '',
      topic: item?.title || 'Kitap Okuma',
      title: item?.title || 'Kitap Okuma',
      note: `Koç okuma planından aktarıldı • Kaynak: ${sourceLabel}`
    };
  }

  if (track === 'school') {
    return {
      ...base,
      unitTopic: item?.unitName || '',
      mebTopicKey: item?.topicKey || undefined,
      mebWeekNo: item?.weekNo || undefined
    };
  }

  return {
    ...base,
    unitTopic: item?.unitName || '',
    roadmapTopicKey: item?.topicKey || undefined,
    roadmapTopicName: item?.topicName || title
  };
}

/**
 * Görevi hedef günün (YYYY-MM-DD) haftalık plan kopyasına ekler.
 * Aynı görev daha önce aktarılmışsa tekrar eklemez.
 */
export function appendCoachTaskToWeeklyProgram({ weeklyProgram, item, ymd }) {
  const refKey = buildCoachTaskRefKey(item);
  const base = normalizeWeeklyProgram(weeklyProgram);

  if (refKey && isCoachTaskTransferred(base, refKey)) {
    return { updated: base, added: false, already: true, refKey };
  }

  const targetYMD = ymd || coachLocalYMD();
  const dayKey = dayKeyFromYMD(targetYMD);
  const task = buildCoachWeeklyTask(item, targetYMD);
  const updated = base.map((dayRow) =>
    dayRow.day === dayKey ? { ...dayRow, items: [...(dayRow.items || []), task] } : dayRow
  );
  return { updated, added: true, already: false, dayKey, ymd: targetYMD, task, refKey };
}

/**
 * Bir plan görünümündeki (günlük / haftalık / aylık) tüm gün ve görevleri düz listeye çevirir.
 */
export function collectScheduleTransferEntries(schedule) {
  if (!schedule) return [];
  const days =
    schedule.period === 'month'
      ? (schedule.weeks || []).flatMap((week) => week.days || [])
      : schedule.days || [];
  const entries = [];
  days.forEach((day) => {
    (day.items || []).forEach((item) => {
      if (!item) return;
      entries.push({ item, ymd: day.key || '' });
    });
  });
  return entries;
}

/**
 * Planda henüz karşılığı olmayan, toplu aktarılabilir görevleri döndürür.
 * Aynı görev birden fazla günde görünse bile (ör. günlük okuma) bir kez alınır.
 */
export function collectPendingScheduleEntries(schedule, transferredKeys) {
  const seen = new Set(transferredKeys || []);
  const pending = [];
  collectScheduleTransferEntries(schedule).forEach((entry) => {
    const refKey = buildCoachTaskRefKey(entry.item);
    if (!refKey || seen.has(refKey)) return;
    seen.add(refKey);
    pending.push({ ...entry, refKey });
  });
  return pending;
}

/**
 * Birden fazla görevi tek seferde hedef günlerine ekler.
 * Mevcut görevler korunur; aynı referanslı görevler yalnızca bir kez eklenir.
 */
export function appendCoachTasksToWeeklyProgram({ weeklyProgram, entries = [] }) {
  const base = normalizeWeeklyProgram(weeklyProgram);
  const seen = collectTransferredCoachRefKeys(base);
  const additionsByDay = new Map();
  let addedCount = 0;
  let skippedCount = 0;

  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    const item = entry?.item || entry;
    const ymd = entry?.ymd || entry?.day?.key || '';
    const refKey = buildCoachTaskRefKey(item);
    if (!refKey || seen.has(refKey)) {
      skippedCount += 1;
      return;
    }
    seen.add(refKey);
    const targetYMD = ymd || coachLocalYMD();
    const dayKey = dayKeyFromYMD(targetYMD);
    const task = buildCoachWeeklyTask(item, targetYMD);
    if (!additionsByDay.has(dayKey)) additionsByDay.set(dayKey, []);
    additionsByDay.get(dayKey).push(task);
    addedCount += 1;
  });

  if (addedCount === 0) {
    return { updated: base, addedCount: 0, skippedCount };
  }

  const updated = base.map((dayRow) => {
    const additions = additionsByDay.get(dayRow.day);
    return additions?.length
      ? { ...dayRow, items: [...(dayRow.items || []), ...additions] }
      : dayRow;
  });
  return { updated, addedCount, skippedCount };
}

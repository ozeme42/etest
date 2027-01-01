/**
 * Ana sayfadaki plan görevlerinin kaynağını belirler.
 * MEB, Derslig, özel/atanan kaynaklar ve öğrencinin kendi eklediği görevler
 * görev kartında küçük bir etiket olarak gösterilir.
 */
export function resolveTaskSource(item) {
  if (!item) return null;
  if (item.isDailyHabit || item.isRoutine || item.taskType === 'rutin') return null;

  if (item.sourceLabel) {
    return {
      label: String(item.sourceLabel),
      tone: item.sourceTone || 'indigo'
    };
  }

  const key = String(item.sourceKey || item.coachSourceKey || '');
  if (key === 'meb') return { label: 'MEB', tone: 'sky' };
  if (key === 'derslig') return { label: 'Derslig', tone: 'indigo' };
  if (key === 'student') return { label: 'Öğrenci ekledi', tone: 'violet' };
  if (key === 'custom') return { label: 'Özel', tone: 'violet' };
  if (key === 'book') return { label: 'Atanan kitap', tone: 'amber' };

  if (item.source === 'meb-curriculum' || item.mebTopicKey || item.mebWeekNo) {
    return { label: 'MEB', tone: 'sky' };
  }

  if (item.isAutoHomework && item.isRoadmapTask) {
    return { label: 'Yol haritası', tone: 'indigo' };
  }

  if (item.stepPlanId) {
    return { label: 'Konu planı', tone: 'violet' };
  }

  if (item.studySourceType || item.studySourceTitle) {
    const type = String(item.studySourceType || '').toLocaleLowerCase('tr');
    if (type === 'derslig') return { label: 'Derslig', tone: 'indigo' };
    const title = String(item.studySourceTitle || item.studySourceType || '').trim();
    return { label: title || 'Özel kaynak', tone: 'amber' };
  }

  if (item.taskType === 'kitap' || item.isBookTask) {
    return { label: 'Atanan kitap', tone: 'amber' };
  }

  if (item.isWeeklyProgItem) {
    return { label: 'Öğrenci ekledi', tone: 'violet' };
  }

  return null;
}

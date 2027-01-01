export const COACH_TRACK_META = {
  school: {
    key: 'school',
    label: 'Okul Konuları',
    shortLabel: 'Okul',
    emoji: '🏫',
    tone: 'sky'
  },
  roadmap: {
    key: 'roadmap',
    label: 'Yol Haritası',
    shortLabel: 'Yol haritası',
    emoji: '🗺️',
    tone: 'indigo'
  },
  questionBank: {
    key: 'questionBank',
    label: 'Soru Bankası',
    shortLabel: 'Soru bankası',
    emoji: '📚',
    tone: 'amber'
  },
  reading: {
    key: 'reading',
    label: 'Okuma Kitapları',
    shortLabel: 'Okuma',
    emoji: '📖',
    tone: 'emerald'
  }
};

const SUBJECT_EMOJI = {
  turkce: '📘',
  matematik: '📐',
  fen: '🧪',
  sosyal: '🌍',
  ingilizce: '💬',
  din: '🕌'
};

export function getSubjectEmoji(subjectName = '') {
  const n = String(subjectName || '').toLocaleLowerCase('tr');
  if (n.includes('türk')) return SUBJECT_EMOJI.turkce;
  if (n.includes('matematik')) return SUBJECT_EMOJI.matematik;
  if (n.includes('fen')) return SUBJECT_EMOJI.fen;
  if (n.includes('sosyal')) return SUBJECT_EMOJI.sosyal;
  if (n.includes('ingilizce')) return SUBJECT_EMOJI.ingilizce;
  if (n.includes('din')) return SUBJECT_EMOJI.din;
  return '📚';
}

function localYMD(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isMebTopicStudied(mebStudiedMap, key) {
  if (!key || !mebStudiedMap) return false;
  const val = mebStudiedMap[key];
  return val === true || val === 'studied';
}

/**
 * Yol haritasının kaynağını belirler: atanan Derslig şablonu, özel/öğretmen
 * haritası veya kurum müfredatı. Plan satırlarında "Kaynak" etiketi olarak gösterilir.
 */
export function resolveRoadmapSource(roadmap) {
  if (!roadmap) {
    return { key: 'roadmap', label: 'Yol haritası', tone: 'indigo' };
  }
  const preset = String(roadmap.sourcePreset || '');
  const publisher = String(roadmap.publisher || '').trim();
  if (preset === 'derslig5' || preset === 'derslig6') {
    return { key: 'derslig', label: 'Derslig', tone: 'indigo' };
  }
  if (preset === 'curriculum_db') {
    return { key: 'meb', label: publisher || 'MEB Müfredatı', tone: 'sky' };
  }
  if (/(kişisel|öğrenci)/i.test(`${roadmap.title || ''} ${publisher}`)) {
    return { key: 'student', label: 'Öğrenci ekledi', tone: 'violet' };
  }
  const customLabel = publisher && !/özel yol haritası/i.test(publisher) ? publisher : 'Özel';
  return { key: 'custom', label: customLabel, tone: 'violet' };
}

/**
 * MEB haftalık okul planındaki konuları sırayla çıkarır.
 * Sıra: bu haftanın konuları → geride kalan haftalar → gelecek haftalar.
 */
export function buildSchoolTrack({
  schedule,
  subjects = [],
  mebStudiedMap = {},
  activeWeekId = null,
  now = new Date()
} = {}) {
  const rows = Array.isArray(schedule?.rows) ? schedule.rows : [];
  const subjectMap = new Map();
  (subjects || []).forEach((s) => {
    if (s?.id != null) subjectMap.set(String(s.id), s);
  });
  const todayYMD = localYMD(now);
  const seenKeys = new Set();
  const tasks = [];
  let totalCount = 0;
  let studiedCount = 0;
  let currentWeekCount = 0;
  let overdueCount = 0;
  let upcomingCount = 0;

  let orderCounter = 0;
  rows.forEach((row) => {
    if (!row || row.isBreak) return;
    Object.entries(row.subjects || {}).forEach(([subjId, assign]) => {
      if (!assign) return;
      const entries =
        Array.isArray(assign.topicEntriesThisWeek) && assign.topicEntriesThisWeek.length > 0
          ? assign.topicEntriesThisWeek
          : (assign.topicsThisWeek || []).map((name, idx) => ({
              name,
              key: `${assign.unitId || subjId}__${idx}`
            }));
      const subj = subjectMap.get(String(subjId));
      entries.forEach((entry, idx) => {
        const key = String(entry?.key || `${assign.unitId || subjId}__${entry?.index ?? idx}`);
        if (!key || seenKeys.has(key)) return;
        seenKeys.add(key);
        totalCount += 1;
        if (isMebTopicStudied(mebStudiedMap, key)) {
          studiedCount += 1;
          return;
        }
        const isCurrentWeek = Boolean(activeWeekId && row.id === activeWeekId);
        const isOverdue = Boolean(row.endYMD && todayYMD && row.endYMD < todayYMD);
        if (isCurrentWeek) currentWeekCount += 1;
        else if (isOverdue) overdueCount += 1;
        else upcomingCount += 1;

        const weekLabel = row.weekNo ? `${row.weekNo}. hafta` : row.dateRangeLabel || '';
        const subjectName = subj?.name || 'Ders';
        const subjectEmoji = subj?.emoji || getSubjectEmoji(subjectName);
        const title = entry?.name || 'Okul konusu';
        orderCounter += 1;
        const group = isCurrentWeek ? 0 : isOverdue ? 1 : 2;
        tasks.push({
          id: `school_${key}`,
          track: 'school',
          topicKey: key,
          title,
          topicName: title,
          subjectId: String(subjId),
          subjectName,
          subjectEmoji,
          subject: { id: String(subjId), name: subjectName, emoji: subjectEmoji },
          unitName: assign.unitName || '',
          themeName: assign.themeName || '',
          weekNo: row.weekNo || null,
          weekLabel,
          dateRangeLabel: row.dateRangeLabel || '',
          sourceKey: 'meb',
          sourceLabel: 'MEB',
          sourceTone: 'sky',
          isCurrentWeek,
          isOverdue,
          stage: 'study',
          stageBadge: isCurrentWeek ? 'Bu hafta' : isOverdue ? 'Geride' : 'Okul planı',
          stageTone: isCurrentWeek ? 'sky' : isOverdue ? 'rose' : 'indigo',
          _group: group,
          _order: orderCounter
        });
      });
    });
  });

  tasks.sort((a, b) => {
    if (a._group !== b._group) return a._group - b._group;
    const wa = a.weekNo ?? 999;
    const wb = b.weekNo ?? 999;
    if (wa !== wb) return wa - wb;
    return a._order - b._order;
  });
  tasks.forEach((task) => {
    delete task._group;
    delete task._order;
  });

  return {
    tasks,
    totalCount,
    studiedCount,
    remainingCount: tasks.length,
    currentWeekCount,
    overdueCount,
    upcomingCount,
    progressPct: totalCount > 0 ? Math.round((studiedCount / totalCount) * 100) : 0
  };
}

/**
 * Atanan soru bankalarındaki çözülmemiş testleri kitap ve test sırasına göre dizer.
 * Önce teslim tarihi yaklaşan kitaplar gelir.
 */
export function buildBookTrack({ assignedBooks = [], studentId = '' } = {}) {
  const books = Array.isArray(assignedBooks) ? assignedBooks.filter(Boolean) : [];
  const incompleteBooks = books
    .filter((b) => (Number(b.progressPct) || 0) < 100)
    .sort((a, b) => {
      const da = Number.isFinite(a.remainingDays) ? a.remainingDays : 9999;
      const db = Number.isFinite(b.remainingDays) ? b.remainingDays : 9999;
      if (da !== db) return da - db;
      return String(a.title || '').localeCompare(String(b.title || ''), 'tr');
    });

  const tasks = [];
  incompleteBooks.forEach((book) => {
    const testList = Array.isArray(book.testList) ? book.testList : [];
    const unsolved = testList.filter((t) => !t.solved);
    const fallback = unsolved.length === 0 && book.nextIncompleteTest ? [book.nextIncompleteTest] : [];

    const publisher = String(book.publisher || '').trim();
    const ownerIds = [book.createdBy, book.studentId, book.userId]
      .filter(Boolean)
      .map((v) => String(v));
    const isOwnBook =
      (studentId && ownerIds.includes(String(studentId))) ||
      /kendi ekledi/i.test(String(book.title || ''));
    const sourceLabel = isOwnBook ? 'Öğrenci ekledi' : publisher || 'Atanan kitap';
    const sourceKey = isOwnBook ? 'student' : 'book';
    const sourceTone = isOwnBook ? 'violet' : 'amber';

    [...unsolved, ...fallback].forEach((test) => {
      const subjectName = test.subject || test.subjectName || book.primarySubject || 'Soru bankası';
      tasks.push({
        id: `qb_${book.id}_${test.id}`,
        track: 'questionBank',
        testId: test.id,
        bookId: book.id,
        bookTitle: book.title || 'Soru bankası',
        title: test.name || test.title || 'Test',
        subjectName,
        subjectEmoji: getSubjectEmoji(subjectName),
        subject: { id: subjectName, name: subjectName, emoji: getSubjectEmoji(subjectName) },
        unitName: test.unit || test.unitName || '',
        questionCount: Number(test.questionCount) || 0,
        sourceKey,
        sourceLabel,
        sourceTone,
        route: `/book-quiz/${test.id}?studentId=${encodeURIComponent(studentId || '')}`,
        stage: 'practice',
        stageBadge: 'Soru bankası',
        stageTone: 'amber'
      });
    });
  });

  const totalTests = books.reduce((sum, b) => sum + (Number(b.totalAssignedTests) || 0), 0);
  const solvedTests = books.reduce((sum, b) => sum + (Number(b.totalSolvedTests) || 0), 0);
  const completedBooks = books.filter((b) => (Number(b.progressPct) || 0) >= 100).length;

  return {
    tasks,
    books,
    bookCount: books.length,
    completedBooks,
    totalTests,
    solvedTests,
    remainingTests: tasks.length,
    progressPct: totalTests > 0 ? Math.round((solvedTests / totalTests) * 100) : 0
  };
}

/**
 * Okuyacağı kitaplar: aktif okunan kitap önde, ardından okunacaklar sırası.
 */
export function buildReadingTrack(readingBooks = []) {
  const list = Array.isArray(readingBooks) ? readingBooks.filter(Boolean) : [];
  const activeBooks = list
    .filter((b) => b.status === 'reading')
    .sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
  const toReadBooks = list
    .filter((b) => b.status === 'to_read')
    .sort((a, b) => {
      const oa = a.order !== undefined && a.order !== null ? a.order : 999999;
      const ob = b.order !== undefined && b.order !== null ? b.order : 999999;
      if (oa !== ob) return oa - ob;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
  const completedBooks = list.filter((b) => b.status === 'completed');

  const current = activeBooks[0] || toReadBooks[0] || null;
  const isStarted = activeBooks.length > 0;
  const queued = isStarted ? toReadBooks : toReadBooks.slice(1);

  return {
    current,
    isStarted,
    activeBooks,
    toReadBooks,
    queued,
    completedCount: completedBooks.length,
    totalBooks: list.length,
    remainingCount: activeBooks.length + toReadBooks.length,
    progressPct: list.length > 0 ? Math.round((completedBooks.length / list.length) * 100) : 0
  };
}

/**
 * Okuma takibindeki sıradaki kitabı günlük okuma görevine dönüştürür.
 */
export function buildReadingTask(readingTrack) {
  const book = readingTrack?.current;
  if (!book) return null;
  const totalPages = Math.max(1, Number(book.totalPages) || 1);
  const currentPage = Math.min(totalPages, Math.max(0, Number(book.currentPage) || 0));
  const progressPct = Math.round((currentPage / totalPages) * 100);
  return {
    id: `reading_${book.id}`,
    track: 'reading',
    bookId: book.id,
    title: book.title || 'Kitap',
    author: book.author && book.author !== 'Bilinmiyor' ? book.author : '',
    currentPage,
    totalPages,
    progressPct,
    isStarted: book.status === 'reading',
    subject: { id: 'reading', name: 'Okuma', emoji: '📖' },
    sourceKey: 'student',
    sourceLabel: 'Öğrenci ekledi',
    sourceTone: 'emerald',
    stage: 'reading',
    stageBadge: 'Okuma',
    stageTone: 'emerald'
  };
}

function diversifyItemsBySubject(items = []) {
  const bySubject = new Map();
  items.forEach((it) => {
    const key = String(it.subject?.name || it.subject?.id || 'subject');
    if (!bySubject.has(key)) bySubject.set(key, []);
    bySubject.get(key).push(it);
  });
  return roundRobinLists(Array.from(bySubject.values()));
}

function roundRobinLists(lists = []) {
  const active = lists.filter((l) => l.length > 0);
  const longest = active.reduce((max, l) => Math.max(max, l.length), 0);
  const out = [];
  for (let cursor = 0; cursor < longest; cursor += 1) {
    active.forEach((list) => {
      if (list[cursor]) out.push(list[cursor]);
    });
  }
  return out;
}

function orderRoadmapQueue(items = []) {
  const bands = [
    items.filter((it) => (Number(it.priority) || 50) <= 15),
    items.filter((it) => {
      const p = Number(it.priority) || 50;
      return p > 15 && p <= 20;
    }),
    items.filter((it) => (Number(it.priority) || 50) > 20)
  ];
  return bands.flatMap((band) => diversifyItemsBySubject(band));
}

/**
 * Üç görev kaynağını (yol haritası, okul, soru bankası) dönüşümlü tek kuyruğa alır.
 * Her kaynağın kendi iç sırası korunur; böylece plan dengeli ilerler.
 */
export function buildCoachQueue({ roadmap = [], school = [], questionBank = [] } = {}) {
  const lists = [
    orderRoadmapQueue(Array.isArray(roadmap) ? roadmap.filter(Boolean) : []),
    Array.isArray(school) ? school.filter(Boolean) : [],
    Array.isArray(questionBank) ? questionBank.filter(Boolean) : []
  ].filter((list) => list.length > 0);
  return roundRobinLists(lists);
}

import React, { useMemo, useState, useEffect } from 'react';
import {
  BookOpen,
  Check,
  Search,
  Calendar,
  Pin,
  ListChecks,
  CalendarRange,
  Sparkles
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { DAYS } from '../../../utils/programHelpers';
import { getTurkeyToday } from '../../../utils/dateHelpers';

const JS_DAY_TO_KEY = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(ymd, days) {
  const dt = parseYMD(ymd) || new Date();
  dt.setDate(dt.getDate() + days);
  return formatYMD(dt);
}

function getDayKeyFromYMD(ymd) {
  const dt = parseYMD(ymd);
  return dt ? JS_DAY_TO_KEY[dt.getDay()] : 'Pzt';
}

function formatShortTrDate(ymd) {
  const dt = parseYMD(ymd);
  if (!dt) return ymd || '';
  const dayLabel = dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const wd = JS_DAY_TO_KEY[dt.getDay()];
  return `${dayLabel} ${wd}`;
}

function buildValidDatesInRange(startYMD, endYMD, allowedDayKeys) {
  const start = parseYMD(startYMD);
  const end = parseYMD(endYMD);
  if (!start || !end || end < start) return [];
  const allowed = new Set(allowedDayKeys.length > 0 ? allowedDayKeys : DAYS.map((d) => d.key));
  const dates = [];
  const cursor = new Date(start.getTime());
  let guard = 0;
  while (cursor <= end && guard < 366) {
    const dk = JS_DAY_TO_KEY[cursor.getDay()];
    if (allowed.has(dk)) dates.push(formatYMD(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return dates;
}

export default function AssignSourceModal({
  isOpen,
  onClose,
  theme = null,
  availableBooks = [],
  todayKey = 'Pzt',
  onAssignTests
}) {
  const todayYMD = useMemo(() => getTurkeyToday(), []);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [alsoPinToTheme, setAlsoPinToTheme] = useState(false);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Scheduling mode: 'single' | 'per_test' | 'distribute'
  const [scheduleMode, setScheduleMode] = useState('distribute');
  const [singleDate, setSingleDate] = useState(todayYMD);
  const [startDate, setStartDate] = useState(todayYMD);
  const [endDate, setEndDate] = useState(() => addDaysYMD(todayYMD, 6));
  const [activeWeekdays, setActiveWeekdays] = useState(() => DAYS.map((d) => d.key));
  const [perTestDates, setPerTestDates] = useState({});

  const visibleBooks = useMemo(() => {
    if (!theme || showAllSubjects) return availableBooks;
    const matched = availableBooks.filter((b) =>
      (b.subjectCanons || []).includes(theme.subjectCanon)
    );
    return matched.length > 0 ? matched : availableBooks;
  }, [availableBooks, theme, showAllSubjects]);

  useEffect(() => {
    if (!isOpen) return;
    const freshToday = getTurkeyToday();
    setSearchText('');
    setSelectedTestIds([]);
    setPerTestDates({});
    setSingleDate(freshToday);
    setStartDate(freshToday);
    setEndDate(addDaysYMD(freshToday, 6));
    setActiveWeekdays(DAYS.map((d) => d.key));
    setScheduleMode('single');
    setAlsoPinToTheme(false);
    setShowAllSubjects(false);
    const first = visibleBooks[0] || availableBooks[0];
    setSelectedBookId(first ? first.id : '');
    setSelectedTopicId('all');
  }, [isOpen, todayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeBook = useMemo(
    () => availableBooks.find((b) => b.id === selectedBookId) || null,
    [availableBooks, selectedBookId]
  );

  useEffect(() => {
    if (!activeBook) {
      setSelectedTopicId('all');
      return;
    }
    if (theme && activeBook.hasTopics) {
      const matchedTopic = activeBook.topics.find((t) => t.targetThemeId === theme.id);
      setSelectedTopicId(matchedTopic ? matchedTopic.id : 'all');
    } else {
      setSelectedTopicId('all');
    }
    setSelectedTestIds([]);
    setPerTestDates({});
  }, [activeBook?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidateTests = useMemo(() => {
    if (!activeBook) return [];
    let list = [];
    if (activeBook.hasTopics && selectedTopicId !== 'all') {
      const tp = activeBook.topics.find((t) => t.id === selectedTopicId);
      list = tp ? tp.tests : [];
    } else {
      list = activeBook.allTests || [];
    }
    const q = searchText.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.topicName || '').toLowerCase().includes(q)
    );
  }, [activeBook, selectedTopicId, searchText]);

  const orderedSelectedTests = useMemo(() => {
    if (!activeBook || selectedTestIds.length === 0) return [];
    const selSet = new Set(selectedTestIds);
    return (activeBook.allTests || []).filter((t) => selSet.has(t.id));
  }, [activeBook, selectedTestIds]);

  const toggleTest = (id) => {
    setSelectedTestIds((prev) => {
      const exists = prev.includes(id);
      if (exists) return prev.filter((x) => x !== id);
      const next = [...prev, id];
      if (!perTestDates[id]) {
        const offset = Math.max(0, next.length - 1);
        setPerTestDates((dPrev) => ({
          ...dPrev,
          [id]: scheduleMode === 'per_test' ? addDaysYMD(startDate || todayYMD, offset) : singleDate
        }));
      }
      return next;
    });
  };

  const selectAllUnsolved = () => {
    const unsolved = candidateTests.filter((t) => !t.isCompleted).map((t) => t.id);
    setSelectedTestIds(unsolved);
    if (unsolved.length > 1 && scheduleMode === 'single') {
      setScheduleMode('distribute');
    }
  };

  const toggleWeekday = (dk) => {
    setActiveWeekdays((prev) => {
      if (prev.includes(dk)) {
        if (prev.length === 1) return prev; // Keep at least 1 day active
        return prev.filter((x) => x !== dk);
      }
      return [...prev, dk];
    });
  };

  const handleAutoSpreadPerTest = () => {
    const next = {};
    const valid = buildValidDatesInRange(startDate, addDaysYMD(startDate, Math.max(orderedSelectedTests.length * 2, 14)), activeWeekdays);
    orderedSelectedTests.forEach((t, idx) => {
      next[t.id] = valid[idx] || addDaysYMD(startDate, idx);
    });
    setPerTestDates(next);
  };

  const handleSetAllPerTestToSingle = () => {
    const next = {};
    orderedSelectedTests.forEach((t) => {
      next[t.id] = singleDate || todayYMD;
    });
    setPerTestDates(next);
  };

  // Compute live schedule mapping for EVERY selected test
  const computedAssignments = useMemo(() => {
    if (orderedSelectedTests.length === 0) return [];

    if (scheduleMode === 'single') {
      const target = singleDate || todayYMD;
      return orderedSelectedTests.map((t) => ({
        test: t,
        scheduledDate: target,
        dayKey: getDayKeyFromYMD(target),
        dueDate: target
      }));
    }

    if (scheduleMode === 'per_test') {
      return orderedSelectedTests.map((t, idx) => {
        const dt = perTestDates[t.id] || addDaysYMD(todayYMD, idx);
        return {
          test: t,
          scheduledDate: dt,
          dayKey: getDayKeyFromYMD(dt),
          dueDate: dt
        };
      });
    }

    // distribute mode: spread evenly across valid days between startDate and endDate
    const validDates = buildValidDatesInRange(startDate, endDate, activeWeekdays);
    if (validDates.length === 0) {
      return orderedSelectedTests.map((t) => ({
        test: t,
        scheduledDate: startDate || todayYMD,
        dayKey: getDayKeyFromYMD(startDate || todayYMD),
        dueDate: endDate || startDate || todayYMD
      }));
    }
    const n = orderedSelectedTests.length;
    const m = validDates.length;
    return orderedSelectedTests.map((t, idx) => {
      const slot = n <= m ? Math.floor((idx * m) / n) : Math.floor((idx * m) / n);
      const dt = validDates[Math.min(m - 1, slot)];
      return {
        test: t,
        scheduledDate: dt,
        dayKey: getDayKeyFromYMD(dt),
        dueDate: endDate
      };
    });
  }, [orderedSelectedTests, scheduleMode, singleDate, perTestDates, startDate, endDate, activeWeekdays, todayYMD]);

  const assignmentPreviewById = useMemo(() => {
    const map = new Map();
    computedAssignments.forEach((a) => map.set(a.test.id, a));
    return map;
  }, [computedAssignments]);

  const isRangeInvalid =
    scheduleMode === 'distribute' &&
    (!startDate || !endDate || parseYMD(endDate) < parseYMD(startDate));

  const validDaysCount = useMemo(
    () => (scheduleMode === 'distribute' ? buildValidDatesInRange(startDate, endDate, activeWeekdays).length : 0),
    [scheduleMode, startDate, endDate, activeWeekdays]
  );

  const handleConfirm = async () => {
    if (!activeBook || computedAssignments.length === 0 || isRangeInvalid) return;
    setSubmitting(true);
    try {
      await onAssignTests({
        book: activeBook,
        tests: orderedSelectedTests,
        assignments: computedAssignments,
        targetDayKey: computedAssignments[0]?.dayKey || todayKey,
        theme,
        alsoPinToTheme: Boolean(theme && alsoPinToTheme)
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={theme ? `Kaynak Seç & Ata — ${theme.name}` : 'Kitap & Test Seçerek Ata'}
      subtitle="İstediğin kitap ve testleri seç; tek güne, her teste ayrı tarihe veya bitiş tarihine kadar otomatik dağıt."
      size="lg"
    >
      <div className="flex flex-col gap-3.5 text-xs">
        {/* Kitap ve Bölüm seçimi */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                1. Kitap Seç
              </label>
              {theme && (
                <button
                  type="button"
                  onClick={() => setShowAllSubjects((v) => !v)}
                  className="text-[10px] font-bold text-indigo-600 hover:underline dark:text-indigo-300"
                >
                  {showAllSubjects ? 'Sadece bu ders' : 'Tüm kitaplar'}
                </button>
              )}
            </div>
            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
            >
              {visibleBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.totalTests} test){b.isExcluded ? ' [Hariç]' : ''}
                </option>
              ))}
            </select>
          </div>

          {activeBook?.hasTopics ? (
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-secondary)]">
                2. Konu / Bölüm / Fasikül
              </label>
              <select
                value={selectedTopicId}
                onChange={(e) => {
                  setSelectedTopicId(e.target.value);
                  setSelectedTestIds([]);
                  setPerTestDates({});
                }}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
              >
                <option value="all">Tüm Bölümler ({activeBook.totalTests} test)</option>
                {activeBook.topics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.name} ({tp.tests.length} test)
                    {theme && tp.targetThemeId === theme.id ? ' ★ Bu Tema' : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              <div className="w-full rounded-xl border border-dashed border-[var(--color-border)] px-3 py-2 text-[11px] text-[var(--color-text-secondary)]">
                Bu kitapta bölüm kırılımı yok — tüm {activeBook?.totalTests || 0} test listeleniyor.
              </div>
            </div>
          )}
        </div>

        {/* Arama ve hızlı seçim */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Test adı ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={selectAllUnsolved}
              className="rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-secondary)] hover:border-indigo-400 hover:text-indigo-600"
            >
              Çözülmeyenleri Seç
            </button>
            {selectedTestIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTestIds([]);
                  setPerTestDates({});
                }}
                className="rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-secondary)] hover:text-rose-500"
              >
                Temizle
              </button>
            )}
          </div>
        </div>

        {/* Test listesi (per_test modunda her seçili testte tarih seçici gösterilir) */}
        <div className="max-h-56 divide-y divide-[var(--color-border)]/60 overflow-y-auto rounded-xl border border-[var(--color-border)]">
          {candidateTests.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-7 text-[var(--color-text-secondary)]">
              <BookOpen size={20} className="opacity-50" />
              <span>Bu seçimde test bulunamadı.</span>
            </div>
          ) : (
            candidateTests.map((t) => {
              const checked = selectedTestIds.includes(t.id);
              const preview = assignmentPreviewById.get(t.id);
              return (
                <div
                  key={t.id}
                  className={`flex flex-wrap items-center gap-2.5 px-3 py-2 transition ${
                    checked ? 'bg-indigo-500/[0.08]' : 'hover:bg-slate-500/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTest(t.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check size={11} strokeWidth={3} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold text-[var(--color-text-primary)]">
                        {t.isCompleted ? '✓ ' : ''}
                        {t.name}
                      </div>
                      <div className="truncate text-[10px] text-[var(--color-text-secondary)]">
                        {t.topicName ? `${t.topicName} · ` : ''}
                        {t.isCompleted
                          ? `${t.correct}D ${t.wrong}Y ${t.blank}B${t.accuracyPct !== null ? ` · %${t.accuracyPct}` : ''}`
                          : `${t.questionCount} soru${t.isOpenEnded ? ' · Açık uçlu' : ''}`}
                      </div>
                    </div>
                  </button>

                  {checked && scheduleMode === 'per_test' && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="date"
                        value={perTestDates[t.id] || preview?.scheduledDate || todayYMD}
                        onChange={(e) =>
                          setPerTestDates((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        className="rounded-lg border border-indigo-500/35 bg-[var(--color-surface)] px-2 py-1 text-[11px] font-bold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
                        aria-label={`${t.name} tarihi`}
                      />
                      <span className="w-7 text-center text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300">
                        {getDayKeyFromYMD(perTestDates[t.id] || preview?.scheduledDate || todayYMD)}
                      </span>
                    </div>
                  )}

                  {checked && scheduleMode !== 'per_test' && preview && (
                    <span className="shrink-0 rounded-md bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                      {formatShortTrDate(preview.scheduledDate)}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Gelişmiş Tarih / Planlama Paneli */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2,rgba(148,163,184,0.06))] p-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {[
              { id: 'single', label: 'Tek Gün', icon: Calendar },
              { id: 'per_test', label: 'Her Teste Ayrı Tarih', icon: ListChecks },
              { id: 'distribute', label: 'Bitiş Tarihine Göre Dağıt', icon: CalendarRange }
            ].map((m) => {
              const Icon = m.icon;
              const active = scheduleMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setScheduleMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-indigo-400'
                  }`}
                >
                  <Icon size={12} /> {m.label}
                </button>
              );
            })}
          </div>

          {scheduleMode === 'single' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                Tarih:
              </label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
              />
              <span className="rounded-md bg-indigo-500/12 px-2 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                {formatShortTrDate(singleDate)}
              </span>
              <div className="flex items-center gap-1">
                {[
                  { label: 'Bugün', offset: 0 },
                  { label: 'Yarın', offset: 1 },
                  { label: '+3 Gün', offset: 3 }
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setSingleDate(addDaysYMD(todayYMD, q.offset))}
                    className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[10px] font-bold text-[var(--color-text-secondary)] hover:border-indigo-400"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {scheduleMode === 'per_test' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                Yukarıdaki listeden seçtiğin her testin sağındaki tarih kutusunu tek tek ayarlayabilirsin.
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={orderedSelectedTests.length === 0}
                  onClick={handleAutoSpreadPerTest}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-500/20 disabled:opacity-40 dark:text-indigo-200"
                >
                  <Sparkles size={11} /> Ardışık Günlere Diz
                </button>
                <button
                  type="button"
                  disabled={orderedSelectedTests.length === 0}
                  onClick={handleSetAllPerTestToSingle}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[10px] font-bold text-[var(--color-text-secondary)] hover:border-indigo-400 disabled:opacity-40"
                >
                  Hepsini Bugüne Yap
                </button>
              </div>
            </div>
          )}

          {scheduleMode === 'distribute' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Başlangıç Tarihi
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Bitiş Tarihi (Son Gün)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[10px] font-bold text-[var(--color-text-secondary)]">
                    Günler:
                  </span>
                  {DAYS.map((d) => {
                    const active = activeWeekdays.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleWeekday(d.key)}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {d.key}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1">
                  {[
                    { label: '+1 Hafta', days: 6 },
                    { label: '+2 Hafta', days: 13 },
                    { label: '+1 Ay', days: 29 }
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setEndDate(addDaysYMD(startDate || todayYMD, q.days))}
                      className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-secondary)] hover:border-indigo-400"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {isRangeInvalid ? (
                <p className="text-[11px] font-bold text-rose-500">
                  Bitiş tarihi başlangıç tarihinden önce olamaz.
                </p>
              ) : (
                <p className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  Seçili aralıkta <strong className="text-[var(--color-text-primary)]">{validDaysCount} uygun gün</strong> var.
                  {orderedSelectedTests.length > 0 && validDaysCount > 0 && (
                    <>
                      {' '}
                      {orderedSelectedTests.length} test bu günlere dengeli dağıtılacak
                      (günde ortalama ~{Math.max(1, Math.ceil(orderedSelectedTests.length / validDaysCount))} test).
                    </>
                  )}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Kalıcı bağlama seçeneği */}
        {theme && (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
            <input
              type="checkbox"
              checked={alsoPinToTheme}
              onChange={(e) => setAlsoPinToTheme(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-amber-600"
            />
            <Pin size={12} className="shrink-0" />
            <span>
              Seçtiğim testleri <strong>{theme.name}</strong> temasına kalıcı olarak bağla
            </span>
          </label>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
            {computedAssignments.length} test seçildi
            {computedAssignments.length > 0 && scheduleMode !== 'single' && !isRangeInvalid && (
              <>
                {' '}· {formatShortTrDate(computedAssignments[0].scheduledDate)}
                {' → '}
                {formatShortTrDate(computedAssignments[computedAssignments.length - 1].scheduledDate)}
              </>
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--color-border)] px-3.5 py-2 text-xs font-bold text-[var(--color-text-secondary)] hover:bg-slate-500/10"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={computedAssignments.length === 0 || isRangeInvalid || submitting}
              onClick={handleConfirm}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Ekleniyor...' : `${computedAssignments.length} Testi Planla`}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

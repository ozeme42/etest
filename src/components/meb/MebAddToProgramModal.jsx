import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarPlus, CalendarRange, Check, ListChecks } from 'lucide-react';
import Modal from '../ui/Modal';
import { DAYS } from '../../utils/programHelpers';
import { getTurkeyToday } from '../../utils/dateHelpers';

const JS_DAY_TO_KEY = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatYMD(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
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

function formatShortTr(ymd) {
  const dt = parseYMD(ymd);
  if (!dt) return ymd || '';
  return `${dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${JS_DAY_TO_KEY[dt.getDay()]}`;
}

function buildValidDatesInRange(startYMD, endYMD, allowedDayKeys) {
  const start = parseYMD(startYMD);
  const end = parseYMD(endYMD);
  if (!start || !end || end < start) return [];
  const allowed = new Set(allowedDayKeys.length > 0 ? allowedDayKeys : DAYS.map((d) => d.key));
  const out = [];
  const cur = new Date(start.getTime());
  let guard = 0;
  while (cur <= end && guard < 120) {
    if (allowed.has(JS_DAY_TO_KEY[cur.getDay()])) out.push(formatYMD(cur));
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return out;
}

export default function MebAddToProgramModal({
  isOpen,
  onClose,
  weekRow = null,
  subjects = [],
  initialSubjectId = null,
  isTopicStudied,
  onConfirmAdd
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [mode, setMode] = useState('distribute'); // 'distribute' | 'single' | 'per_item'
  const [singleDate, setSingleDate] = useState(() => getTurkeyToday());
  const [startDate, setStartDate] = useState(() => getTurkeyToday());
  const [endDate, setEndDate] = useState(() => addDaysYMD(getTurkeyToday(), 4));
  const [activeWeekdays, setActiveWeekdays] = useState(['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum']);
  const [perItemDates, setPerItemDates] = useState({});
  const [duration, setDuration] = useState(25);
  const [saving, setSaving] = useState(false);

  const allItems = useMemo(() => {
    if (!weekRow || weekRow.isBreak) return [];
    const list = [];
    (subjects || []).forEach((subj) => {
      const assign = weekRow.subjects?.[subj.id];
      if (!assign) return;
      const entries =
        assign.topicEntriesThisWeek ||
        (assign.topicsThisWeek || []).map((name, idx) => ({ name, key: `${subj.id}_${weekRow.weekNo}_${idx}` }));
      entries.forEach((entry, idx) => {
        const id = entry.key || `${subj.id}_${weekRow.weekNo}_${idx}`;
        list.push({
          id,
          topicKey: entry.key || null,
          subjectId: subj.id,
          subjectName: subj.name,
          subjectEmoji: subj.emoji || '📘',
          unitName: assign.unitName || '',
          themeName: assign.themeName || '',
          title: entry.name || assign.unitName || 'Konu',
          studied: Boolean(isTopicStudied?.(entry.key)),
          weekNo: weekRow.weekNo
        });
      });
    });
    return list;
  }, [weekRow, subjects, isTopicStudied]);

  useEffect(() => {
    if (!isOpen || !weekRow) return;
    const today = getTurkeyToday();
    const wkStart = weekRow.startYMD && weekRow.startYMD >= today ? weekRow.startYMD : today;
    const wkEnd = weekRow.endYMD && weekRow.endYMD >= wkStart ? weekRow.endYMD : addDaysYMD(wkStart, 4);
    setStartDate(wkStart);
    setEndDate(wkEnd);
    setSingleDate(today);
    setActiveWeekdays(['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum']);
    setDuration(25);
    setPerItemDates({});

    if (initialSubjectId) {
      const subjItems = allItems.filter((it) => it.subjectId === initialSubjectId);
      const pending = subjItems.filter((it) => !it.studied);
      setSelectedIds((pending.length > 0 ? pending : subjItems).map((it) => it.id));
      setMode(subjItems.length <= 1 ? 'single' : 'distribute');
    } else {
      const pending = allItems.filter((it) => !it.studied);
      setSelectedIds((pending.length > 0 ? pending : allItems).map((it) => it.id));
      setMode('distribute');
    }
  }, [isOpen, weekRow?.id, initialSubjectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedItems = useMemo(() => {
    const set = new Set(selectedIds);
    return allItems.filter((it) => set.has(it.id));
  }, [allItems, selectedIds]);

  const computedPlan = useMemo(() => {
    if (selectedItems.length === 0) return [];
    const today = getTurkeyToday();

    if (mode === 'single') {
      const dt = singleDate || today;
      const dk = getDayKeyFromYMD(dt);
      return selectedItems.map((item) => ({ item, scheduledDate: dt, dayKey: dk, duration }));
    }

    if (mode === 'per_item') {
      return selectedItems.map((item, idx) => {
        const dt = perItemDates[item.id] || addDaysYMD(startDate || today, idx);
        return { item, scheduledDate: dt, dayKey: getDayKeyFromYMD(dt), duration };
      });
    }

    // distribute
    const validDates = buildValidDatesInRange(startDate, endDate, activeWeekdays);
    if (validDates.length === 0) {
      const dt = startDate || today;
      return selectedItems.map((item) => ({ item, scheduledDate: dt, dayKey: getDayKeyFromYMD(dt), duration }));
    }
    return selectedItems.map((item, idx) => {
      const slot = Math.min(
        validDates.length - 1,
        Math.floor((idx * validDates.length) / selectedItems.length)
      );
      const dt = validDates[slot];
      return { item, scheduledDate: dt, dayKey: getDayKeyFromYMD(dt), duration };
    });
  }, [selectedItems, mode, singleDate, perItemDates, startDate, endDate, activeWeekdays, duration]);

  const toggleItem = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleWeekday = (dk) => {
    setActiveWeekdays((prev) => {
      if (prev.includes(dk)) return prev.length === 1 ? prev : prev.filter((x) => x !== dk);
      return [...prev, dk];
    });
  };

  const handleSubmit = async () => {
    if (computedPlan.length === 0) return;
    setSaving(true);
    try {
      await onConfirmAdd?.(computedPlan);
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !weekRow) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${weekRow.weekNo}. Hafta → Programa Ekle`}
      subtitle={`${weekRow.dateRangeLabel || ''} · ${selectedItems.length}/${allItems.length} konu seçildi`}
      icon={CalendarPlus}
      iconGradient="from-indigo-500 to-emerald-500"
      maxWidth="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
            {computedPlan.length} görev eklenecek
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={saving || computedPlan.length === 0}
              onClick={handleSubmit}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {saving ? 'Ekleniyor...' : `${computedPlan.length} Konuyu Programa Ekle`}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* 1. Topic selection */}
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="m-0 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
              1. Eklenecek Konuları Seç
            </h4>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedIds(allItems.map((x) => x.id))}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold hover:border-indigo-400"
              >
                Tümünü Seç
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(allItems.filter((x) => !x.studied).map((x) => x.id))}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
              >
                Sadece Bekleyenler
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] hover:text-rose-500"
              >
                Temizle
              </button>
            </div>
          </div>

          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {allItems.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    checked
                      ? 'border-indigo-500/45 bg-indigo-500/[0.08]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/40'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                    }`}
                  >
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="shrink-0 text-sm">{item.subjectEmoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-[var(--color-text)]">{item.title}</div>
                    <div className="truncate text-[10px] text-[var(--color-text-muted)]">
                      {item.subjectName}{item.unitName ? ` · ${item.unitName}` : ''}
                    </div>
                  </div>
                  {item.studied && (
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                      Çalışıldı
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Scheduling mode */}
        <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="m-0 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
              2. Tarih &amp; Planlama Şekli
            </h4>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
              Süre:
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 25)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-text)] outline-none"
              >
                {[15, 20, 25, 30, 40, 45, 60].map((m) => (
                  <option key={m} value={m}>{m} dk</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'distribute', label: 'Haftaya Dağıt', icon: CalendarRange },
              { id: 'single', label: 'Tek Güne', icon: Calendar },
              { id: 'per_item', label: 'Ayrı Tarih', icon: ListChecks }
            ].map((m) => {
              const MIcon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-black transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}
                >
                  <MIcon size={13} />
                  {m.label}
                </button>
              );
            })}
          </div>

          {mode === 'single' && (
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">Hedef Gün</label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {mode === 'distribute' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[var(--color-text-muted)]">Başlangıç</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[var(--color-text-muted)]">Bitiş</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((d) => {
                  const on = activeWeekdays.includes(d.key);
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => toggleWeekday(d.key)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                        on
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {d.key}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'per_item' && (
            <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {selectedItems.map((it, idx) => (
                <div key={it.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate font-bold text-[var(--color-text)]">
                    {it.subjectEmoji} {it.title}
                  </span>
                  <input
                    type="date"
                    value={perItemDates[it.id] || addDaysYMD(startDate || getTurkeyToday(), idx)}
                    onChange={(e) => setPerItemDates((prev) => ({ ...prev, [it.id]: e.target.value }))}
                    className="shrink-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[11px] font-bold outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Live distribution preview */}
          {computedPlan.length > 0 && mode !== 'per_item' && (
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-2.5">
              <div className="mb-1 text-[10px] font-black uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                Önizleme
              </div>
              <div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">
                {computedPlan.map((row) => (
                  <div key={row.item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-[var(--color-text)]">
                      {row.item.subjectEmoji} {row.item.title}
                    </span>
                    <span className="shrink-0 rounded-md bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                      {formatShortTr(row.scheduledDate)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
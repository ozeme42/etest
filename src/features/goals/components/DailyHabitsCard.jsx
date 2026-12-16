import React, { useState, useMemo } from 'react';
import {
  Flame,
  Sparkles,
  Trash2,
  Check,
  Plus,
  Calendar,
  Clock,
  Edit3,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { WEEK_DAYS } from '../domain/goalsSelectors';

const CATEGORY_OPTIONS = [
  { id: 'Genel', badgeClass: 'bg-slate-500/12 text-slate-700 dark:text-slate-300' },
  { id: 'Paragraf', badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300' },
  { id: 'Matematik', badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300' },
  { id: 'Okuma', badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300' },
  { id: 'Tekrar', badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300' },
  { id: 'Deneme', badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300' }
];

const WEEKDAY_PRESETS = [
  { label: 'Her gün', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'] },
  { label: 'Hafta içi', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'] },
  { label: 'Hafta sonu', days: ['Cts', 'Paz'] },
  { label: 'Pzt-Çrş-Cum', days: ['Pzt', 'Çrş', 'Cum'] }
];

function getTodayYMD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysYMD(baseYmd, days) {
  const parts = (baseYmd || getTodayYMD()).split('-').map(Number);
  const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayShortDayTr() {
  const jsDay = new Date().getDay(); // 0=Paz, 1=Pzt, ...
  const map = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
  return map[jsDay] || 'Pzt';
}

function formatShortDateTr(ymd) {
  if (!ymd) return '';
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3) return ymd;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function summarizeTargetDays(targetDays = WEEK_DAYS) {
  const list = Array.isArray(targetDays) && targetDays.length > 0 ? targetDays : WEEK_DAYS;
  if (list.length === 7) return 'Her gün';
  if (list.length === 5 && ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'].every((d) => list.includes(d))) {
    return 'Hafta içi';
  }
  if (list.length === 2 && ['Cts', 'Paz'].every((d) => list.includes(d))) {
    return 'Hafta sonu';
  }
  return list.join(', ');
}

function getScheduleStatus(item, todayYmd, todayDayKey) {
  const start = item.startDate || '';
  const end = item.endDate || '';
  const targetDays =
    Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;

  if (start && todayYmd < start) {
    return { code: 'upcoming', label: `${formatShortDateTr(start)} başlar`, isActiveToday: false };
  }
  if (end && todayYmd > end) {
    return { code: 'ended', label: 'Süresi doldu', isActiveToday: false };
  }
  if (!targetDays.includes(todayDayKey)) {
    return { code: 'rest', label: 'Bugün dinlenme', isActiveToday: false };
  }
  return { code: 'active', label: 'Bugün planlı', isActiveToday: true };
}

const EMPTY_DRAFT = {
  text: '',
  category: 'Genel',
  startDate: '',
  endDate: '',
  reminderTime: '',
  targetDays: [...WEEK_DAYS]
};

export function DailyHabitsCard({ items = [], onToggleDay, onAddItem, onUpdateItem, onDeleteItem }) {
  const [quickText, setQuickText] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'today' | 'completed'
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const todayYmd = useMemo(() => getTodayYMD(), []);
  const todayDayKey = useMemo(() => getTodayShortDayTr(), []);

  const totalDaysCompleted = useMemo(() => {
    let count = 0;
    WEEK_DAYS.forEach((day) => {
      const scheduledForDay = items.filter((item) => {
        const activeDays =
          Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
        return activeDays.includes(day);
      });
      if (scheduledForDay.length > 0 && scheduledForDay.every((i) => i.days?.[day])) {
        count++;
      }
    });
    return count;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const activeDays =
        Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
      const doneTargetCount = activeDays.filter((d) => item.days?.[d]).length;
      const isWeekDone = doneTargetCount >= activeDays.length;
      const sched = getScheduleStatus(item, todayYmd, todayDayKey);

      if (filterMode === 'today') return sched.isActiveToday;
      if (filterMode === 'completed') return isWeekDone;
      return true;
    });
  }, [items, filterMode, todayYmd, todayDayKey]);

  const openNewComposer = () => {
    setEditingHabitId(null);
    setDraft({
      ...EMPTY_DRAFT,
      text: quickText.trim()
    });
    setIsComposerOpen(true);
  };

  const openEditComposer = (item) => {
    setEditingHabitId(item.id);
    setDraft({
      text: item.text || '',
      category: item.category || 'Genel',
      startDate: item.startDate || '',
      endDate: item.endDate || '',
      reminderTime: item.reminderTime || '',
      targetDays:
        Array.isArray(item.targetDays) && item.targetDays.length > 0 ? [...item.targetDays] : [...WEEK_DAYS]
    });
    setIsComposerOpen(true);
  };

  const closeComposer = () => {
    setIsComposerOpen(false);
    setEditingHabitId(null);
    setDraft(EMPTY_DRAFT);
  };

  const toggleDraftDay = (day) => {
    setDraft((prev) => {
      const exists = prev.targetDays.includes(day);
      if (exists && prev.targetDays.length === 1) return prev; // En az 1 gün seçili kalsın
      const nextDays = exists
        ? prev.targetDays.filter((d) => d !== day)
        : WEEK_DAYS.filter((d) => prev.targetDays.includes(d) || d === day);
      return { ...prev, targetDays: nextDays };
    });
  };

  const applyDurationPreset = (daysCount) => {
    if (daysCount === null) {
      setDraft((prev) => ({ ...prev, startDate: '', endDate: '' }));
      return;
    }
    const start = draft.startDate || todayYmd;
    setDraft((prev) => ({
      ...prev,
      startDate: start,
      endDate: addDaysYMD(start, daysCount)
    }));
  };

  const handleSubmitComposer = (e) => {
    e.preventDefault();
    const cleanText = draft.text.trim();
    if (!cleanText) return;

    const payload = {
      text: cleanText,
      category: draft.category || 'Genel',
      startDate: draft.startDate || '',
      endDate: draft.endDate || '',
      reminderTime: draft.reminderTime || '',
      targetDays: draft.targetDays.length > 0 ? draft.targetDays : [...WEEK_DAYS]
    };

    if (editingHabitId && onUpdateItem) {
      onUpdateItem(editingHabitId, payload);
    } else {
      onAddItem(payload);
    }
    setQuickText('');
    closeComposer();
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    onAddItem({ text: quickText.trim() });
    setQuickText('');
  };

  return (
    <section aria-label="Günlük rutinler ve seri" className="flex min-w-0 flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text)] m-0">
              Günlük rutinler ve seri
            </h2>
            <p className="truncate text-xs text-[var(--color-text-muted)] m-0">
              Tarih aralığı ve haftanın günlerine göre planla
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {totalDaysCompleted} gün seri
          </span>
          <button
            type="button"
            aria-expanded={isComposerOpen}
            onClick={() => (isComposerOpen ? closeComposer() : openNewComposer())}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/12 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white dark:text-rose-300 sm:min-h-[32px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isComposerOpen ? 'Kapat' : 'Detaylı ekle'}</span>
          </button>
        </div>
      </div>

      {/* Filtre çipleri */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {[
          { id: 'all', label: `Tümü (${items.length})` },
          { id: 'today', label: `Bugün (${todayDayKey})` },
          { id: 'completed', label: 'Tamamlanan' }
        ].map((chip) => {
          const active = filterMode === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilterMode(chip.id)}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-xs font-medium transition sm:min-h-[30px] ${
                active
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:border-rose-400/50 hover:text-[var(--color-text)]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Zengin Rutin Ekleme / Düzenleme Paneli */}
      {isComposerOpen && (
        <form
          onSubmit={handleSubmitComposer}
          className="flex flex-col gap-3 rounded-xl border border-rose-500/35 bg-[var(--color-bg)] p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--color-text)] m-0">
              {editingHabitId ? 'Rutini düzenle' : 'Detaylı rutin planla'}
            </h3>
            <button
              type="button"
              onClick={closeComposer}
              aria-label="Formu kapat"
              className="inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
              Rutin adı
            </label>
            <input
              type="text"
              required
              placeholder="Örn: Hafta içi 25 paragraf sorusu"
              value={draft.text}
              onChange={(e) => setDraft((p) => ({ ...p, text: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base text-[var(--color-text)] outline-none focus:border-rose-500 sm:min-h-[38px] sm:text-sm"
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--color-text-muted)]">Haftanın günleri</span>
              <div className="flex flex-wrap gap-1">
                {WEEKDAY_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, targetDays: [...preset.days] }))}
                    className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-xs text-[var(--color-text-muted)] hover:border-rose-400 hover:text-[var(--color-text)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {WEEK_DAYS.map((day) => {
                const selected = draft.targetDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleDraftDay(day)}
                    className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-medium transition sm:min-h-[34px] ${
                      selected
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--color-text-muted)]">Başlangıç ve bitiş tarihi</span>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: '7 gün', days: 6 },
                  { label: '14 gün', days: 13 },
                  { label: '30 gün', days: 29 },
                  { label: 'Süresiz', days: null }
                ].map((dur) => (
                  <button
                    key={dur.label}
                    type="button"
                    onClick={() => applyDurationPreset(dur.days)}
                    className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-xs text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]"
                  >
                    {dur.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Başlangıç</label>
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value }))}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-base text-[var(--color-text)] outline-none focus:border-rose-500 sm:min-h-[36px] sm:text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Bitiş</label>
                <input
                  type="date"
                  min={draft.startDate || undefined}
                  value={draft.endDate}
                  onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-base text-[var(--color-text)] outline-none focus:border-rose-500 sm:min-h-[36px] sm:text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Kategori</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-base text-[var(--color-text)] outline-none sm:min-h-[36px] sm:text-sm"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                Saat (isteğe bağlı)
              </label>
              <input
                type="time"
                value={draft.reminderTime}
                onChange={(e) => setDraft((p) => ({ ...p, reminderTime: e.target.value }))}
                className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-base text-[var(--color-text)] outline-none focus:border-rose-500 sm:min-h-[36px] sm:text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeComposer}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] sm:min-h-[36px]"
            >
              İptal
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 sm:min-h-[36px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{editingHabitId ? 'Değişiklikleri kaydet' : 'Rutini kaydet'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Rutin Listesi */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
          {items.length === 0
            ? 'Henüz günlük rutin eklenmedi. Aşağıdan hemen ekleyebilirsin.'
            : 'Seçilen filtreye uygun rutin bulunmuyor.'}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {filteredItems.map((item) => {
            const targetDays =
              Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
            const completedDaysCount = targetDays.filter((d) => item.days?.[d]).length;
            const pct = targetDays.length > 0 ? Math.round((completedDaysCount / targetDays.length) * 100) : 0;
            const allDone = completedDaysCount >= targetDays.length;
            const schedStatus = getScheduleStatus(item, todayYmd, todayDayKey);
            const catStyle =
              CATEGORY_OPTIONS.find((c) => c.id === (item.category || 'Genel'))?.badgeClass ||
              CATEGORY_OPTIONS[0].badgeClass;

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-2.5 border-l-4 p-3 ${
                  allDone ? 'border-l-emerald-500 bg-emerald-500/[0.04]' : 'border-l-rose-500'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                      <span className="min-w-0 break-words text-sm font-medium text-[var(--color-text)]">
                        {item.text}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      {item.category && item.category !== 'Genel' && (
                        <span className={`rounded-full px-2 py-0.5 font-medium ${catStyle}`}>
                          {item.category}
                        </span>
                      )}

                      <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[var(--color-text-muted)]">
                        {summarizeTargetDays(targetDays)}
                      </span>

                      {(item.startDate || item.endDate) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-indigo-700 dark:text-indigo-300">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {item.startDate ? formatShortDateTr(item.startDate) : 'Başlangıç yok'} –{' '}
                            {item.endDate ? formatShortDateTr(item.endDate) : 'Süresiz'}
                          </span>
                        </span>
                      )}

                      {item.reminderTime && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-amber-700 dark:text-amber-300">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>{item.reminderTime}</span>
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          schedStatus.code === 'ended'
                            ? 'bg-slate-500/15 text-[var(--color-text-muted)]'
                            : schedStatus.code === 'rest'
                              ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                              : schedStatus.code === 'upcoming'
                                ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                                : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {schedStatus.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                        allDone
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {allDone ? 'Tamamlandı' : `${completedDaysCount}/${targetDays.length} · %${pct}`}
                    </span>
                    {onUpdateItem && (
                      <button
                        type="button"
                        onClick={() => openEditComposer(item)}
                        aria-label={`${item.text} rutinini düzenle`}
                        title="Rutini düzenle"
                        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 sm:min-h-[30px] sm:min-w-[30px]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`${item.text} rutinini sil`}
                      title="Rutini sil"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 sm:min-h-[30px] sm:min-w-[30px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      allDone ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const done = !!item.days?.[day];
                    const isScheduledDay = targetDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={done}
                        aria-label={`${item.text} - ${day}${isScheduledDay ? '' : ' (dinlenme günü)'}`}
                        title={isScheduledDay ? `${day} (planlı gün)` : `${day} (program dışı gün)`}
                        onClick={() => onToggleDay(item.id, day)}
                        className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-xs font-medium transition ${
                          done
                            ? 'border-rose-500 bg-rose-600 text-white shadow-sm'
                            : isScheduledDay
                              ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-rose-400/60'
                              : 'border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/45 text-[var(--color-text-muted)] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <span>{day}</span>
                        <span
                          className={`mt-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                            done
                              ? 'bg-white text-rose-600'
                              : isScheduledDay
                                ? 'bg-[var(--color-bg)]'
                                : 'bg-transparent'
                          }`}
                        >
                          {done && <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleQuickAdd} className="flex gap-2">
        <input
          type="text"
          placeholder="Hızlı rutin ekle (ör. Günlük 20 paragraf)..."
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none focus:border-rose-500 sm:min-h-[38px] sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 sm:min-h-[38px] sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ekle</span>
        </button>
      </form>
    </section>
  );
}
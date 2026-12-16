import React from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { DAYS } from '../../utils/programHelpers';

export default function SetupStep4Schedule({
  selectedDays,
  setSelectedDays,
  tasksPerDay,
  setTasksPerDay,
  studyStartHour,
  setStudyStartHour,
  includeReadingDaily,
  setIncludeReadingDaily,
  replaceExistingSchedule,
  setReplaceExistingSchedule,
  draftWeekly,
  scheduleFeedback,
  onRegenerate,
  onRemoveDraftItem
}) {
  const totalDraftTasks = draftWeekly.reduce((acc, d) => acc + (d.items?.length || 0), 0);

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text)]">4. Otomatik haftalık çalışma programım</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Seçtiğin dersler, konular ve soru bankalarından dengeli haftalık plan hazırlandı ({totalDraftTasks} görev)
          </p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
        >
          <Sparkles className="w-4 h-4" />
          Planı yeniden dağıt
        </button>
      </div>

      {scheduleFeedback && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          {scheduleFeedback}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
        <div>
          <span className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">Çalışma günlerin</span>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d) => {
              const active = selectedDays.includes(d.key);
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() =>
                    setSelectedDays((prev) =>
                      prev.includes(d.key) ? prev.filter((k) => k !== d.key) : [...prev, d.key]
                    )
                  }
                  aria-pressed={active}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-semibold border ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {d.key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
              Günlük ders/görev
            </label>
            <select
              value={tasksPerDay}
              onChange={(e) => setTasksPerDay(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-text)]"
            >
              <option value={1}>1 görev / gün</option>
              <option value={2}>2 görev / gün</option>
              <option value={3}>3 görev / gün</option>
              <option value={4}>4 görev / gün</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
              Başlama saati
            </label>
            <input
              type="time"
              value={studyStartHour}
              onChange={(e) => setStudyStartHour(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-text)]"
            />
          </div>
        </div>

        <div className="flex flex-col justify-center gap-2 text-xs text-[var(--color-text)]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeReadingDaily}
              onChange={(e) => setIncludeReadingDaily(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600"
            />
            Günlük 20 dk kitap okuma ekle
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExistingSchedule}
              onChange={(e) => setReplaceExistingSchedule(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600"
            />
            Mevcut programın yerine kaydet
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {draftWeekly
          .filter((d) => (d.items || []).length > 0)
          .map((d) => {
            const dayLabel = DAYS.find((x) => x.key === d.day)?.long || d.day;
            return (
              <div
                key={d.day}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 overflow-hidden"
              >
                <div className="px-3.5 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--color-text)]">{dayLabel}</span>
                  <span className="text-[11px] text-[var(--color-text-muted)]">{d.items.length} görev</span>
                </div>
                <div className="divide-y divide-[var(--color-border)]">
                  {d.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-2 px-3 py-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--color-text)] break-words">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          {item.startTime}–{item.endTime} · {item.subject}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveDraftItem(d.day, item.id)}
                        aria-label={`${item.title} görevini sil`}
                        className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
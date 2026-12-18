import React, { useMemo, useState } from 'react';
import {
  Flame,
  Sparkles,
  Check,
  Calendar,
  Clock,
  Plus,
  ListChecks,
  ArrowUpRight
} from 'lucide-react';
import { WEEK_DAYS } from '../domain/goalsSelectors';

const CATEGORY_CLASS = {
  Genel: 'is-general',
  Paragraf: 'is-paragraf',
  Matematik: 'is-matematik',
  Okuma: 'is-okuma',
  Tekrar: 'is-tekrar',
  Deneme: 'is-deneme'
};

function getTodayYMD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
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

export function DailyHabitsCard({
  items = [],
  onToggleDay,
  onManageInTasks,
  onAddRoutineInTasks,
  streakDays = null
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'today' | 'completed'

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

  const todayStats = useMemo(() => {
    let total = 0;
    let done = 0;
    items.forEach((item) => {
      const activeDays =
        Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
      if (!activeDays.includes(todayDayKey)) return;
      total++;
      if (item.days?.[todayDayKey]) done++;
    });
    return { total, done };
  }, [items, todayDayKey]);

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

  const displayStreak = streakDays !== null && streakDays !== undefined ? streakDays : totalDaysCompleted;

  return (
    <section aria-label="Günlük rutinler ve seri" className="gp-habits-card">
      <div className="gp-habits-head">
        <div className="gp-habits-head-main">
          <span className="gp-ico is-rose" aria-hidden="true">
            <Flame className="h-4 w-4" />
          </span>
          <div className="gp-habits-head-text">
            <h2 className="gp-card-title">Günlük rutinler ve seri</h2>
            <p className="gp-card-sub">Bugünün programında otomatik görünür</p>
          </div>
        </div>
        <span className="gp-pill is-rose">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          {displayStreak} gün seri
        </span>
      </div>

      <div className="gp-manage-note" role="note">
        <span className="gp-manage-note-ico" aria-hidden="true">
          <ListChecks className="h-4 w-4" />
        </span>
        <div className="gp-manage-note-text">
          <strong>Rutinleri görev akışından yönet</strong>
          <span>
            Günlük rutin ekleme, düzenleme ve silme işlemleri <b>Bugünün programı</b> içindeki görev
            kartlarından yapılır. Buradan sadece günleri işaretleyebilirsin.
          </span>
        </div>
        <div className="gp-manage-note-actions">
          {onAddRoutineInTasks && (
            <button type="button" onClick={onAddRoutineInTasks} className="gp-btn is-rose">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Rutin görevi ekle</span>
            </button>
          )}
          {onManageInTasks && (
            <button type="button" onClick={onManageInTasks} className="gp-btn is-ghost">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span>Görevlerden yönet</span>
            </button>
          )}
        </div>
      </div>

      <div className="gp-habit-summary">
        <div className="gp-habit-summary-item">
          <span>Bugün planlı</span>
          <strong>{todayStats.total}</strong>
        </div>
        <div className="gp-habit-summary-item is-done">
          <span>Bugün tamamlanan</span>
          <strong>{todayStats.done}</strong>
        </div>
        <div className="gp-habit-summary-item is-streak">
          <span>Bu hafta tam gün</span>
          <strong>{totalDaysCompleted}/7</strong>
        </div>
      </div>

      <div className="gp-filter-row" role="group" aria-label="Rutin filtresi">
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
              className={`gp-filter-chip ${active ? 'is-on' : ''}`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <div className="gp-empty">
          <p className="gp-empty-title">
            {items.length === 0 ? 'Henüz günlük rutin yok.' : 'Seçilen filtreye uygun rutin bulunmuyor.'}
          </p>
          <p className="gp-empty-sub">
            {items.length === 0
              ? 'İlk rutinini görev akışından ekle; seçtiğin günlerde Bugünün programında görünsün.'
              : 'Farklı bir filtre seçerek diğer rutinlerini görebilirsin.'}
          </p>
          {items.length === 0 && onAddRoutineInTasks && (
            <button type="button" onClick={onAddRoutineInTasks} className="gp-btn is-rose">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Rutin görevi ekle</span>
            </button>
          )}
        </div>
      ) : (
        <div className="gp-habit-list">
          {filteredItems.map((item) => {
            const targetDays =
              Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
            const completedDaysCount = targetDays.filter((d) => item.days?.[d]).length;
            const pct = targetDays.length > 0 ? Math.round((completedDaysCount / targetDays.length) * 100) : 0;
            const allDone = completedDaysCount >= targetDays.length;
            const schedStatus = getScheduleStatus(item, todayYmd, todayDayKey);
            const catClass = CATEGORY_CLASS[item.category || 'Genel'] || 'is-general';

            return (
              <article
                key={item.id}
                className={`gp-habit ${allDone ? 'is-done' : ''} ${schedStatus.isActiveToday ? 'is-today' : ''}`}
              >
                <div className="gp-habit-head">
                  <div className="gp-habit-main">
                    <span className="gp-habit-spark" aria-hidden="true">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <span className="gp-habit-title">{item.text}</span>
                  </div>
                  <span className={`gp-pill ${allDone ? 'is-emerald' : schedStatus.code === 'rest' ? 'is-sky' : schedStatus.code === 'upcoming' ? 'is-amber' : 'is-emerald'}`}>
                    {allDone ? 'Tamamlandı' : `${completedDaysCount}/${targetDays.length} · %${pct}`}
                  </span>
                </div>

                <div className="gp-habit-tags">
                  {item.category && item.category !== 'Genel' && (
                    <span className={`gp-tag ${catClass}`}>{item.category}</span>
                  )}
                  <span className="gp-tag is-soft">{summarizeTargetDays(targetDays)}</span>
                  {(item.startDate || item.endDate) && (
                    <span className="gp-tag is-indigo">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {item.startDate ? formatShortDateTr(item.startDate) : 'Başlangıç yok'} –{' '}
                      {item.endDate ? formatShortDateTr(item.endDate) : 'Süresiz'}
                    </span>
                  )}
                  {item.reminderTime && (
                    <span className="gp-tag is-amber">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.reminderTime}
                    </span>
                  )}
                  <span
                    className={`gp-tag ${
                      schedStatus.code === 'ended'
                        ? 'is-soft'
                        : schedStatus.code === 'rest'
                          ? 'is-sky'
                          : schedStatus.code === 'upcoming'
                            ? 'is-amber'
                            : 'is-emerald'
                    }`}
                  >
                    {schedStatus.label}
                  </span>
                </div>

                <div className="gp-habit-bar" aria-hidden="true">
                  <div
                    className={allDone ? 'is-done' : ''}
                    style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>

                <div className="gp-habit-days" role="group" aria-label={`${item.text} günleri`}>
                  {WEEK_DAYS.map((day) => {
                    const done = !!item.days?.[day];
                    const isScheduledDay = targetDays.includes(day);
                    const isToday = day === todayDayKey;
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={done}
                        aria-label={`${item.text} - ${day}${isScheduledDay ? '' : ' (dinlenme günü)'}`}
                        title={isScheduledDay ? `${day} (planlı gün)` : `${day} (program dışı gün)`}
                        onClick={() => onToggleDay(item.id, day)}
                        className={`gp-habit-day ${done ? 'is-done' : ''} ${isScheduledDay ? 'is-scheduled' : 'is-off'} ${isToday ? 'is-today' : ''}`}
                      >
                        <span>{day}</span>
                        <span className="gp-habit-day-mark" aria-hidden="true">
                          {done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

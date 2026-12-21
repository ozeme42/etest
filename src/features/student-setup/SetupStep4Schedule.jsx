import React from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Lightbulb,
  Sparkles,
  Trash2
} from 'lucide-react';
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
  const activeDayCount = draftWeekly.filter((d) => (d.items || []).length > 0).length;

  return (
    <div className="ssu-section">
      <div className="ssu-intro">
        <span className="ssu-intro-ico is-amber" aria-hidden="true">
          <CalendarDays size={20} />
        </span>
        <div className="ssu-intro-body">
          <span className="ssu-optional">İsteğe bağlı</span>
          <h2>İstersen haftalık çalışma planını otomatik oluşturabilirsin</h2>
          <p>
            Günlerini ve günlük görev sayını seçmen yeterli; derslerin, konuların ve kitapların
            kullanılarak dengeli bir plan hazırlanır. İstersen görevleri tek tek kaldırabilir veya
            planı hiç kaydetmeden devam edebilirsin.
          </p>
        </div>
      </div>

      {scheduleFeedback && (
        <div className="ssu-feedback is-indigo" role="status">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{scheduleFeedback}</span>
        </div>
      )}

      <section className="ssu-card" aria-label="Plan tercihleri">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <CalendarDays size={16} aria-hidden="true" />
              Plan tercihlerin
            </h3>
            <p className="ssu-card-sub">
              Sana en uygun günleri ve saatleri seçebilirsin; sonradan değiştirmek de mümkün.
            </p>
          </div>
          <button type="button" onClick={onRegenerate} className="ssu-btn is-indigo is-sm">
            <Sparkles size={14} aria-hidden="true" />
            Planı yeniden dağıt
          </button>
        </div>

        <div className="ssu-sched-field">
          <span className="ssu-field-label">Hangi günler çalışmak istersin?</span>
          <div className="ssu-day-grid" role="group" aria-label="Çalışma günleri">
            {DAYS.map((d) => {
              const active = selectedDays.includes(d.key);
              return (
                <button
                  key={d.key}
                  type="button"
                  title={d.long}
                  aria-pressed={active}
                  onClick={() =>
                    setSelectedDays((prev) =>
                      prev.includes(d.key) ? prev.filter((k) => k !== d.key) : [...prev, d.key]
                    )
                  }
                  className={`ssu-day-btn${active ? ' is-on' : ''}`}
                >
                  {d.key}
                </button>
              );
            })}
          </div>
          <span className="ssu-field-hint">
            Birden fazla gün seçebilir veya seçili günlerden istediğini kaldırabilirsin.
          </span>
        </div>

        <div className="ssu-form-grid is-schedule">
          <div className="ssu-field">
            <label className="ssu-label" htmlFor="ssu-tasks-per-day">Günlük ders / görev</label>
            <select
              id="ssu-tasks-per-day"
              value={tasksPerDay}
              onChange={(e) => setTasksPerDay(Number(e.target.value))}
              className="ssu-select"
            >
              <option value={1}>1 görev / gün</option>
              <option value={2}>2 görev / gün</option>
              <option value={3}>3 görev / gün</option>
              <option value={4}>4 görev / gün</option>
            </select>
            <span className="ssu-field-hint">Her görev ortalama 30–35 dakika sürer.</span>
          </div>
          <div className="ssu-field">
            <label className="ssu-label" htmlFor="ssu-start-hour">Başlama saati</label>
            <div className="ssu-time-wrap">
              <Clock size={15} aria-hidden="true" />
              <input
                id="ssu-start-hour"
                type="time"
                value={studyStartHour}
                onChange={(e) => setStudyStartHour(e.target.value)}
                className="ssu-input"
              />
            </div>
            <span className="ssu-field-hint">Görevler bu saatten itibaren sırayla yerleşir.</span>
          </div>
        </div>

        <div className="ssu-toggle-rows">
          <label className="ssu-toggle-row">
            <input
              type="checkbox"
              checked={includeReadingDaily}
              onChange={(e) => setIncludeReadingDaily(e.target.checked)}
            />
            <span>
              <strong>Günlük 20 dk kitap okuma ekle</strong>
              <span className="ssu-toggle-hint">İstersen kapatabilirsin; okuma görevi plana eklenmez.</span>
            </span>
          </label>
          <label className="ssu-toggle-row">
            <input
              type="checkbox"
              checked={replaceExistingSchedule}
              onChange={(e) => setReplaceExistingSchedule(e.target.checked)}
            />
            <span>
              <strong>Mevcut programın yerine kaydet</strong>
              <span className="ssu-toggle-hint">
                İşaretli değilse yeni görevler mevcut programına eklenir.
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className="ssu-card" aria-label="Haftalık plan önizlemesi">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <CalendarDays size={16} aria-hidden="true" />
              Haftalık plan önizlemen
            </h3>
            <p className="ssu-card-sub">
              {totalDraftTasks > 0
                ? `${activeDayCount} güne dağıtılmış ${totalDraftTasks} görev hazır. Beğenmediğin görevi kaldırabilirsin.`
                : 'Henüz plan oluşturulmadı; “Planı yeniden dağıt” ile kolayca oluşturabilirsin.'}
            </p>
          </div>
          {totalDraftTasks > 0 && (
            <span className="ssu-pill is-neutral">{totalDraftTasks} görev</span>
          )}
        </div>

        {totalDraftTasks === 0 ? (
          <div className="ssu-empty">
            <div className="ssu-empty-title">Planın şu an boş görünüyor</div>
            <p>
              Günlerini seçtikten sonra “Planı yeniden dağıt” düğmesine dokunabilir ya da bu bölümü
              tamamen atlayabilirsin.
            </p>
            <button type="button" onClick={onRegenerate} className="ssu-btn is-indigo is-sm">
              <Sparkles size={14} aria-hidden="true" />
              Planı oluştur
            </button>
          </div>
        ) : (
          <div className="ssu-plan-grid">
            {draftWeekly
              .filter((d) => (d.items || []).length > 0)
              .map((d) => {
                const dayLabel = DAYS.find((x) => x.key === d.day)?.long || d.day;
                return (
                  <div key={d.day} className="ssu-daycard">
                    <div className="ssu-daycard-head">
                      <span className="ssu-daycard-title">{dayLabel}</span>
                      <span className="ssu-daycard-count">{d.items.length} görev</span>
                    </div>
                    <div className="ssu-daycard-items">
                      {d.items.map((item) => (
                        <div key={item.id} className={`ssu-plan-item is-${item.type || 'other'}`}>
                          <span className="ssu-plan-dot" aria-hidden="true" />
                          <div className="ssu-plan-info">
                            <div className="ssu-plan-title">{item.title}</div>
                            <div className="ssu-plan-meta">
                              {item.startTime}–{item.endTime} · {item.subject}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveDraftItem(d.day, item.id)}
                            aria-label={`${item.title} görevini kaldır`}
                            className="ssu-iconbtn is-danger is-sm"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        <p className="ssu-helper-line">
          <Lightbulb size={14} aria-hidden="true" />
          <span>
            Günleri veya görev sayısını değiştirdikten sonra “Planı yeniden dağıt” diyebilirsin.
            Beğendiğin planı sayfanın altındaki “Programı kaydet ve ana sayfaya git” düğmesiyle
            kaydedebilirsin.
          </span>
        </p>
      </section>
    </div>
  );
}

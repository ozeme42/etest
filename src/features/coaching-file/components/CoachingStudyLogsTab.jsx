import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { SUBJECTS, formatCleanDate } from '../domain/coachingSelectors';
import {
  CoachingCard,
  CoachingEmpty,
  CoachingStat,
  inputCls,
  labelCls,
} from './CoachingPrimitives';

const ACTIVITIES = ['Konu Çalışma', 'Soru Çözme', 'Tekrar', 'Deneme Analizi', 'Kitap Okuma'];
const DURATION_PRESETS = ['0.5', '1', '1.5', '2', '3'];

export default function CoachingStudyLogsTab({
  dailyLogs,
  totalStudyHours,
  newLog,
  setNewLog,
  handleAddDailyLog,
  handleDeleteDailyLog,
}) {
  const totalQuestions = dailyLogs.reduce((s, l) => s + Number(l.questions || 0), 0);
  const uniqueDays = new Set(dailyLogs.map((l) => l.date).filter(Boolean)).size;
  const sportDays = dailyLogs.filter((l) => l.sportDone).length;

  return (
    <div className="mcf-stack">
      <div className="mcf-stat-grid is-4">
        <CoachingStat
          label="Toplam Çalışma"
          value={`${totalStudyHours} sa`}
          icon="⏱️"
          tone="indigo"
        />
        <CoachingStat label="Kayıtlı Soru" value={totalQuestions} icon="✏️" tone="emerald" />
        <CoachingStat label="Aktif Çalışma Günü" value={uniqueDays} icon="📆" tone="sky" />
        <CoachingStat label="Spor & Sağlık" value={`${sportDays} Gün`} icon="🏃" tone="rose" />
      </div>

      <CoachingCard
        emoji="⚡"
        title="Hızlı Çalışma Kaydı Ekle"
        subtitle="Eklediğin soru ve saatler günlük sayaçlarına otomatik yansır"
      >
        <form onSubmit={handleAddDailyLog} className="mcf-form-stack">
          <div className="mcf-field">
            <label className={labelCls}>Aktivite Türü</label>
            <div className="mcf-chip-wrap">
              {ACTIVITIES.map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setNewLog((p) => ({ ...p, activity: act }))}
                  aria-pressed={newLog.activity === act}
                  className={`mcf-chip ${newLog.activity === act ? 'is-active' : ''}`}
                >
                  {act}
                </button>
              ))}
            </div>
          </div>

          <div className="mcf-field">
            <label className={labelCls}>Ders Seçimi</label>
            <div className="mcf-chip-wrap">
              {SUBJECTS.slice(0, 10).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setNewLog((p) => ({ ...p, subject: subj }))}
                  aria-pressed={newLog.subject === subj}
                  className={`mcf-chip is-small is-violet ${
                    newLog.subject === subj ? 'is-active' : ''
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="mcf-form-grid is-4">
            <div className="mcf-field">
              <label className={labelCls}>Tarih</label>
              <input
                type="date"
                className={inputCls}
                value={newLog.date}
                onChange={(e) => setNewLog((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Süre (Saat)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                className={inputCls}
                value={newLog.durationHours}
                onChange={(e) => setNewLog((p) => ({ ...p, durationHours: e.target.value }))}
              />
              <div className="mcf-preset-row">
                {DURATION_PRESETS.map((dp) => (
                  <button
                    key={dp}
                    type="button"
                    onClick={() => setNewLog((p) => ({ ...p, durationHours: dp }))}
                    className="mcf-preset-btn"
                  >
                    {dp}s
                  </button>
                ))}
              </div>
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Çözülen Soru</label>
              <input
                type="number"
                min="0"
                className={inputCls}
                value={newLog.questions}
                onChange={(e) => setNewLog((p) => ({ ...p, questions: e.target.value }))}
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Uyku (Saat)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="16"
                className={inputCls}
                value={newLog.sleepHours}
                onChange={(e) => setNewLog((p) => ({ ...p, sleepHours: e.target.value }))}
              />
            </div>
          </div>

          <div className="mcf-form-footer">
            <div className="mcf-check-row">
              <label className="mcf-inline-check">
                <input
                  type="checkbox"
                  checked={Boolean(newLog.revisionDone)}
                  onChange={(e) => setNewLog((p) => ({ ...p, revisionDone: e.target.checked }))}
                />
                <span>🔄 Günlük Tekrar Yapıldı</span>
              </label>
              <label className="mcf-inline-check">
                <input
                  type="checkbox"
                  checked={Boolean(newLog.sportDone)}
                  onChange={(e) => setNewLog((p) => ({ ...p, sportDone: e.target.checked }))}
                />
                <span>🏃 Spor / Yürüyüş Yapıldı</span>
              </label>
            </div>

            <button type="submit" className="mcf-btn is-primary">
              <Plus size={15} aria-hidden="true" /> Çalışmayı Kaydet
            </button>
          </div>
        </form>
      </CoachingCard>

      <CoachingCard emoji="📋" title="Çalışma Geçmişim">
        {dailyLogs.length > 0 ? (
          <div className="mcf-log-list">
            {dailyLogs.map((log) => (
              <div key={log.id} className="mcf-log-card">
                <div className="mcf-log-main">
                  <div className="mcf-chip-row">
                    <strong className="mcf-log-subject">{log.subject}</strong>
                    <span className="mcf-badge is-indigo">{log.activity}</span>
                    {log.revisionDone && <span className="mcf-badge is-emerald">🔄 Tekrar</span>}
                    {log.sportDone && <span className="mcf-badge is-rose">🏃 Spor</span>}
                  </div>
                  <div className="mcf-muted-line">
                    {formatCleanDate(log.date)} • Uyku: {log.sleepHours || 8} sa
                  </div>
                </div>

                <div className="mcf-log-right">
                  <div className="mcf-log-metrics">
                    <strong className="is-indigo">{log.durationHours || 0} saat</strong>
                    <strong className="is-emerald">{log.questions || 0} soru</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDailyLog(log.id)}
                    aria-label="Çalışmayı sil"
                    className="mcf-icon-btn is-xs is-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <CoachingEmpty
            icon="⏱️"
            title="Henüz çalışma kaydı yok"
            description="Bugünkü çalışmanı yukarıdan eklediğinde grafik ve geçmişin oluşmaya başlar."
          />
        )}
      </CoachingCard>
    </div>
  );
}

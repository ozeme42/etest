import React from 'react';
import { CalendarCheck, ClipboardCheck, Zap } from 'lucide-react';
import { formatStudyMinutes } from '../../../utils/studySessionStats';
import { buildTodayFocusSummary } from '../domain/todayFocus';

/**
 * Bugünün özeti: bugün soru, bugün süre ve haftalık hedef ilerlemesi.
 */
export default function TodayFocusSummary({
  summary = null,
  onOpenQuickAdd,
  onOpenManualTest
}) {
  const s = summary || buildTodayFocusSummary();
  const todayMinutesLabel = formatStudyMinutes(s.todayMinutes);
  const weekMinutesLabel = formatStudyMinutes(s.weekMinutes);

  let weeklyCaption = `${s.weeklyQuestions}/${s.questionTarget} soru hedefi`;
  if (s.weeklySource === 'goal') {
    weeklyCaption = 'Hedeflerinin ortalaması';
  } else if (s.weeklySource === 'plan') {
    weeklyCaption = `${s.planCompleted}/${s.planTotal} plan görevi`;
  }

  return (
    <section aria-label="Bugünün özeti" className="sh-card sh-today-card">
      <div className="sh-today-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-indigo" aria-hidden="true">
            <CalendarCheck className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <h3 className="sh-title">Bugünün özeti</h3>
            <p className="sh-sub">Bugünü tamamla, haftayı yakala</p>
          </div>
        </div>

        <div className="sh-today-actions">
          {onOpenManualTest && (
            <button
              type="button"
              onClick={onOpenManualTest}
              className="sh-today-tool"
              aria-label="Soru gir"
              title="Soru gir"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {onOpenQuickAdd && (
            <button type="button" onClick={onOpenQuickAdd} className="sh-today-add">
              <Zap className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
              <span>Hızlı ekle</span>
            </button>
          )}
        </div>
      </div>

      <div className="sh-today-grid">
        <div className="sh-today-kpi is-indigo">
          <span className="sh-today-kpi-label">Bugün soru</span>
          <strong className="sh-today-kpi-value">
            {s.todayQuestions.toLocaleString('tr-TR')}
          </strong>
          <span className="sh-today-kpi-sub">
            {s.totalToday > 0
              ? `${s.completedToday}/${s.totalToday} görev tamam`
              : 'Bugün çözülen'}
          </span>
        </div>

        <div className="sh-today-kpi is-emerald">
          <span className="sh-today-kpi-label">Bugün süre</span>
          <strong className="sh-today-kpi-value">{todayMinutesLabel}</strong>
          <span className="sh-today-kpi-sub">
            {s.weekMinutes > 0 ? `Bu hafta ${weekMinutesLabel}` : 'Odak oturumları'}
          </span>
        </div>

        <div className="sh-today-kpi is-violet">
          <span className="sh-today-kpi-label">Haftalık hedef</span>
          <strong className="sh-today-kpi-value">%{s.weeklyPct}</strong>
          <span className="sh-today-kpi-sub">{weeklyCaption}</span>
          <span className="sh-today-kpi-bar" aria-hidden="true">
            <i style={{ width: `${Math.max(4, s.weeklyPct)}%` }} />
          </span>
        </div>
      </div>
    </section>
  );
}

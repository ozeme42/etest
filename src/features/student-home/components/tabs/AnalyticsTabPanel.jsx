import React from 'react';
import { Target, TrendingUp, Timer, Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatStudyMinutes } from '../../../../utils/studySessionStats';

/**
 * Ana sayfa "Arena ve analiz" sekmesi — sade özet görünüm.
 * 3 özet kart + Gelişim Merkezi yönlendirmesi.
 */
export default function AnalyticsTabPanel({
  overallSuccessRate = 0,
  solvedQuestionsStats = {},
  totalQuestionsSolved = 0,
  totalCorrect = 0,
  totalWrong = 0,
  studyTimeStats = {},
  weeklyReport = null
}) {
  const navigate = useNavigate();

  const weekMinutes =
    weeklyReport?.metrics?.studyMinutes ?? studyTimeStats?.thisWeek ?? 0;
  const weekQuestions =
    weeklyReport?.metrics?.questions ?? solvedQuestionsStats.thisWeek ?? 0;
  const activeDays = weeklyReport?.metrics?.activeDays ?? 0;
  const todayQuestions = solvedQuestionsStats.today || 0;
  const hasWeeklyData = Boolean(weeklyReport?.hasData);
  const weekLabel = weeklyReport?.range?.label || 'Bu hafta';

  return (
    <div className="sht-panel sht-analytics">
      <section className="sht-kpi-grid is-three" aria-label="Hızlı gelişim özeti">
        <div className="sht-kpi is-indigo">
          <div className="sht-kpi-head">
            <span className="sht-ico is-indigo" aria-hidden="true">
              <Target />
            </span>
            <span>Toplam soru</span>
          </div>
          <div className="sht-kpi-value">
            <strong>{Number(totalQuestionsSolved).toLocaleString('tr-TR')}</strong>
            <span className="sht-mini-pill is-emerald">+{todayQuestions} bugün</span>
          </div>
        </div>

        <div className="sht-kpi is-emerald">
          <div className="sht-kpi-head">
            <span className="sht-ico is-emerald" aria-hidden="true">
              <TrendingUp />
            </span>
            <span>Genel başarı</span>
          </div>
          <div className="sht-kpi-value">
            <strong>%{overallSuccessRate}</strong>
            <span className="sht-kpi-sub">
              {totalCorrect} D · {totalWrong} Y
            </span>
          </div>
        </div>

        <div className="sht-kpi is-amber is-wide">
          <div className="sht-kpi-head">
            <span className="sht-ico is-amber" aria-hidden="true">
              <Timer />
            </span>
            <span>Bu hafta</span>
          </div>
          <div className="sht-kpi-value">
            <strong>{formatStudyMinutes(weekMinutes)}</strong>
            <span className="sht-kpi-sub">
              {weekQuestions} soru
              {activeDays > 0 ? ` · ${activeDays} aktif gün` : ''}
            </span>
          </div>
        </div>
      </section>

      <section className="sht-card sht-gm-cta" aria-label="Gelişim Merkezi">
        <div className="sht-gm-cta-main">
          <span className="sht-gm-cta-ico" aria-hidden="true">
            <Sparkles />
          </span>
          <div className="sht-gm-cta-copy">
            <h3>Gelişim Merkezi</h3>
            <p>
              Haftalık gelişim karnen, ders bazlı doğrulukların, deneme netlerin ve sana özel
              öneriler tek ekranda.
            </p>
          </div>
        </div>

        <div className="sht-gm-cta-chips" aria-label="Haftalık özet">
          <span>{weekLabel}</span>
          <span>{hasWeeklyData ? `${weekQuestions} soru` : 'Henüz kayıt yok'}</span>
          {hasWeeklyData && <span>{formatStudyMinutes(weekMinutes)} çalışma</span>}
          {weeklyReport?.metrics?.accuracyPct != null && (
            <span>%{weeklyReport.metrics.accuracyPct} doğruluk</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/gelisim')}
          className="sht-gm-cta-btn"
        >
          <span>Gelişimi aç</span>
          <ArrowRight aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}

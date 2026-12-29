import React from 'react';
import { Target, TrendingUp, Timer, Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatStudyMinutes } from '../../../../utils/studySessionStats';
import { MIN_ACCURACY_SAMPLE } from '../../../student-progress/domain/developmentReport';
import QuestionActivityChartCard from '../QuestionActivityChartCard';
import SubjectTopicInsights from '../SubjectTopicInsights';

/**
 * Ana sayfa "Gelişimim" sekmesi:
 * 1) Hızlı KPI özeti (Toplam Soru · Genel Başarı · Bu Hafta)
 * 2) Gelişmiş Çözülen Soru Grafiği (Haftalık / Aylık / Tümü + Ortalamalar + Trend)
 * 3) Ders Bazlı & Konu Bazlı Eksikler / İyi Olunan Konular
 * 4) Tam Gelişim Merkezi yönlendirmesi
 */
export default function AnalyticsTabPanel({
  overallSuccessRate = 0,
  solvedQuestionsStats = {},
  totalQuestionsSolved = 0,
  totalCorrect = 0,
  totalWrong = 0,
  studyTimeStats = {},
  weeklyReport = null,
  student = null,
  studentSubmissions = [],
  mockExams = [],
  coachingProfile = null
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
  const answeredTotal = (Number(totalCorrect) || 0) + (Number(totalWrong) || 0);
  const hasEnoughAccuracy = answeredTotal >= MIN_ACCURACY_SAMPLE;
  const weeklyAccuracyPct = weeklyReport?.metrics?.accuracyPct ?? null;

  return (
    <div className="sht-panel sht-analytics space-y-4">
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
            <strong className={hasEnoughAccuracy ? undefined : 'sht-kpi-nodata'}>
              {hasEnoughAccuracy ? `%${overallSuccessRate}` : 'Yeterli veri yok'}
            </strong>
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

      <QuestionActivityChartCard
        studentSubmissions={studentSubmissions}
        mockExams={mockExams}
        coachingProfile={coachingProfile}
      />

      <SubjectTopicInsights student={student} onNavigate={navigate} />

      <section className="sht-card sht-gm-cta" aria-label="Gelişim Merkezi">
        <div className="sht-gm-cta-main">
          <span className="sht-gm-cta-ico" aria-hidden="true">
            <Sparkles />
          </span>
          <div className="sht-gm-cta-copy">
            <h3>Detaylı Gelişim Merkezi</h3>
            <p>
              Haftalık gelişim karnen, deneme netlerin ve sana özel koçluk önerileri tek ekranda.
            </p>
          </div>
        </div>

        <div className="sht-gm-cta-chips" aria-label="Haftalık özet">
          <span>{weekLabel}</span>
          <span>{hasWeeklyData ? `${weekQuestions} soru` : 'Henüz kayıt yok'}</span>
          {hasWeeklyData && <span>{formatStudyMinutes(weekMinutes)} çalışma</span>}
          {weeklyAccuracyPct != null ? (
            <span>%{weeklyAccuracyPct} doğruluk</span>
          ) : hasWeeklyData ? (
            <span>Doğruluk: yeterli veri yok</span>
          ) : null}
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
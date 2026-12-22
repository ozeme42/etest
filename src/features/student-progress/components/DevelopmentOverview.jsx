import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Lightbulb,
  Minus,
  Repeat2,
  RotateCcw,
  Share2,
  Sparkles,
  Target,
  Timer,
  TrendingUp
} from 'lucide-react';
import { useStudentHomeData } from '../../student-home/hooks/useStudentHomeData';
import { formatStudyMinutes } from '../../../utils/studySessionStats';
import { getSubjectTheme } from '../../../config/subjectThemes';
import {
  MIN_ACCURACY_SAMPLE,
  MIN_PLAN_ADHERENCE_SAMPLE,
  MIN_SUBJECT_ACCURACY_SAMPLE
} from '../domain/developmentReport';
import ReportShareModal from './ReportShareModal';
import './DevelopmentOverview.css';

const MAX_WEEK_OFFSET = 12;

const WEEK_ARCHIVE_CHIPS = [
  { offset: 0, label: 'Bu hafta' },
  { offset: 1, label: 'Geçen hafta' },
  { offset: 2, label: '2 hafta önce' },
  { offset: 3, label: '3 hafta önce' }
];

function signed(n) {
  const num = Number(n) || 0;
  return `${num > 0 ? '+' : ''}${num}`;
}

function formatDeltaText(delta, kind, unit = '') {
  if (!delta) return null;
  if (delta.direction === 'same' || delta.diff === 0) return 'Değişim yok';
  if (kind === 'minutes') {
    const diff = Math.round(Number(delta.diff) || 0);
    const absText = formatStudyMinutes(Math.abs(diff));
    return `${diff > 0 ? '+' : '−'}${absText}`;
  }
  if (kind === 'point') {
    return `${signed(delta.diff)} puan`;
  }
  const suffix = unit ? ` ${unit}` : '';
  return `${signed(delta.diff)}${suffix}`;
}

function DeltaBadge({ delta, kind = 'count', unit = '' }) {
  const text = formatDeltaText(delta, kind, unit);
  if (!text) {
    return <span className="spg-dev-delta is-flat">Karşılaştırma yok</span>;
  }
  const direction = delta?.direction || 'same';
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
  return (
    <span className={`spg-dev-delta is-${direction}`}>
      <Icon aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

function KpiCard({
  tone,
  icon: Icon,
  label,
  value,
  valueClassName,
  suffix,
  delta,
  deltaKind,
  deltaUnit,
  previousText,
  hideDelta = false
}) {
  return (
    <article className={`spg-dev-kpi is-${tone}`}>
      <div className="spg-dev-kpi-head">
        <span className="spg-dev-kpi-ico" aria-hidden="true">
          <Icon />
        </span>
        <span>{label}</span>
      </div>
      <div className="spg-dev-kpi-value">
        <strong className={valueClassName}>{value}</strong>
        {suffix ? <em>{suffix}</em> : null}
      </div>
      <div className="spg-dev-kpi-foot">
        {!hideDelta ? <DeltaBadge delta={delta} kind={deltaKind} unit={deltaUnit} /> : null}
        {previousText ? <span className="spg-dev-kpi-prev">{previousText}</span> : null}
      </div>
    </article>
  );
}

function dimensionValueText(dim) {
  if (!dim) return '—';
  if (dim.score == null && dim.value == null) return '—';
  switch (dim.key) {
    case 'questions':
      return `${dim.value}/${dim.target} soru`;
    case 'time':
      return `${dim.value}/${dim.target} dk`;
    case 'accuracy':
      return dim.value != null ? `%${dim.value}` : '—';
    case 'exam':
      return dim.value != null ? `${dim.value} net` : '—';
    case 'rhythm':
      return `${dim.value}/${dim.target} gün`;
    case 'persistence':
      return dim.target > 0 ? `${dim.value}/${dim.target} doğru` : '—';
    case 'plan':
      return dim.value != null && dim.target != null ? `${dim.value}/${dim.target} görev` : '—';
    default:
      return dim.value != null ? String(dim.value) : '—';
  }
}

const REC_ICONS = {
  indigo: Lightbulb,
  emerald: Target,
  rose: AlertTriangle,
  amber: TrendingUp,
  violet: GraduationCap,
  sky: BookOpen
};

function subjectDeltaText(s) {
  if (!s) return '';
  const parts = [];
  if (s.questionDelta) parts.push(`${signed(s.questionDelta)} soru`);
  if (s.minuteDelta) parts.push(`${signed(s.minuteDelta)} dk`);
  if (s.accuracyDelta != null && s.accuracyDelta !== 0) {
    parts.push(`${signed(s.accuracyDelta)} puan`);
  }
  if (parts.length === 0) {
    if (
      s.prevQuestions === 0 &&
      s.prevMinutes === 0 &&
      (s.prevAccuracySample ?? 0) === 0
    ) {
      return 'Bu hafta ilk kayıt';
    }
    if (
      (s.accuracyPct == null || s.prevAccuracyPct == null) &&
      ((s.accuracySample ?? 0) > 0 || (s.prevAccuracySample ?? 0) > 0)
    ) {
      return 'Doğruluk için yeterli veri yok';
    }
    return 'Geçen haftayla aynı';
  }
  return `Önceki haftaya göre ${parts.join(' · ')}`;
}

function subjectDeltaDirection(s) {
  const total = (s?.questionDelta || 0) + (s?.minuteDelta || 0) + (s?.accuracyDelta || 0);
  if (total > 0) return 'up';
  if (total < 0) return 'down';
  return 'flat';
}

export default function DevelopmentOverview() {
  const navigate = useNavigate();
  const {
    selectedStudent,
    developmentReport,
    consistencyCalendar,
    buildDevelopmentReportForWeek,
    goalTrackingData,
    topicMastery,
    mistakeInsights
  } = useStudentHomeData({ includeUnifiedSubmissions: true });
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    setWeekOffset(0);
    setShowAllTopics(false);
    setIsShareOpen(false);
  }, [selectedStudent?.id]);

  const report = useMemo(() => {
    if (weekOffset === 0) return developmentReport;
    return buildDevelopmentReportForWeek(weekOffset);
  }, [weekOffset, developmentReport, buildDevelopmentReportForWeek]);

  if (!report) {
    return <div className="spg-fallback">Gelişim verileri hazırlanıyor...</div>;
  }

  const { metrics, previous, differences, daily, subjects, dimensions, recommendations } = report;
  const elapsedDays = report.elapsedDays || 7;
  const hasAnyWeeklyData = report.hasData;

  const planAdherence = report.planAdherence || null;
  const planHasDue = Boolean(planAdherence && planAdherence.dueTotal > 0);
  const planSufficient = Boolean(
    planHasDue &&
      planAdherence.dueTotal >= MIN_PLAN_ADHERENCE_SAMPLE &&
      planAdherence.duePct != null
  );
  const planPct = planSufficient ? planAdherence.duePct : null;
  const planInsufficient = planHasDue && !planSufficient;
  const planStatusKey = planAdherence?.status?.key || 'none';
  const planStatusLabel = report.isCurrentWeek
    ? planAdherence?.status?.label || 'Plan yok'
    : 'Arşiv haftası';
  const planDays = planAdherence?.days || [];
  const visualGoals = goalTrackingData?.visualGoals || [];
  const visualGoalCount = visualGoals.length;
  const completedGoalCount = visualGoals.filter((goal) => {
    const current = goal?.effectiveCurrent ?? goal?.current ?? 0;
    const target = Math.max(1, Number(goal?.target) || 1);
    return Number(current) >= target;
  }).length;
  const averageGoalPct =
    visualGoalCount > 0
      ? Math.round(
          visualGoals.reduce((sum, goal) => {
            const current = goal?.effectiveCurrent ?? goal?.current ?? 0;
            const target = Math.max(1, Number(goal?.target) || 1);
            return sum + Math.min(100, Math.max(0, (Number(current) / target) * 100));
          }, 0) / visualGoalCount
        )
      : 0;
  const routineGoalCount =
    (goalTrackingData?.monthly?.length || 0) +
    (goalTrackingData?.weekly?.length || 0) +
    (goalTrackingData?.daily?.length || 0);

  const maxQuestions = Math.max(1, ...daily.map((d) => d.questions || 0));
  const maxMinutes = Math.max(1, ...daily.map((d) => d.studyMinutes || 0));
  const bestDay = [...daily]
    .filter((d) => d.questions > 0 || d.studyMinutes > 0)
    .sort((a, b) => b.questions + b.studyMinutes / 2 - (a.questions + a.studyMinutes / 2))[0];

  const goPrevWeek = () => setWeekOffset((w) => Math.min(MAX_WEEK_OFFSET, w + 1));
  const goNextWeek = () => setWeekOffset((w) => Math.max(0, w - 1));

  const topics = topicMastery?.topics || [];
  const topicSummary = topicMastery?.summary || {
    total: 0,
    mastered: 0,
    developing: 0,
    weak: 0,
    starting: 0,
    needsReview: 0
  };
  const visibleTopics = showAllTopics ? topics : topics.slice(0, 6);
  const insights = mistakeInsights || {
    reasons: [],
    totalTagged: 0,
    topReason: null,
    reasonPctSufficient: false,
    reasonMinSample: 5,
    reasonRemainingForPct: 5,
    repeatWarnings: [],
    repeatWindowDays: 10,
    leitner: { tracked: 0, mastered: 0, verified: 0, dueCount: 0 },
    notebook: { total: 0, resolved: 0, open: 0 }
  };
  const hasMistakeData =
    insights.reasons.length > 0 ||
    insights.repeatWarnings.length > 0 ||
    insights.leitner.tracked > 0 ||
    insights.notebook.total > 0;

  const calendar = consistencyCalendar || null;
  const calendarSummary = calendar?.summary || null;

  return (
    <div className="spg-dev">
      {/* ---------- Haftalık Karne ---------- */}
      <section className="spg-dev-card spg-dev-report" aria-label="Haftalık gelişim karnesi">
        <div className="spg-dev-report-head">
          <div className="spg-dev-report-title">
            <span className="spg-dev-report-ico" aria-hidden="true">
              <CalendarRange />
            </span>
            <div>
              <h2>Haftalık Gelişim Karnesi</h2>
              <p>
                {report.range.label}
                {report.isCurrentWeek ? ' · Bu hafta' : ' · Arşiv'}
              </p>
            </div>
          </div>
          <div className="spg-dev-report-actions">
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="spg-dev-share-trigger"
              aria-label="Haftalık gelişim karneni paylaş"
              title="Karneni paylaş"
            >
              <Share2 aria-hidden="true" />
              <span>Paylaş</span>
            </button>
            <div className="spg-dev-weeknav" role="group" aria-label="Hafta gezinme">
              <button
                type="button"
                onClick={goPrevWeek}
                disabled={weekOffset >= MAX_WEEK_OFFSET}
                className="spg-dev-weeknav-btn"
                aria-label="Önceki hafta"
                title="Önceki hafta"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNextWeek}
                disabled={weekOffset === 0}
                className="spg-dev-weeknav-btn"
                aria-label="Sonraki hafta"
                title="Sonraki hafta"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="spg-dev-weekchips spg-chip-scroll" role="group" aria-label="Hafta arşivi">
          {WEEK_ARCHIVE_CHIPS.map((chip) => {
            const active = weekOffset === chip.offset;
            return (
              <button
                key={chip.offset}
                type="button"
                onClick={() => setWeekOffset(chip.offset)}
                className={`spg-dev-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
              >
                {chip.label}
              </button>
            );
          })}
          {weekOffset > 3 && (
            <span className="spg-dev-chip is-active is-static">
              {weekOffset} hafta önce
            </span>
          )}
        </div>

        <div className="spg-dev-kpi-grid">
          <KpiCard
            tone="indigo"
            icon={Target}
            label="Çözülen soru"
            value={metrics.questions}
            suffix="soru"
            delta={differences.questions}
            deltaKind="count"
            deltaUnit="soru"
            previousText={`Önceki: ${previous.questions}`}
          />
          <KpiCard
            tone="emerald"
            icon={Timer}
            label="Çalışma süresi"
            value={formatStudyMinutes(metrics.studyMinutes)}
            delta={differences.studyMinutes}
            deltaKind="minutes"
            previousText={`Önceki: ${formatStudyMinutes(previous.studyMinutes)}`}
          />
          <KpiCard
            tone="amber"
            icon={Flame}
            label="Aktif gün"
            value={metrics.activeDays}
            suffix={`/${elapsedDays} gün`}
            delta={differences.activeDays}
            deltaKind="count"
            deltaUnit="gün"
            previousText={`Önceki: ${previous.activeDays}`}
          />
          <KpiCard
            tone="sky"
            icon={TrendingUp}
            label="Doğruluk"
            value={metrics.accuracyPct != null ? `%${metrics.accuracyPct}` : 'Yeterli veri yok'}
            valueClassName={metrics.accuracyPct != null ? undefined : 'is-nodata'}
            delta={differences.accuracyPct}
            deltaKind="point"
            hideDelta={metrics.accuracyPct == null}
            previousText={
              metrics.accuracyPct == null
                ? `${metrics.accuracyRemaining ?? MIN_ACCURACY_SAMPLE} soru daha çöz`
                : previous.accuracyPct != null
                  ? `Önceki: %${previous.accuracyPct}`
                  : 'Önceki: yeterli veri yok'
            }
          />
          <KpiCard
            tone="violet"
            icon={GraduationCap}
            label="Deneme neti"
            value={metrics.examNetAvg != null ? metrics.examNetAvg : '—'}
            suffix={metrics.examNetAvg != null ? 'net ort.' : ''}
            delta={differences.examNetAvg}
            deltaKind="count"
            deltaUnit="net"
            previousText={
              previous.examNetAvg != null ? `Önceki: ${previous.examNetAvg}` : 'Önceki: —'
            }
          />
          <KpiCard
            tone="fuchsia"
            icon={BookOpen}
            label="Okuma"
            value={metrics.readingPages}
            suffix="sayfa"
            delta={differences.readingPages}
            deltaKind="count"
            deltaUnit="sayfa"
            previousText={`Önceki: ${previous.readingPages}`}
          />
          <KpiCard
            tone="lime"
            icon={RotateCcw}
            label="Çözülen hata"
            value={metrics.mistakesFixed ?? 0}
            suffix="tekrar"
            delta={differences.mistakesFixed}
            deltaKind="count"
            deltaUnit="doğru"
            previousText={`Önceki: ${previous.mistakesFixed ?? 0}`}
          />
          <KpiCard
            tone="rose"
            icon={Repeat2}
            label="Tekrarlanan hata"
            value={metrics.mistakesRepeated ?? 0}
            suffix="yanlış"
            hideDelta
            previousText={`Önceki: ${previous.mistakesRepeated ?? 0}`}
          />
        </div>

        {!hasAnyWeeklyData && (
          <div className="spg-dev-empty">
            <span className="spg-dev-empty-ico" aria-hidden="true">
              <Sparkles />
            </span>
            <div>
              <strong>Bu hafta henüz kayıt yok</strong>
              <p>
                Çalışma Odası’nda bir odak oturumu başlat, test çöz veya okuma ekle; karne otomatik
                dolmaya başlasın.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/student/study-room')}
              className="spg-dev-mini-btn"
            >
              <span>Başla</span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* ---------- Düzenlilik Takvimi (ısı haritası) ---------- */}
      {calendar && calendarSummary && (
        <section className="spg-dev-card spg-dev-heat-card" aria-label="Düzenlilik takvimi">
          <div className="spg-dev-card-head">
            <div className="spg-dev-card-title">
              <span className="spg-dev-card-ico is-emerald" aria-hidden="true">
                <CalendarRange />
              </span>
              <div>
                <h3>Düzenlilik Takvimi</h3>
                <p>
                  {calendar.rangeLabel} · günlük çalışma yoğunluğun
                </p>
              </div>
            </div>
            <span className="spg-dev-card-pill">
              {calendarSummary.activeDays}/{calendarSummary.trackedDays} gün
            </span>
          </div>

          <div className="spg-dev-heat-stats">
            <div className="spg-dev-heat-stat">
              <span>Aktif gün</span>
              <strong>
                {calendarSummary.activeDays}
                <em>/ {calendarSummary.trackedDays}</em>
              </strong>
            </div>
            <div className="spg-dev-heat-stat">
              <span>Güncel seri</span>
              <strong>
                {calendarSummary.currentStreak}
                <em>gün</em>
              </strong>
            </div>
            <div className="spg-dev-heat-stat">
              <span>En uzun seri</span>
              <strong>
                {calendarSummary.longestStreak}
                <em>gün</em>
              </strong>
            </div>
            <div className="spg-dev-heat-stat">
              <span>Toplam soru</span>
              <strong>{calendarSummary.totalQuestions}</strong>
            </div>
          </div>

          <div className="spg-dev-heat-scroll">
            <div
              className="spg-dev-heat-inner"
              style={{ '--heat-weeks': calendar.weeks }}
            >
              <div className="spg-dev-heat-months" aria-hidden="true">
                <span className="spg-dev-heat-month-spacer" />
                <div className="spg-dev-heat-month-grid">
                  {calendar.weekColumns.map((week) => (
                    <span key={week.index}>{week.monthLabel}</span>
                  ))}
                </div>
              </div>

              <div className="spg-dev-heat-body">
                <div className="spg-dev-heat-weekdays" aria-hidden="true">
                  {['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map((label, idx) => (
                    <span key={idx}>{label}</span>
                  ))}
                </div>
                <div
                  className="spg-dev-heat-grid"
                  role="img"
                  aria-label={`${calendar.rangeLabel} düzenlilik ısı haritası, ${calendarSummary.activeDays} aktif gün`}
                >
                  {calendar.days.map((day) => {
                    const parts = [];
                    if (day.questions > 0) parts.push(`${day.questions} soru`);
                    if (day.studyMinutes > 0) parts.push(formatStudyMinutes(day.studyMinutes));
                    if (day.readingPages > 0) parts.push(`${day.readingPages} sayfa`);
                    if (day.examCount > 0) parts.push(`${day.examCount} deneme`);
                    const repeatCount = day.mistakesFixed + day.mistakesRepeated;
                    if (repeatCount > 0) parts.push(`${repeatCount} tekrar`);
                    const label = `${day.dateLabel}${day.isToday ? ' (bugün)' : ''}: ${
                      parts.length > 0 ? parts.join(' · ') : 'kayıt yok'
                    }`;
                    return (
                      <span
                        key={day.ymd}
                        className={`spg-dev-heat-cell is-l${day.level}${
                          day.isToday ? ' is-today' : ''
                        }${day.isFuture ? ' is-future' : ''}`}
                        title={label}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="spg-dev-heat-foot">
            <span className="spg-dev-heat-note">
              {calendarSummary.currentStreak > 0 ? (
                <>
                  <Flame aria-hidden="true" />
                  {calendarSummary.currentStreak} günlük serin sürüyor
                </>
              ) : (
                <>
                  <Clock aria-hidden="true" />
                  Bugün küçük bir oturumla yeni seri başlat
                </>
              )}
            </span>
            <div className="spg-dev-heat-legend" aria-hidden="true">
              <span>Az</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <i key={level} className={`is-l${level}`} />
              ))}
              <span>Çok</span>
            </div>
          </div>
        </section>
      )}

      {/* ---------- 5 Boyut ---------- */}
      <section className="spg-dev-card" aria-label="Gelişim pusulası">
        <div className="spg-dev-card-head">
          <div className="spg-dev-card-title">
            <span className="spg-dev-card-ico is-indigo" aria-hidden="true">
              <Activity />
            </span>
            <div>
              <h3>Gelişim Pusulası</h3>
              <p>Haftanı {dimensions.length} boyutta değerlendir</p>
            </div>
          </div>
          <span className="spg-dev-card-pill">{dimensions.length} boyut</span>
        </div>

        <div className="spg-dev-dims">
          {dimensions.map((dim) => {
            const score = dim.score;
            const width = score != null ? Math.max(0, Math.min(100, score)) : 0;
            const accuracyNoData = dim.key === 'accuracy' && dim.insufficient;
            return (
              <div key={dim.key} className={`spg-dev-dim is-${dim.tone}`}>
                <div className="spg-dev-dim-top">
                  <span className="spg-dev-dim-dot" aria-hidden="true" />
                  <div className="spg-dev-dim-copy">
                    <strong>{dim.label}</strong>
                    <span>{dim.caption}</span>
                  </div>
                  <div className="spg-dev-dim-right">
                    <strong className={accuracyNoData ? 'is-nodata' : undefined}>
                      {accuracyNoData ? 'Yeterli veri yok' : dimensionValueText(dim)}
                    </strong>
                    {accuracyNoData ? null : score != null ? (
                      <span>%{score}</span>
                    ) : (
                      <span className={dim.insufficient ? 'is-nodata' : undefined}>
                        {dim.insufficient ? 'Yeterli veri yok' : 'veri yok'}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="spg-progress spg-dev-dim-bar"
                  role="progressbar"
                  aria-valuenow={score || 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${dim.label} gelişim puanı`}
                >
                  <span style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Hedefler & Plan Uyumu ---------- */}
      <section className="spg-dev-card" aria-label="Hedefler ve plan uyumu">
        <div className="spg-dev-card-head">
          <div className="spg-dev-card-title">
            <span className="spg-dev-card-ico is-violet" aria-hidden="true">
              <Target />
            </span>
            <div>
              <h3>Hedefler &amp; Plan Uyumu</h3>
              <p>Haftalık hedeflerin ve plan görevlerinin durumu</p>
            </div>
          </div>
          <span className="spg-dev-card-pill">
            {planHasDue
              ? planPct != null
                ? `Plan %${planPct}`
                : 'Yeterli veri yok'
              : visualGoalCount > 0
                ? `${visualGoalCount} hedef`
                : 'veri yok'}
          </span>
        </div>

        <div className="spg-dev-gp">
          <div className={`spg-dev-plan is-${planStatusKey}`}>
            <div className="spg-dev-plan-top">
              <div className="spg-dev-plan-score-wrap">
                <span className="spg-dev-eyebrow">Plan uyumu</span>
                <strong className={`spg-dev-plan-score${planHasDue && planPct == null ? ' is-nodata' : ''}`}>
                  {planPct != null ? `%${planPct}` : planHasDue ? 'Yeterli veri yok' : '—'}
                </strong>
                <span className="spg-dev-plan-note">
                  {!report.isCurrentWeek
                    ? 'Plan verisi yalnız bu hafta için hesaplanır.'
                    : planAdherence?.hasPlan
                      ? planHasDue
                        ? `Zamanı gelen ${planAdherence.dueTotal} görevden ${planAdherence.dueCompleted} tanesi tamamlandı.`
                        : `Bu hafta ${planAdherence.total} görev planlandı.`
                      : 'Bu hafta plan görevi yok. Planına görev ekleyince uyumun burada ölçülür.'}
                </span>
              </div>
              <span className={`spg-dev-plan-status is-${planStatusKey}`}>{planStatusLabel}</span>
            </div>

            {planPct != null ? (
              <div
                className="spg-progress spg-dev-plan-bar"
                role="progressbar"
                aria-valuenow={planPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Haftalık plan uyumu"
              >
                <span style={{ width: `${Math.max(0, Math.min(100, planPct))}%` }} />
              </div>
            ) : planInsufficient ? (
              <p className="spg-dev-plan-nodata">
                <strong>Yeterli veri yok</strong> · Oran için en az {MIN_PLAN_ADHERENCE_SAMPLE}{' '}
                zamanı gelen görev gerekli.
              </p>
            ) : null}

            {planHasDue && (
              <div className="spg-dev-plan-metrics">
                <div className="spg-dev-plan-metric">
                  <span className="is-indigo" aria-hidden="true">
                    <CheckCircle2 />
                  </span>
                  <strong>
                    {planAdherence.dueCompleted}/{planAdherence.dueTotal}
                  </strong>
                  <em>Tamamlanan</em>
                </div>
                <div className="spg-dev-plan-metric">
                  <span className="is-sky" aria-hidden="true">
                    <Clock />
                  </span>
                  <strong>{planAdherence.remaining}</strong>
                  <em>Kalan</em>
                </div>
                <div className={`spg-dev-plan-metric${planAdherence.overdue > 0 ? ' is-warn' : ''}`}>
                  <span className="is-rose" aria-hidden="true">
                    <AlertTriangle />
                  </span>
                  <strong>{planAdherence.overdue}</strong>
                  <em>Geciken</em>
                </div>
                <div className="spg-dev-plan-metric">
                  <span className="is-amber" aria-hidden="true">
                    <Flame />
                  </span>
                  <strong>
                    {planAdherence.todayTotal > 0
                      ? `${planAdherence.todayCompleted}/${planAdherence.todayTotal}`
                      : '—'}
                  </strong>
                  <em>Bugün</em>
                </div>
              </div>
            )}

            {planAdherence?.hasPlan && planDays.length > 0 && (
              <div className="spg-dev-plan-days" aria-label="Günlük plan dağılımı">
                {planDays.map((day) => {
                  const active = Number(day.total) > 0;
                  const pct = day.pct != null ? Math.max(0, Math.min(100, day.pct)) : 0;
                  return (
                    <div
                      key={day.key || day.label}
                      className={`spg-dev-plan-day is-${day.statusKey || 'empty'}${day.isToday ? ' is-today' : ''}`}
                      title={`${day.dayName || day.label}: ${
                        active ? `${day.completed}/${day.total} görev tamamlandı` : 'görev yok'
                      }`}
                    >
                      <span className="spg-dev-plan-day-count">
                        {active ? `${day.completed}/${day.total}` : '·'}
                      </span>
                      <span className="spg-dev-plan-day-track" aria-hidden="true">
                        <span style={{ height: `${active ? Math.max(10, pct) : 4}%` }} />
                      </span>
                      <span className="spg-dev-plan-day-label">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="spg-dev-goals">
            <span className="spg-dev-eyebrow">Hedeflerin</span>
            {visualGoalCount > 0 ? (
              <button
                type="button"
                onClick={() => navigate('/student/goals')}
                className="spg-dev-goal-summary"
                aria-label="Hedef özetini hedef merkezinde aç"
              >
                <span
                  className="spg-dev-goal-summary-ring"
                  style={{ '--goal-pct': averageGoalPct }}
                  aria-hidden="true"
                >
                  <span>%{averageGoalPct}</span>
                </span>
                <span className="spg-dev-goal-summary-copy">
                  <strong>
                    {completedGoalCount}/{visualGoalCount} hedef tamamlandı
                  </strong>
                  <span>Ortalama ilerleme %{averageGoalPct}</span>
                </span>
                <ChevronRight className="spg-dev-goal-summary-arrow" aria-hidden="true" />
              </button>
            ) : routineGoalCount > 0 ? (
              <button
                type="button"
                onClick={() => navigate('/student/goals')}
                className="spg-dev-goal-summary"
                aria-label="Rutin hedeflerini hedef merkezinde aç"
              >
                <span className="spg-dev-goal-summary-copy">
                  <strong>{routineGoalCount} rutin/metin hedefin var</strong>
                  <span>Hedef Merkezi'nden takip et</span>
                </span>
                <ChevronRight className="spg-dev-goal-summary-arrow" aria-hidden="true" />
              </button>
            ) : (
              <div className="spg-dev-plan-empty">
                <p>Henüz sayısal hedefin yok. Hedef merkezinden haftalık soru veya süre hedefi ekleyebilirsin.</p>
              </div>
            )}
            {visualGoalCount > 0 && routineGoalCount > 0 && (
              <span className="spg-dev-goal-more">
                Ayrıca {routineGoalCount} rutin/metin hedef Hedef Merkezi'nde
              </span>
            )}
          </div>
        </div>

        <div className="spg-dev-card-foot">
          <button
            type="button"
            onClick={() => navigate('/student/goals')}
            className="spg-dev-ghost-btn"
          >
            Hedef merkezi
          </button>
          <button
            type="button"
            onClick={() => navigate('/student-v2')}
            className="spg-dev-mini-btn"
          >
            <span>Planı aç</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="spg-dev-grid">
        {/* ---------- Haftalık Ritim ---------- */}
        <section className="spg-dev-card" aria-label="Haftalık soru ve odak ritmi">
          <div className="spg-dev-card-head">
            <div className="spg-dev-card-title">
              <span className="spg-dev-card-ico is-emerald" aria-hidden="true">
                <BarChart3 />
              </span>
              <div>
                <h3>Haftalık Ritim</h3>
                <p>Gün gün soru ve çalışma süresi</p>
              </div>
            </div>
            <div className="spg-dev-legend" aria-hidden="true">
              <span className="is-q">Soru</span>
              <span className="is-m">Çalışma</span>
            </div>
          </div>

          <div className="spg-dev-chart" role="img" aria-label="Haftalık günlük soru ve çalışma grafiği">
            {daily.map((day) => {
              const qH = day.questions > 0 ? Math.max(8, Math.round((day.questions / maxQuestions) * 100)) : 2;
              const mH =
                day.studyMinutes > 0
                  ? Math.max(8, Math.round((day.studyMinutes / maxMinutes) * 100))
                  : 2;
              return (
                <div
                  key={day.ymd}
                  className={`spg-dev-day${day.isToday ? ' is-today' : ''}${
                    day.isFuture ? ' is-future' : ''
                  }`}
                  title={`${day.dayName} ${day.dateLabel}: ${day.questions} soru · ${day.studyMinutes} dk çalışma`}
                >
                  <span className="spg-dev-day-value">
                    {day.questions > 0 ? day.questions : day.studyMinutes > 0 ? `${day.studyMinutes}dk` : '·'}
                  </span>
                  <div className="spg-dev-day-bars">
                    <span className="spg-dev-bar is-q" style={{ height: `${qH}%` }} />
                    <span className="spg-dev-bar is-m" style={{ height: `${mH}%` }} />
                  </div>
                  <span className="spg-dev-day-name">{day.dayKey}</span>
                  <span className="spg-dev-day-date">{day.dateLabel}</span>
                </div>
              );
            })}
          </div>

          <div className="spg-dev-chart-foot">
            {bestDay ? (
              <span>
                <Flame aria-hidden="true" />
                En verimli gün: <b>{bestDay.dayName}</b> ({bestDay.questions} soru ·{' '}
                {bestDay.studyMinutes} dk)
              </span>
            ) : (
              <span>
                <Clock aria-hidden="true" />
                Bu hafta için günlük veri henüz oluşmadı.
              </span>
            )}
          </div>
        </section>

        {/* ---------- Ders Gelişimi ---------- */}
        <section className="spg-dev-card" aria-label="Ders gelişimi">
          <div className="spg-dev-card-head">
            <div className="spg-dev-card-title">
              <span className="spg-dev-card-ico is-sky" aria-hidden="true">
                <BookOpen />
              </span>
              <div>
                <h3>Ders Gelişimi</h3>
                <p>Derslere göre soru, süre ve doğruluk değişimi</p>
              </div>
            </div>
            {subjects.length > 0 && (
              <span className="spg-dev-card-pill">{subjects.length} ders</span>
            )}
          </div>

          {subjects.length === 0 ? (
            <div className="spg-dev-inline-empty">
              <span aria-hidden="true">
                <BookOpen />
              </span>
              <p>
                Bu hafta ders verisi oluşmadı. Bir test çözerek veya Çalışma Odası’nda ders seçerek
                başlayabilirsin.
              </p>
            </div>
          ) : (
            <div className="spg-dev-subjects">
              {subjects.slice(0, 6).map((s, idx) => {
                const theme = getSubjectTheme(s.subject, idx);
                const accent = theme?.accent || theme?.color || '#6366f1';
                const gradient =
                  theme?.gradient || `linear-gradient(135deg, ${accent}, ${theme?.color || accent})`;
                const SubjectIcon = theme?.icon || BookOpen;
                const dir = subjectDeltaDirection(s);
                const acc = s.accuracyPct;
                return (
                  <article
                    key={s.subject}
                    className="spg-dev-subj"
                    style={{ '--dev-subj': accent, '--dev-subj-grad': gradient }}
                  >
                    <div className="spg-dev-subj-top">
                      <div className="spg-dev-subj-id">
                        <span className="spg-dev-subj-ico" aria-hidden="true">
                          <SubjectIcon />
                        </span>
                        <div>
                          <strong>{s.subject}</strong>
                          <span>
                            {s.questions} soru · {formatStudyMinutes(s.minutes)}
                          </span>
                        </div>
                      </div>
                      <span className={`spg-dev-subj-acc${acc == null ? ' is-nodata' : ''}`}>
                        {acc != null ? `%${acc}` : 'Yeterli veri yok'}
                      </span>
                    </div>
                    <div className="spg-dev-subj-bottom">
                      {acc != null ? (
                        <div
                          className="spg-progress spg-dev-subj-bar"
                          role="progressbar"
                          aria-valuenow={acc}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${s.subject} doğruluk oranı`}
                        >
                          <span style={{ width: `${acc}%` }} />
                        </div>
                      ) : (
                        <span className="spg-dev-subj-hint">
                          Doğruluk için en az {MIN_SUBJECT_ACCURACY_SAMPLE} soru gerekli
                        </span>
                      )}
                      <span className={`spg-dev-subj-delta is-${dir}`}>{subjectDeltaText(s)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="spg-dev-grid">
        {/* ---------- Hata Analizi ---------- */}
        <section className="spg-dev-card" aria-label="Hata analizi">
          <div className="spg-dev-card-head">
            <div className="spg-dev-card-title">
              <span className="spg-dev-card-ico is-rose" aria-hidden="true">
                <AlertCircle />
              </span>
              <div>
                <h3>Hata Analizi</h3>
                <p>Yanlışlarının nedeni, tekrarı ve çözümü</p>
              </div>
            </div>
            <span className="spg-dev-card-pill">
              {insights.totalTagged > 0 ? `${insights.totalTagged} işaretli` : 'veri yok'}
            </span>
          </div>

          {!hasMistakeData ? (
            <div className="spg-dev-inline-empty">
              <span aria-hidden="true">
                <AlertCircle />
              </span>
              <p>
                Test çözümünde yanlışlarına neden etiketi seç ya da Hata Defteri’ne soru ekle;
                burada hata nedenlerin ve tekrar uyarıların görünecek.
              </p>
            </div>
          ) : (
            <>
              {insights.reasons.length > 0 && (
                <div className="spg-dev-reasons">
                  <div className="spg-dev-reason-summary">
                    <span>En sık hata nedeni</span>
                    <strong>{insights.topReason?.label}</strong>
                    <em className={insights.topReason?.pct == null ? 'is-nodata' : undefined}>
                      {insights.topReason?.pct != null
                        ? `%${insights.topReason.pct}`
                        : 'Yeterli veri yok'}
                    </em>
                  </div>
                  <div className="spg-dev-reason-list">
                    {insights.reasons.map((reason) => (
                      <div key={reason.key} className={`spg-dev-reason is-${reason.tone}`}>
                        <div className="spg-dev-reason-top">
                          <span className="spg-dev-reason-label">{reason.label}</span>
                          <span className="spg-dev-reason-count">
                            {reason.count} soru{reason.pct != null ? ` · %${reason.pct}` : ''}
                          </span>
                        </div>
                        {reason.pct != null ? (
                          <div
                            className="spg-progress spg-dev-reason-bar"
                            role="progressbar"
                            aria-valuenow={reason.pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${reason.label} oranı`}
                          >
                            <span style={{ width: `${Math.max(4, reason.pct)}%` }} />
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {!insights.reasonPctSufficient && (
                    <p className="spg-dev-reason-hint">
                      <strong>Yeterli veri yok</strong> · Oranlar için en az{' '}
                      {insights.reasonMinSample ?? 5} etiket gerekli
                      {insights.reasonRemainingForPct > 0
                        ? ` (${insights.reasonRemainingForPct} etiket daha).`
                        : '.'}
                    </p>
                  )}
                </div>
              )}

              {insights.repeatWarnings.length > 0 && (
                <div className="spg-dev-repeats">
                  <div className="spg-dev-repeats-head">
                    <AlertTriangle aria-hidden="true" />
                    <span>Son {insights.repeatWindowDays} günde tekrar eden hatalar</span>
                  </div>
                  <div className="spg-dev-repeat-list">
                    {insights.repeatWarnings.slice(0, 3).map((w) => (
                      <div key={w.key} className="spg-dev-repeat">
                        <div>
                          <strong>{w.title}</strong>
                          <span>
                            Son {insights.repeatWindowDays} günde {w.wrongCount} yanlış
                            {w.testCount > 1 ? ` · ${w.testCount} test` : ''}
                          </span>
                        </div>
                        <em>{w.wrongCount}×</em>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {insights.leitner.tracked > 0 && (
                <div className="spg-dev-leitner">
                  <div className="spg-dev-leitner-item">
                    <RotateCcw aria-hidden="true" />
                    <div>
                      <strong>{insights.leitner.verified}</strong>
                      <span>tekrar doğru çözüldü</span>
                    </div>
                  </div>
                  <div className="spg-dev-leitner-item">
                    <CheckCircle2 aria-hidden="true" />
                    <div>
                      <strong>{insights.leitner.mastered}</strong>
                      <span>ustalığa ulaştı</span>
                    </div>
                  </div>
                  <div className="spg-dev-leitner-item is-warn">
                    <Clock aria-hidden="true" />
                    <div>
                      <strong>{insights.leitner.dueCount}</strong>
                      <span>tekrar zamanı</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="spg-dev-card-foot">
                <button
                  type="button"
                  onClick={() => navigate('/wrong-answers')}
                  className="spg-dev-mini-btn is-rose"
                >
                  <span>Hata Defteri’ni aç</span>
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </section>

        {/* ---------- Konu Ustalık Haritası ---------- */}
        <section className="spg-dev-card" aria-label="Konu ustalık haritası">
          <div className="spg-dev-card-head">
            <div className="spg-dev-card-title">
              <span className="spg-dev-card-ico is-indigo" aria-hidden="true">
                <Layers />
              </span>
              <div>
                <h3>Konu Ustalık Haritası</h3>
                <p>Konu bazlı doğruluk, son çalışma ve tekrar zamanı</p>
              </div>
            </div>
            {topicSummary.total > 0 && (
              <span className="spg-dev-card-pill">{topicSummary.total} konu</span>
            )}
          </div>

          {topics.length === 0 ? (
            <div className="spg-dev-inline-empty">
              <span aria-hidden="true">
                <Layers />
              </span>
              <p>
                Konu bilgisi olan bir test çözünce konuların ustalık seviyesi burada listelenir.
              </p>
            </div>
          ) : (
            <>
              <div className="spg-dev-mastery-legend">
                <span className="is-weak">
                  Zayıf <b>{topicSummary.weak}</b>
                </span>
                <span className="is-developing">
                  Gelişiyor <b>{topicSummary.developing}</b>
                </span>
                <span className="is-starting">
                  Başlangıç <b>{topicSummary.starting}</b>
                </span>
                <span className="is-mastered">
                  Ustalık <b>{topicSummary.mastered}</b>
                </span>
                <span className="is-review">
                  Tekrar zamanı <b>{topicSummary.needsReview}</b>
                </span>
              </div>

              <div className="spg-dev-topics">
                {visibleTopics.map((t) => (
                  <article key={t.key} className={`spg-dev-topic is-${t.tone}`}>
                    <div className="spg-dev-topic-top">
                      <div className="spg-dev-topic-id">
                        <span className="spg-dev-topic-subj">{t.subject}</span>
                        <strong>{t.topic}</strong>
                      </div>
                      <span className={`spg-dev-topic-level is-${t.tone}`}>{t.levelLabel}</span>
                    </div>
                    <div className="spg-dev-topic-meta">
                      <span>
                        {t.solved} soru · Son: {t.lastStudiedLabel}
                      </span>
                      {t.needsReview ? <em className="is-review">Tekrar zamanı</em> : null}
                    </div>
                    {t.accuracyPct != null ? (
                      <div className="spg-dev-topic-bar-row">
                        <div
                          className="spg-progress spg-dev-topic-bar"
                          role="progressbar"
                          aria-valuenow={t.accuracyPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${t.topic} doğruluk oranı`}
                        >
                          <span style={{ width: `${t.accuracyPct}%` }} />
                        </div>
                        <strong className="spg-dev-topic-acc">%{t.accuracyPct}</strong>
                      </div>
                    ) : (
                      <p className="spg-dev-topic-hint">
                        <span className="spg-dev-nodata-chip">Yeterli veri yok</span>{' '}
                        {t.remainingForEval} soru daha çözünce doğruluk yüzdesi anlamlı olacak.
                      </p>
                    )}
                  </article>
                ))}
              </div>

              {topics.length > 6 && (
                <div className="spg-dev-card-foot">
                  <button
                    type="button"
                    onClick={() => setShowAllTopics((v) => !v)}
                    className="spg-dev-ghost-btn"
                  >
                    {showAllTopics ? 'Daha az göster' : `Tümünü göster (${topics.length})`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* ---------- Öneriler ---------- */}
      <section className="spg-dev-card" aria-label="Haftalık öneriler">
        <div className="spg-dev-card-head">
          <div className="spg-dev-card-title">
            <span className="spg-dev-card-ico is-amber" aria-hidden="true">
              <Lightbulb />
            </span>
            <div>
              <h3>Bu Hafta İçin Öneriler</h3>
              <p>Verilerine göre 2–3 odak adımı</p>
            </div>
          </div>
        </div>

        <div className="spg-dev-recs">
          {recommendations.map((rec) => {
            const Icon = REC_ICONS[rec.tone] || Lightbulb;
            return (
              <article key={rec.id} className={`spg-dev-rec is-${rec.tone}`}>
                <span className="spg-dev-rec-ico" aria-hidden="true">
                  <Icon />
                </span>
                <div className="spg-dev-rec-copy">
                  <strong>{rec.title}</strong>
                  <p>{rec.text}</p>
                  <button
                    type="button"
                    onClick={() => navigate(rec.actionPath)}
                    className="spg-dev-mini-btn"
                  >
                    <span>{rec.actionLabel}</span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ---------- Kısayollar ---------- */}
      <section className="spg-dev-card" aria-label="Hızlı erişim">
        <div className="spg-dev-card-head">
          <div className="spg-dev-card-title">
            <span className="spg-dev-card-ico is-violet" aria-hidden="true">
              <Sparkles />
            </span>
            <div>
              <h3>Hızlı Erişim</h3>
              <p>Kayıt eklemek veya detaya inmek için</p>
            </div>
          </div>
        </div>
        <div className="spg-dev-shortcuts">
          <button type="button" onClick={() => navigate('/student/study-room')} className="spg-dev-shortcut is-indigo">
            <span aria-hidden="true">
              <Timer />
            </span>
            <strong>Çalışma Odası</strong>
            <em>Odak oturumu başlat</em>
          </button>
          <button
            type="button"
            onClick={() => navigate('/student-results')}
            className="spg-dev-shortcut is-sky"
          >
            <span aria-hidden="true">
              <Award />
            </span>
            <strong>Test Sonuçlarım</strong>
            <em>Tüm çözümler</em>
          </button>
          <button
            type="button"
            onClick={() => navigate('/student/exams')}
            className="spg-dev-shortcut is-amber"
          >
            <span aria-hidden="true">
              <CircleCheck />
            </span>
            <strong>Denemelerim</strong>
            <em>Net ve karne</em>
          </button>
          <button
            type="button"
            onClick={() => navigate('/wrong-answers')}
            className="spg-dev-shortcut is-rose"
          >
            <span aria-hidden="true">
              <AlertTriangle />
            </span>
            <strong>Hata Defteri</strong>
            <em>Yanlış &amp; boşlar</em>
          </button>
        </div>
      </section>

      {isShareOpen && (
        <ReportShareModal
          report={report}
          studentName={selectedStudent?.name || ''}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}

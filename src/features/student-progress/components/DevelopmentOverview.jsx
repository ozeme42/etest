import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Flame,
  GraduationCap,
  Lightbulb,
  Minus,
  Sparkles,
  Target,
  Timer,
  TrendingUp
} from 'lucide-react';
import { useStudentHomeData } from '../../student-home/hooks/useStudentHomeData';
import { formatStudyMinutes } from '../../../utils/studySessionStats';
import { getSubjectTheme } from '../../../config/subjectThemes';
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

function KpiCard({ tone, icon: Icon, label, value, suffix, delta, deltaKind, deltaUnit, previousText }) {
  return (
    <article className={`spg-dev-kpi is-${tone}`}>
      <div className="spg-dev-kpi-head">
        <span className="spg-dev-kpi-ico" aria-hidden="true">
          <Icon />
        </span>
        <span>{label}</span>
      </div>
      <div className="spg-dev-kpi-value">
        <strong>{value}</strong>
        {suffix ? <em>{suffix}</em> : null}
      </div>
      <div className="spg-dev-kpi-foot">
        <DeltaBadge delta={delta} kind={deltaKind} unit={deltaUnit} />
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
    if (s.prevQuestions === 0 && s.prevMinutes === 0 && s.prevAccuracyPct == null) {
      return 'Bu hafta ilk kayıt';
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
    buildDevelopmentReportForWeek
  } = useStudentHomeData();
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    setWeekOffset(0);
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

  const maxQuestions = Math.max(1, ...daily.map((d) => d.questions || 0));
  const maxMinutes = Math.max(1, ...daily.map((d) => d.studyMinutes || 0));
  const bestDay = [...daily]
    .filter((d) => d.questions > 0 || d.studyMinutes > 0)
    .sort((a, b) => b.questions + b.studyMinutes / 2 - (a.questions + a.studyMinutes / 2))[0];

  const goPrevWeek = () => setWeekOffset((w) => Math.min(MAX_WEEK_OFFSET, w + 1));
  const goNextWeek = () => setWeekOffset((w) => Math.max(0, w - 1));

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
            value={metrics.accuracyPct != null ? `%${metrics.accuracyPct}` : '—'}
            delta={differences.accuracyPct}
            deltaKind="point"
            previousText={
              previous.accuracyPct != null ? `Önceki: %${previous.accuracyPct}` : 'Önceki: —'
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

      {/* ---------- 5 Boyut ---------- */}
      <section className="spg-dev-card" aria-label="Gelişim pusulası">
        <div className="spg-dev-card-head">
          <div className="spg-dev-card-title">
            <span className="spg-dev-card-ico is-indigo" aria-hidden="true">
              <Activity />
            </span>
            <div>
              <h3>Gelişim Pusulası</h3>
              <p>Haftanı 5 boyutta değerlendir</p>
            </div>
          </div>
          <span className="spg-dev-card-pill">5 boyut</span>
        </div>

        <div className="spg-dev-dims">
          {dimensions.map((dim) => {
            const score = dim.score;
            const width = score != null ? Math.max(0, Math.min(100, score)) : 0;
            return (
              <div key={dim.key} className={`spg-dev-dim is-${dim.tone}`}>
                <div className="spg-dev-dim-top">
                  <span className="spg-dev-dim-dot" aria-hidden="true" />
                  <div className="spg-dev-dim-copy">
                    <strong>{dim.label}</strong>
                    <span>{dim.caption}</span>
                  </div>
                  <div className="spg-dev-dim-right">
                    <strong>{dimensionValueText(dim)}</strong>
                    <span>{score != null ? `%${score}` : 'veri yok'}</span>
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
                      <span className="spg-dev-subj-acc">
                        {acc != null ? `%${acc}` : '—'}
                      </span>
                    </div>
                    <div className="spg-dev-subj-bottom">
                      <div
                        className="spg-progress spg-dev-subj-bar"
                        role="progressbar"
                        aria-valuenow={acc || 0}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${s.subject} doğruluk oranı`}
                      >
                        <span style={{ width: `${acc || 0}%` }} />
                      </div>
                      <span className={`spg-dev-subj-delta is-${dir}`}>{subjectDeltaText(s)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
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
            onClick={() => navigate('/student/gelisim?tab=sonuclar')}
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
            onClick={() => navigate('/student/gelisim?tab=denemeler')}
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
    </div>
  );
}

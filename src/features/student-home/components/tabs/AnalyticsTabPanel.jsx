import React from 'react';
import {
  Target,
  Award,
  Flame,
  Trophy,
  Plus,
  ChevronRight,
  Eye,
  TrendingUp,
  BarChart3,
  AlertTriangle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { getSubjectTheme } from '../../../../config/subjectThemes';

function buildSubjectStyle(theme, fallbackColor = '#6366f1') {
  return {
    '--subj-accent': theme?.accent || theme?.color || fallbackColor,
    '--subj-gradient': theme?.gradient || `linear-gradient(135deg, ${theme?.accent || fallbackColor}, ${theme?.color || fallbackColor})`,
    '--subj-badge-bg': theme?.badgeBg || 'rgba(99, 102, 241, 0.14)',
    '--subj-badge-text': theme?.text || theme?.color || '#4338ca',
    '--subj-dark-bg': theme?.darkBg || 'rgba(99, 102, 241, 0.16)'
  };
}

/**
 * Compact premium Arena ve Analiz sekmesi.
 */
export default function AnalyticsTabPanel({
  overallSuccessRate = 0,
  solvedQuestionsStats = {},
  streakDays = 0,
  streakMultiplier = 1,
  levelInfo = {},
  totalQuestionsSolved = 0,
  totalCorrect = 0,
  totalWrong = 0,
  unlockedBadges = [],
  last7DaysChart = [],
  subjectPerformance = [],
  goalTrackingData = {},
  recentSolvedTests = [],
  onReviewRecentTest,
  onUpdateGoalProgress,
  onOpenAddGoal,
  onEditGoal,
  onOpenGamificationModal,
  onOpenManualModal
}) {
  const navigate = useNavigate();

  const recentList = recentSolvedTests.slice(0, 6);
  const badgePreview = unlockedBadges.slice(0, 4);

  return (
    <div className="sht-panel sht-analytics">
      <section className="sht-kpi-grid" aria-label="Genel istatistikler">
        <div className="sht-kpi is-indigo">
          <div className="sht-kpi-head">
            <span className="sht-ico is-indigo" aria-hidden="true">
              <Target />
            </span>
            <span>Toplam soru</span>
          </div>
          <div className="sht-kpi-value">
            <strong>{totalQuestionsSolved.toLocaleString('tr-TR')}</strong>
            <span className="sht-mini-pill is-emerald">+{solvedQuestionsStats.today || 0} bugün</span>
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
            <span className="sht-kpi-sub">{totalCorrect} D · {totalWrong} Y</span>
          </div>
        </div>

        <div className="sht-kpi is-amber">
          <div className="sht-kpi-head">
            <span className="sht-ico is-amber" aria-hidden="true">
              <Flame />
            </span>
            <span>Çalışma serisi</span>
          </div>
          <div className="sht-kpi-value">
            <strong>{streakDays} gün</strong>
            <span className="sht-mini-pill is-amber">
              {streakDays > 0 ? `${streakMultiplier}x XP` : 'Seri başlamadı'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGamificationModal}
          className="sht-kpi is-fuchsia is-clickable"
        >
          <div className="sht-kpi-head">
            <span className="sht-ico is-fuchsia" aria-hidden="true">
              <Trophy />
            </span>
            <span>Seviye {levelInfo.level || 1} · {levelInfo.title || 'Acemi'}</span>
          </div>
          <div className="sht-kpi-value">
            <strong>{(levelInfo.totalXp || 0).toLocaleString('tr-TR')} XP</strong>
            <span className="sht-mini-pill is-fuchsia">{unlockedBadges.length} rozet</span>
          </div>
        </button>
      </section>

      <div className="sht-analytics-layout">
        <div className="sht-analytics-main">
          <section className="sht-card sht-chart-card" aria-label="Son 7 gün soru temposu">
            <div className="sht-card-head">
              <div className="sht-card-title">
                <span className="sht-ico is-indigo" aria-hidden="true">
                  <BarChart3 />
                </span>
                <div>
                  <h3>Son 7 gün soru tempon</h3>
                  <p>
                    Bu hafta: {solvedQuestionsStats.thisWeek || 0} soru · Bu ay: {solvedQuestionsStats.thisMonth || 0} soru
                  </p>
                </div>
              </div>
              {onOpenManualModal && (
                <button
                  type="button"
                  onClick={onOpenManualModal}
                  className="sht-inline-btn is-indigo"
                >
                  <Plus aria-hidden="true" />
                  <span>Manuel sonuç ekle</span>
                </button>
              )}
            </div>

            <div className="sht-chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7DaysChart} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid rgba(148,163,184,0.2)',
                      background: 'rgba(15, 23, 42, 0.94)',
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 500
                    }}
                    labelStyle={{
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 800
                    }}
                    itemStyle={{
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                    formatter={(value) => [`${value} soru`, 'Çözülen']}
                  />
                  <Bar dataKey="questions" radius={[6, 6, 2, 2]} maxBarSize={36}>
                    {last7DaysChart.map((entry) => (
                      <Cell
                        key={entry.ymd}
                        fill={entry.isToday ? '#8b5cf6' : entry.questions > 0 ? '#6366f1' : 'rgba(148, 163, 184, 0.25)'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="sht-card sht-subjects-card" aria-label="Derslerin başarı yetkinliği">
            <div className="sht-card-head">
              <div className="sht-card-title">
                <span className="sht-ico is-emerald" aria-hidden="true">
                  <TrendingUp />
                </span>
                <div>
                  <h3>Derslerin başarı yetkinliği</h3>
                  <p>Ders bazlı doğruluk oranların</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/wrong-answers')}
                className="sht-inline-btn is-rose"
              >
                <AlertTriangle aria-hidden="true" />
                <span>Yanlış defteri</span>
              </button>
            </div>

            {subjectPerformance.length === 0 ? (
              <div className="sht-empty is-compact">
                <span className="sht-empty-ico is-emerald" aria-hidden="true">
                  <TrendingUp />
                </span>
                <p className="sht-empty-text">
                  Test çözdükçe ders bazlı başarı yetkinliğin burada listelenecek.
                </p>
              </div>
            ) : (
              <div className="sht-subject-list">
                {subjectPerformance.map((item, idx) => {
                  const theme = getSubjectTheme(item.subject, idx);
                  const SubjectIcon = theme.icon || TrendingUp;
                  const levelLabel =
                    item.total === 0
                      ? 'Veri yok'
                      : item.accuracyPct >= 80
                      ? 'İyi düzey'
                      : item.accuracyPct >= 50
                      ? 'Gelişiyor'
                      : 'Tekrar gerekli';
                  const levelTone =
                    item.total === 0
                      ? 'is-none'
                      : item.accuracyPct >= 80
                      ? 'is-good'
                      : item.accuracyPct >= 50
                      ? 'is-mid'
                      : 'is-low';

                  return (
                    <article
                      key={item.subject}
                      className="sht-subject-row"
                      style={buildSubjectStyle(theme, '#6366f1')}
                    >
                      <div className="sht-subject-row-top">
                        <div className="sht-subject-id">
                          <span
                            className="sht-badge-ico"
                            aria-hidden="true"
                            style={{ background: theme.gradient || theme.accent || '#6366f1' }}
                          >
                            <SubjectIcon />
                          </span>
                          <div className="sht-subject-name-wrap">
                            <h4>{item.subject}</h4>
                            <p>{item.correct} doğru · {item.wrong} yanlış ({item.total} soru)</p>
                          </div>
                        </div>
                        <div className="sht-subject-metrics">
                          <span className={`sht-status-pill ${levelTone}`}>{levelLabel}</span>
                          <strong>%{item.accuracyPct}</strong>
                        </div>
                      </div>
                      <div
                        className="sht-progress is-subject"
                        role="progressbar"
                        aria-valuenow={item.accuracyPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${item.subject} başarı oranı`}
                      >
                        <span
                          style={{
                            width: `${item.accuracyPct > 0 ? Math.max(6, item.accuracyPct) : 0}%`,
                            background: theme.gradient || theme.accent || '#6366f1'
                          }}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="sht-analytics-side">
          <section className="sht-card sht-goals-card" aria-label="Hedeflerim">
            <div className="sht-card-head">
              <div className="sht-card-title">
                <span className="sht-ico is-emerald" aria-hidden="true">
                  <Target />
                </span>
                <div>
                  <h3>Hedeflerim</h3>
                  <p>Günlük ve haftalık hedeflerin</p>
                </div>
              </div>
              <div className="sht-head-actions">
                {onOpenAddGoal && (
                  <button
                    type="button"
                    onClick={onOpenAddGoal}
                    className="sht-inline-btn is-emerald"
                  >
                    <Plus aria-hidden="true" />
                    <span>Ekle</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/goals')}
                  className="sht-link-btn is-indigo"
                >
                  Tüm hedefler
                </button>
              </div>
            </div>

            {!goalTrackingData.hasAnyGoals ? (
              <div className="sht-inline-empty">
                <span className="sht-inline-empty-ico is-emerald" aria-hidden="true">
                  <Target />
                </span>
                <div>
                  <p>Henüz eklenmiş bir hedefin yok.</p>
                  <span>Hedefler sayfasından günlük veya haftalık hedef ekleyebilirsin.</span>
                </div>
              </div>
            ) : (
              <div className="sht-goal-list">
                {(goalTrackingData.visualGoals || []).slice(0, 4).map((g) => {
                  const pct = g.target > 0 ? Math.min(100, Math.round(((g.effectiveCurrent || 0) / g.target) * 100)) : 0;
                  return (
                    <div
                      key={g.id}
                      onClick={() => onEditGoal?.(g)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onEditGoal?.(g);
                        }
                      }}
                      aria-label={`${g.title} hedefini düzenle veya sil`}
                      className="sht-goal-item"
                    >
                      <div className="sht-goal-top">
                        <span className="sht-goal-title">{g.title}</span>
                        <div className="sht-goal-right">
                          <span className="sht-goal-count">
                            {g.effectiveCurrent}/{g.target}
                          </span>
                          {!g.isAutoTracked && onUpdateGoalProgress && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateGoalProgress(g.id, 1);
                              }}
                              aria-label={`${g.title} hedefine 1 ekle`}
                              className="sht-goal-plus"
                            >
                              +1
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="sht-progress is-goal">
                        <span style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }} />
                      </div>
                    </div>
                  );
                })}

                {[...(goalTrackingData.daily || []), ...(goalTrackingData.weekly || [])]
                  .slice(0, 2)
                  .map((txtGoal, idx) => (
                    <div key={txtGoal.id || idx} className="sht-goal-text">
                      {txtGoal.text}
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="sht-card sht-badges-card" aria-label="Rozet vitrini">
            <div className="sht-card-head">
              <div className="sht-card-title">
                <span className="sht-ico is-amber" aria-hidden="true">
                  <Award />
                </span>
                <div>
                  <h3>Rozet vitrini</h3>
                  <p>Kazandığın son rozetler</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenGamificationModal}
                className="sht-link-btn is-fuchsia"
              >
                <span>Tümü ({unlockedBadges.length})</span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>

            {badgePreview.length === 0 ? (
              <div className="sht-inline-empty">
                <span className="sht-inline-empty-ico is-amber" aria-hidden="true">
                  <Trophy />
                </span>
                <div>
                  <p>Henüz rozet kazanmadın.</p>
                  <span>Test çözdükçe ilk rozetlerin burada görünecek.</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenGamificationModal}
                  className="sht-inline-btn is-fuchsia"
                >
                  <span>Rozet hedeflerini gör</span>
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="sht-badge-grid">
                {badgePreview.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={onOpenGamificationModal}
                    className="sht-badge-card"
                  >
                    <span className="sht-badge-medal" aria-hidden="true">
                      <Trophy />
                    </span>
                    <span className="sht-badge-info">
                      <strong>{badge.title}</strong>
                      <em>+{badge.xpReward || 0} XP</em>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="sht-card sht-recent-card" aria-label="Son çözülen çalışmalar">
        <div className="sht-card-head">
          <div className="sht-card-title">
            <span className="sht-ico is-sky" aria-hidden="true">
              <Award />
            </span>
            <div>
              <h3>Son çözülen çalışmalar</h3>
              <p>Son test sonuçların ve inceleme kısayolların</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/results')}
            className="sht-link-btn is-indigo"
          >
            <span>Tüm sonuçlarım</span>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {recentList.length === 0 ? (
          <div className="sht-empty is-compact">
            <span className="sht-empty-ico is-sky" aria-hidden="true">
              <Award />
            </span>
            <p className="sht-empty-title">Henüz değerlendirilmiş test kaydın yok</p>
            <p className="sht-empty-text">
              İlk testini çözdüğünde sonuçların burada listelenecek.
            </p>
          </div>
        ) : (
          <div className="sht-recent-list">
            {recentList.map((test, idx) => {
              const subject = test.subjectName || test.subject || 'Genel';
              const theme = getSubjectTheme(subject, idx);
              const c = Number(test.correctCount ?? test.totalCorrect ?? 0);
              const w = Number(test.wrongCount ?? test.totalWrong ?? 0);
              const e = Number(test.emptyCount ?? test.totalEmpty ?? 0);
              const tot = c + w + e;
              const pct = tot > 0 ? Math.round((c / tot) * 100) : Number(test.score || 0);
              const scoreStatus = pct >= 80 ? 'Başarılı' : pct >= 50 ? 'Orta' : 'Geliştirilmeli';
              const pctTone = pct >= 80 ? 'is-good' : pct >= 50 ? 'is-mid' : 'is-low';

              return (
                <article
                  key={test.submissionId || test.id || idx}
                  className="sht-recent-item"
                  style={buildSubjectStyle(theme, '#6366f1')}
                >
                  <div className="sht-recent-main">
                    <div className="sht-recent-meta">
                      <span className="sht-subject-pill">{subject}</span>
                      <span className="sht-recent-stats">
                        <b>{c}</b> D · <b>{w}</b> Y · <b>{e}</b> B
                      </span>
                      <span className="sht-recent-status">· {scoreStatus}</span>
                    </div>
                    <h4 className="sht-recent-title">
                      {test.title || test.testTitle || 'Test çalışması'}
                    </h4>
                  </div>

                  <div className="sht-recent-actions">
                    <span className={`sht-score-pill ${pctTone}`}>%{pct}</span>
                    <button
                      type="button"
                      onClick={() => onReviewRecentTest(test)}
                      className="sht-btn is-indigo-soft"
                    >
                      <Eye aria-hidden="true" />
                      <span>İncele</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

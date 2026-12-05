import React from 'react';
import { Target, Eye, Trash2, BookOpen, PieChart as PieIcon } from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  LabelList,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { StatCard } from '../../../components/v2';
import { getSubjectTheme, TYPE_CONFIG } from '../domain/resultsSelectors';
import { ScoreBadge, CustomSubjectTooltip } from './ResultsBadges';

export function OverviewTabPanel({
  overallStats,
  radarData,
  typeBreakdown,
  studentSubmissions,
  topBestTopics,
  topWeakTopics,
  perfViewMode,
  setPerfViewMode,
  isStudentRole,
  onOpenReview,
  onDeleteResult
}) {
  return (
    <div className="flex flex-col gap-5">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Toplam Sınav / Test"
          value={overallStats.total}
          subtext="Çözülen kayıt"
          icon="📋"
          tone="sky"
        />
        <StatCard
          label="Genel Başarı Oranı"
          value={`%${overallStats.avgScore}`}
          subtext={`${overallStats.totalCorrect} Doğru`}
          icon="🎯"
          tone="emerald"
          progressPct={overallStats.avgScore}
        />
        <StatCard
          label="Toplam Çözülen Soru"
          value={overallStats.totalQ}
          subtext="Soru hacmi"
          icon="⚡"
          tone="amber"
        />
        <StatCard
          label="Kritik Ders Sayısı"
          value={overallStats.weakSubjects}
          subtext="%60 altı ortalamalar"
          icon="⚠️"
          tone="rose"
        />
      </div>

      {/* Charts Row: Radar/Bar + Type Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Subject Proficiency Chart */}
        <div className="lg:col-span-7 relative bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-500" />
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2 m-0">
              <Target size={18} className="text-indigo-500" /> Ders Yetkinlik Grafiği
            </h3>
            <div className="flex bg-[var(--color-surface-hover)] p-1 rounded-xl border border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setPerfViewMode('radar')}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                  perfViewMode === 'radar'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                Radar
              </button>
              <button
                type="button"
                onClick={() => setPerfViewMode('bars')}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                  perfViewMode === 'bars'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                Sütun
              </button>
            </div>
          </div>

          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              {perfViewMode === 'radar' ? (
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--color-border)" />
                  <PolarAngleAxis
                    dataKey="subjectWithPct"
                    tick={{ fill: 'var(--color-text)', fontSize: 10.5, fontWeight: 800 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    stroke="var(--color-border)"
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 9 }}
                  />
                  <Radar
                    name="Başarı %"
                    dataKey="value"
                    stroke="#6366f1"
                    fill="#6366f1"
                    fillOpacity={0.35}
                    strokeWidth={2.5}
                  />
                  <Tooltip content={<CustomSubjectTooltip />} />
                </RadarChart>
              ) : (
                <BarChart data={radarData} margin={{ top: 24, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--color-border)"
                  />
                  <XAxis
                    dataKey="subject"
                    tick={{ fill: 'var(--color-text)', fontSize: 11, fontWeight: 800 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `%${v}`}
                  />
                  <Tooltip content={<CustomSubjectTooltip />} />
                  <Bar dataKey="value" name="Başarı %" radius={[8, 8, 0, 0]}>
                    <LabelList
                      dataKey="value"
                      position="top"
                      formatter={(v) => (Number(v) > 0 ? `%${v}` : '')}
                      style={{ fill: 'var(--color-text)', fontSize: 11, fontWeight: 900 }}
                    />
                    {radarData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.theme?.color || '#3b82f6'} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-[var(--color-border)]">
            {radarData.map((d, i) => {
              const SubIcon = d.theme?.icon || BookOpen;
              const isGood = d.value >= 70;
              const isMid = d.value >= 50 && d.value < 70;
              return (
                <div
                  key={i}
                  className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${d.theme?.pillClass}`}
                    >
                      <SubIcon size={12} />
                    </span>
                    <span className="text-[11px] font-bold text-[var(--color-text)] truncate">
                      {d.subject}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-extrabold shrink-0 ${
                      d.count === 0
                        ? 'text-[var(--color-text-muted)]'
                        : isGood
                        ? 'text-emerald-500'
                        : isMid
                        ? 'text-amber-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {d.count > 0 ? `%${d.value}` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Activity Type Breakdown Pie */}
        <div className="lg:col-span-5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col">
          <h3 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2 m-0 mb-2">
            <PieIcon size={18} className="text-violet-500" /> Kaynak Dağılımı
          </h3>
          {typeBreakdown.length > 0 ? (
            <>
              <div className="w-full h-56 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={4}
                    >
                      {typeBreakdown.map((entry, idx) => (
                        <Cell
                          key={`type-${idx}`}
                          fill={entry.fill}
                          stroke="var(--color-surface)"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomSubjectTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center pt-2 border-t border-[var(--color-border)]">
                {typeBreakdown.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text)]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: item.fill }}
                    />
                    {item.name}: <strong>{item.value}</strong>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center py-10 text-sm font-bold text-[var(--color-text-muted)]">
              Henüz veri yok
            </div>
          )}
        </div>
      </div>

      {/* Recent 5 Results */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm">
        <h3 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] m-0 mb-3">
          🕒 Son 5 Sınav / Ödev
        </h3>
        <div className="flex flex-col gap-2.5">
          {studentSubmissions.slice(0, 5).map((s, i) => {
            const th = getSubjectTheme(s.subjectKey);
            const SubIcon = th.icon;
            const tCfg = TYPE_CONFIG[s.typeKey] || TYPE_CONFIG.individual;
            return (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-indigo-400/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${th.pillClass}`}
                  >
                    <SubIcon size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${tCfg.badgeClass}`}
                      >
                        {tCfg.label}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                        {s.submittedAt
                          ? new Date(s.submittedAt).toLocaleDateString('tr-TR')
                          : 'Bugün'}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--color-text)] break-words">
                      {s.bookTitle ? (
                        <>
                          <span className="text-indigo-600 dark:text-indigo-400">{s.bookTitle}</span>
                          <span className="text-[var(--color-text-muted)] mx-1">—</span>
                          <span>{s.subjectName || s.subjectKey}</span>
                          {s.topicName && (
                            <span className="text-[var(--color-text-muted)] font-bold">
                              {' '}
                              › {s.topicName}
                            </span>
                          )}
                          <span> ({s.testName})</span>
                        </>
                      ) : (
                        s.testTitle
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--color-border)]">
                  <div className="flex items-center gap-1">
                    {s.isPendingEval ? (
                      <span className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/25 text-[11px] font-extrabold">
                        ⏳ Değerlendirmede
                      </span>
                    ) : (
                      <>
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-extrabold">
                          ✓ {s.correctCount}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[11px] font-extrabold">
                          ✗ {s.wrongCount}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-[var(--color-surface)] text-[var(--color-text-muted)] border border-[var(--color-border)] text-[11px] font-extrabold">
                          — {s.blankCount}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <ScoreBadge
                      score={s.computedScore}
                      net={s.netScore ?? s.totalNet ?? s.net}
                      type={s.type}
                      isPendingEval={s.isPendingEval}
                      isPendingApproval={s.isPendingApproval}
                      isRejected={s.isRejected}
                      size="sm"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenReview(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                    >
                      <Eye size={12} /> {s.type === 'physicalExam' ? 'Karne' : 'İncele'}
                    </button>
                    {!isStudentRole && (
                      <button
                        type="button"
                        onClick={(e) => onDeleteResult(s, e)}
                        title="Bu Sınavı Kalıcı Olarak Sil"
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer hover:bg-rose-500/20"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {studentSubmissions.length === 0 && (
            <div className="text-center py-8 text-sm font-bold text-[var(--color-text-muted)]">
              Henüz çözülmüş test veya deneme kaydı yok.
            </div>
          )}
        </div>
      </div>

      {/* Strongest & Weakest Topic Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-500/5 border border-emerald-500/30 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-base">
              🏆
            </div>
            <div>
              <h4 className="m-0 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                En Güçlü Olduğun Konular
              </h4>
              <span className="text-[11px] text-[var(--color-text-muted)] font-semibold">
                Yüksek doğruluk oranı
              </span>
            </div>
          </div>
          {topBestTopics.length === 0 ? (
            <p className="text-xs italic text-[var(--color-text-muted)] m-0">
              Yeterli soru verisi henüz yok
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {topBestTopics.map((t, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center bg-[var(--color-surface)] px-3 py-2 rounded-xl border border-[var(--color-border)] gap-2"
                >
                  <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                    {t.subject ? `[${t.subject}] ` : ''}
                    {t.name}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
                    %{t.accuracy}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-rose-500/5 border border-rose-500/30 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 flex items-center justify-center text-base">
              ⚠️
            </div>
            <div>
              <h4 className="m-0 text-sm font-extrabold text-rose-600 dark:text-rose-400">
                Öncelikli Tekrar Gereken Konular
              </h4>
              <span className="text-[11px] text-[var(--color-text-muted)] font-semibold">
                Doğruluk %60 altı olanlar
              </span>
            </div>
          </div>
          {topWeakTopics.length === 0 ? (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 m-0">
              Tebrikler! Kritik derecede zayıf konu bulunmuyor 🎉
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {topWeakTopics.map((t, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center bg-[var(--color-surface)] px-3 py-2 rounded-xl border border-[var(--color-border)] gap-2"
                >
                  <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                    {t.subject ? `[${t.subject}] ` : ''}
                    {t.name}
                  </span>
                  <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                    %{t.accuracy}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

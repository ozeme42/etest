import React from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Target,
  PieChart as PieIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { getSubjectTheme } from '../domain/resultsSelectors';
import { ScoreBadge, StatusTag, CustomSubjectTooltip } from './ResultsBadges';

export function SubjectsTabPanel({
  subjectBreakdown,
  chartSeries,
  subjChartType,
  setSubjChartType,
  selectedSubjFilter,
  setSelectedSubjFilter,
  expandedSubject,
  setExpandedSubject
}) {
  const { activeSubjectObj, activeSubjectBarData, activeRadarData, activePieData } = chartSeries;
  const activeTheme = getSubjectTheme(selectedSubjFilter);
  const ActiveIcon = selectedSubjFilter === 'all' ? BookOpen : activeTheme.icon;

  return (
    <div className="flex flex-col gap-4">
      {/* Main Interactive Subject / Topic Chart */}
      <div className="relative bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-500" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                selectedSubjFilter === 'all'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-transparent'
                  : activeTheme.pillClass
              }`}
            >
              <ActiveIcon size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
                  {selectedSubjFilter === 'all'
                    ? 'Ders Başarı Analizi'
                    : `${selectedSubjFilter} — Konu Başarı Grafiği`}
                </h3>
                {selectedSubjFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjFilter('all')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-[11px] font-extrabold cursor-pointer"
                  >
                    <ChevronLeft size={12} /> Tüm Derslere Dön
                  </button>
                )}
              </div>
              <p className="m-0 text-[11px] text-[var(--color-text-muted)] font-semibold">
                {selectedSubjFilter === 'all'
                  ? 'Bir derse tıklayarak konu grafiğini inceleyebilirsiniz'
                  : `${selectedSubjFilter} dersine ait ${activeSubjectObj?.topicArray?.length || 0} konunun detaylı analizi`}
              </p>
            </div>
          </div>

          <div className="flex gap-1 bg-[var(--color-surface-hover)] p-1 rounded-xl border border-[var(--color-border)] shrink-0">
            <button
              type="button"
              onClick={() => setSubjChartType('bar')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                subjChartType === 'bar'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <BarChart3 size={13} /> Sütun
            </button>
            <button
              type="button"
              onClick={() => setSubjChartType('radar')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                subjChartType === 'radar'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <Target size={13} /> Radar
            </button>
            <button
              type="button"
              onClick={() => setSubjChartType('pie')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                subjChartType === 'pie'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <PieIcon size={13} /> Pasta
            </button>
          </div>
        </div>

        {subjectBreakdown.length === 0 ? (
          <div className="py-10 text-center text-sm font-bold text-[var(--color-text-muted)]">
            Henüz ders bazlı analiz verisi bulunmuyor.
          </div>
        ) : (
          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              {subjChartType === 'bar' ? (
                <BarChart
                  data={activeSubjectBarData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--color-text)', fontSize: 11, fontWeight: 700 }}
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
                  <Bar
                    dataKey="Başarı %"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={selectedSubjFilter !== 'all' ? 36 : 46}
                    onClick={(entry) => {
                      if (selectedSubjFilter === 'all' && entry?.name) {
                        setSelectedSubjFilter(entry.name);
                      }
                    }}
                    style={{ cursor: selectedSubjFilter === 'all' ? 'pointer' : 'default' }}
                  >
                    {activeSubjectBarData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.barColor || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              ) : subjChartType === 'radar' ? (
                <RadarChart data={activeRadarData} outerRadius="72%">
                  <PolarGrid stroke="var(--color-border)" />
                  <PolarAngleAxis
                    dataKey="subject"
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
                    stroke={selectedSubjFilter !== 'all' ? activeTheme.color : '#6366f1'}
                    fill={selectedSubjFilter !== 'all' ? activeTheme.color : '#6366f1'}
                    fillOpacity={0.35}
                    strokeWidth={2.5}
                  />
                  <Tooltip content={<CustomSubjectTooltip />} />
                </RadarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={activePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="44%"
                    innerRadius={48}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {activePieData.map((entry, idx) => (
                      <Cell
                        key={`pie-${idx}`}
                        fill={entry.color}
                        stroke="var(--color-surface)"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomSubjectTooltip />} />
                  <Legend
                    layout="horizontal"
                    align="center"
                    verticalAlign="bottom"
                    formatter={(value) => (
                      <span className="text-xs font-extrabold text-[var(--color-text)]">
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Subject Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedSubjFilter('all')}
          className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-all ${
            selectedSubjFilter === 'all'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-sm'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          🌐 Tüm Dersler ({subjectBreakdown.length})
        </button>

        {subjectBreakdown.map((sb) => {
          const th = getSubjectTheme(sb.subj);
          const SubIcon = th.icon;
          const isSelected = selectedSubjFilter === sb.subj;
          return (
            <button
              key={sb.subj}
              type="button"
              onClick={() => setSelectedSubjFilter(isSelected ? 'all' : sb.subj)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-all ${
                isSelected
                  ? th.selectedClass
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <SubIcon size={14} />
              <span>{sb.subj}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[var(--color-surface-hover)] text-[11px] font-extrabold text-[var(--color-text)]">
                %{sb.avgScore}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Subject Accordions */}
      <div className="flex flex-col gap-3">
        {subjectBreakdown
          .filter((sb) => selectedSubjFilter === 'all' || sb.subj === selectedSubjFilter)
          .map(({ subj, tests, avgScore, topicArray, totalQ, totalCorrect, totalWrong, totalBlank }) => {
            const th = getSubjectTheme(subj);
            const SubIcon = th.icon;
            const isExpanded = expandedSubject === subj || selectedSubjFilter === subj;

            return (
              <div
                key={subj}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSubject(isExpanded && selectedSubjFilter === 'all' ? null : subj)
                  }
                  className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer flex-wrap"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${th.pillClass}`}
                    >
                      <SubIcon size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-extrabold text-[var(--color-text)]">
                        {subj}
                      </div>
                      <div className="text-xs font-bold text-[var(--color-text-muted)]">
                        {tests.length} test · {totalQ} soru (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {totalCorrect} D
                        </span>{' '}
                        ·{' '}
                        <span className="text-rose-600 dark:text-rose-400">{totalWrong} Y</span> ·{' '}
                        {totalBlank} B)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <ScoreBadge score={avgScore} size="sm" />
                    <StatusTag accuracy={avgScore} />
                    <ChevronRight
                      size={16}
                      className={`text-[var(--color-text-muted)] transition-transform ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && topicArray.length > 0 && (
                  <div className="p-4 bg-[var(--color-surface-hover)] border-t border-[var(--color-border)]">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3">
                      🎯 Konu / Test Bazlı Doğruluk Analizi
                    </div>
                    <div className="flex flex-col gap-2">
                      {topicArray.map((top, idx) => (
                        <div
                          key={idx}
                          className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3"
                        >
                          <div className="flex justify-between items-center gap-2 mb-1.5 flex-wrap">
                            <span className="text-xs sm:text-sm font-extrabold text-[var(--color-text)]">
                              {top.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                                {top.correctQ} D / {top.wrongQ} Y / {top.blankQ} B ({top.totalQ}{' '}
                                Soru)
                              </span>
                              <span
                                className={`text-xs font-extrabold ${
                                  top.accuracy >= 70
                                    ? 'text-emerald-500'
                                    : top.accuracy >= 50
                                    ? 'text-amber-500'
                                    : 'text-rose-500'
                                }`}
                              >
                                %{top.accuracy}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[var(--color-border)] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                top.accuracy >= 70
                                  ? 'bg-emerald-500'
                                  : top.accuracy >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${top.accuracy}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

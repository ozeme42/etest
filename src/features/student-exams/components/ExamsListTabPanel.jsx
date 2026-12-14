import React from 'react';
import {
  BookOpen,
  ClipboardList,
  Search,
  LayoutGrid,
  List,
  Star,
  Pencil,
  Trash2,
  ArrowRight,
  Target,
  Activity,
  Award,
  BarChart3
} from 'lucide-react';
import { StatCard, EmptyState } from '../../../components/v2';
import { getExamPalette } from '../domain/examsSelectors';

export function ExamsListTabPanel({
  overallStats,
  allExamsList,
  displayedExams,
  activeSection,
  setActiveSection,
  searchQuery,
  setSearchQuery,
  viewMode,
  setViewMode,
  getExamSubjectScoresForStudent,
  onOpenExam,
  onOpenMockModal,
  onDeleteExam
}) {
  return (
    <div className="flex flex-col gap-5">
      {/* Top 4 KPI StatCards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Toplam Deneme"
          value={overallStats.total}
          subtext={`${overallStats.mockCount} Manuel · ${overallStats.bookCount} Fiziki`}
          icon={<ClipboardList size={18} />}
          tone="indigo"
        />
        <StatCard
          label="Ortalama Net"
          value={overallStats.avgNet}
          subtext={`En yüksek: ${overallStats.maxNet} Net`}
          icon={<Target size={18} />}
          tone="violet"
        />
        <StatCard
          label="Genel Başarı"
          value={`%${overallStats.successRate}`}
          subtext={`${overallStats.totalD} D · ${overallStats.totalY} Y · ${overallStats.totalB} B`}
          icon={<Award size={18} />}
          tone="emerald"
          progressPct={overallStats.successRate}
        />
        <StatCard
          label="Son Deneme"
          value={overallStats.lastDate || '—'}
          subtext={`${overallStats.completedCount} tamamlanan`}
          icon={<Activity size={18} />}
          tone="sky"
        />
      </div>

      {/* Subject Averages Strip */}
      {overallStats.subjects.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3 flex items-center gap-1.5">
            <BarChart3 size={14} /> Ders Bazlı Deneme Ortalamaları
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {overallStats.subjects.map((sub) => {
              const avgN = sub.count > 0 ? (sub.net / sub.count).toFixed(1) : '0';
              const acc = sub.totalQ > 0 ? Math.round((sub.d / sub.totalQ) * 100) : 0;
              return (
                <div
                  key={sub.name}
                  className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-2.5 flex flex-col gap-1"
                >
                  <span className="text-[11px] font-extrabold text-[var(--color-text)] truncate">
                    {sub.name}
                  </span>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                      {avgN} Net
                    </span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      %{acc}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter & View Bar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: `Tümü (${allExamsList.length})` },
            { id: 'book', label: `📚 Fiziki (${overallStats.bookCount})` },
            { id: 'mock', label: `✏️ Manuel (${overallStats.mockCount})` }
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                activeSection === sec.id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <input
              type="text"
              placeholder="Deneme adı ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Kart Görünümü"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Tablo Görünümü"
            >
              <List size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Cards or Table */}
      {displayedExams.length === 0 ? (
        <EmptyState
          icon="📝"
          title="Kayıtlı Deneme Sınavı Bulunamadı"
          description="Arama filtrenizi değiştirin veya sağ üstteki butonlardan yeni deneme ekleyin."
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {displayedExams.map((exam, idx) => {
            const p = getExamPalette(idx);
            const isMock = exam.type === 'mock';
            const totalQ =
              (Number(exam.d) || 0) + (Number(exam.y) || 0) + (Number(exam.b) || 0) ||
              exam.totalQuestions ||
              30;
            const successPct =
              totalQ > 0
                ? Math.max(0, Math.min(100, Math.round(((Number(exam.d) || 0) / totalQ) * 100)))
                : 0;
            const subjScores = getExamSubjectScoresForStudent(exam);
            const entries = Object.entries(subjScores);

            return (
              <div
                key={`${exam.type}-${exam.id}`}
                onClick={() => onOpenExam(exam)}
                className={`relative bg-[var(--color-surface)] border rounded-2xl p-4 sm:p-5 flex flex-col gap-3 overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer ${
                  exam.isCompleted && !isMock
                    ? 'border-emerald-500/45'
                    : 'border-[var(--color-border)]'
                }`}
              >
                <div
                  className="absolute top-0 inset-x-0 h-1"
                  style={{ background: `linear-gradient(90deg, ${p.from}, ${p.to})` }}
                />

                <div className="flex items-start justify-between gap-2 pt-1">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0"
                      style={{
                        background: `linear-gradient(145deg, ${p.from}, ${p.to})`,
                        boxShadow: `0 4px 12px ${p.shadow}`
                      }}
                    >
                      {isMock ? <ClipboardList size={20} /> : <BookOpen size={20} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)] leading-snug line-clamp-2">
                        {exam.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                            isMock
                              ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25'
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
                          }`}
                        >
                          {isMock ? '✏️ Manuel' : '📚 Fiziki'}
                        </span>
                        <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                          {exam.date}
                        </span>
                      </div>
                    </div>
                  </div>

                  {exam.isCompleted && !isMock && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold shrink-0">
                      <Star size={10} fill="currentColor" /> BİTTİ
                    </span>
                  )}
                  {!isMock && !exam.isCompleted && exam.remainingDays !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                        exam.remainingDays <= 3
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                      }`}
                    >
                      ⏱ {exam.remainingDays}g
                    </span>
                  )}
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    {
                      l: 'Doğru',
                      v: exam.d ?? 0,
                      cls: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                    },
                    {
                      l: 'Yanlış',
                      v: exam.y ?? 0,
                      cls: 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                    },
                    {
                      l: 'Boş',
                      v: exam.b ?? 0,
                      cls: 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                    },
                    {
                      l: 'Net',
                      v: exam.net ?? 0,
                      cls: 'bg-violet-500/10 border-violet-500/25 text-violet-600 dark:text-violet-400'
                    },
                    {
                      l: 'Başarı',
                      v: `%${successPct}`,
                      cls: 'bg-sky-500/10 border-sky-500/25 text-sky-600 dark:text-sky-400'
                    }
                  ].map((m) => (
                    <div
                      key={m.l}
                      className={`rounded-xl border py-1.5 px-1 text-center ${m.cls}`}
                    >
                      <div className="text-[9px] font-extrabold uppercase opacity-80">{m.l}</div>
                      <div className="text-xs sm:text-sm font-black">{m.v}</div>
                    </div>
                  ))}
                </div>

                {/* Subject chips preview */}
                {entries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {entries.slice(0, 4).map(([sName, sc]) => (
                      <span
                        key={sName}
                        className="px-2 py-0.5 rounded-md bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-[10px] font-bold text-[var(--color-text)]"
                      >
                        {sName}: <strong>{sc.net}</strong>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--color-border)] mt-auto">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                    {isMock ? 'Düzenle / Detay' : 'Denemeye Git'} <ArrowRight size={13} />
                  </span>
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isMock && (
                      <button
                        type="button"
                        onClick={() => onOpenMockModal(exam.original)}
                        className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 cursor-pointer"
                        title="Düzenle"
                      >
                        <Pencil size={12} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => onDeleteExam(e, exam)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[660px] text-xs">
              <thead>
                <tr className="bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] text-[11px] font-extrabold uppercase text-[var(--color-text-muted)]">
                  <th className="text-left px-4 py-3">Deneme Adı</th>
                  <th className="text-left px-4 py-3">Tür</th>
                  <th className="text-left px-4 py-3">Tarih</th>
                  <th className="text-left px-4 py-3">D / Y / B</th>
                  <th className="text-left px-4 py-3">Net</th>
                  <th className="text-right px-4 py-3">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {displayedExams.map((exam) => {
                  const isMock = exam.type === 'mock';
                  return (
                    <tr
                      key={`${exam.type}-${exam.id}`}
                      onClick={() => onOpenExam(exam)}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-extrabold text-[var(--color-text)]">
                        {exam.title}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                            isMock
                              ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25'
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
                          }`}
                        >
                          {isMock ? 'Manuel' : 'Fiziki'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[var(--color-text-muted)] font-bold">
                        {exam.date}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-extrabold">
                        <span className="text-emerald-600 dark:text-emerald-400">✓{exam.d ?? 0}</span>{' '}
                        ·{' '}
                        <span className="text-rose-600 dark:text-rose-400">✗{exam.y ?? 0}</span> ·{' '}
                        <span className="text-[var(--color-text-muted)]">—{exam.b ?? 0}</span>
                      </td>
                      <td className="px-4 py-3 font-black text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {exam.net ?? 0} Net
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => onDeleteExam(e, exam)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

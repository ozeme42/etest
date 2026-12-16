import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, GraduationCap, Layers, Play } from 'lucide-react';
import { PageShell, PageHeader } from '../components/v2';
import { useStudentSummaries } from '../features/student-summaries/hooks/useStudentSummaries';
import SummaryReaderView from '../features/student-summaries/components/SummaryReaderView';
import SummaryCatalogView from '../features/student-summaries/components/SummaryCatalogView';
import './StudentSummaryPage.css';

const BTN =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition sm:min-h-10';

export default function StudentSummaryPage() {
  const navigate = useNavigate();
  const s = useStudentSummaries();

  if (s.activeReadingTarget) {
    return (
      <div className="ssp-page">
        <SummaryReaderView
          activeReadingTarget={s.activeReadingTarget}
          currentGrade={s.currentGrade}
          currentSubject={s.currentSubject}
          activeUnitTheme={s.activeUnitTheme}
          activeSubjectTheme={s.activeSubjectTheme}
          currentSummary={s.currentSummary}
          isCurrentTargetRead={s.isCurrentTargetRead}
          fontSize={s.fontSize}
          setFontSize={s.setFontSize}
          isPageFullscreen={s.isPageFullscreen}
          togglePageFullscreen={s.togglePageFullscreen}
          prevItem={s.prevItem}
          nextItem={s.nextItem}
          onBackToCatalog={() => {
            s.setActiveReadingTarget(null);
            s.setIsPageFullscreen(false);
          }}
          onToggleCurrentRead={s.handleToggleCurrentRead}
          onSelectTarget={s.setActiveReadingTarget}
          onNavigateExams={() => navigate('/student/exams')}
        />
      </div>
    );
  }

  const total = Number(s.totalSummariesInGrade) || 0;
  const read = Number(s.readSummariesCountInGrade) || 0;
  const readPct = total > 0 ? Math.round((read / total) * 100) : 0;

  const metrics = [
    { key: 'grade', label: 'Aktif sınıf', value: s.currentGrade?.name || '—', note: 'Müfredat seviyesi', Icon: GraduationCap, tone: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300' },
    { key: 'subjects', label: 'Ders sayısı', value: s.filteredSubjects.length, note: 'Bu sınıftaki dersler', Icon: BookOpen, tone: 'bg-sky-500/12 text-sky-600 dark:text-sky-300' },
    { key: 'units', label: 'Ünite', value: s.filteredUnits.length, note: s.currentSubject?.name || 'Seçili ders', Icon: Layers, tone: 'bg-violet-500/12 text-violet-600 dark:text-violet-300' },
    { key: 'read', label: 'Okunan özet', value: `${read}/${total}`, note: `Sınıf geneli %${readPct}`, Icon: CheckCircle2, tone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300', pct: readPct }
  ];

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex min-w-0 flex-col gap-4 pb-8">
        <PageHeader
          title="Ders notları ve konu özetleri"
          subtitle="Müfredatla uyumlu ünite özetleri, ders notları ve okundu takibi"
          icon="📚"
          iconGradient="from-indigo-500 to-cyan-500 shadow-indigo-500/30"
          actions={
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className={`${BTN} bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm hover:brightness-105`}
            >
              <Play size={14} fill="currentColor" aria-hidden="true" /> Çalışma odası
            </button>
          }
        />

        {s.isStudentRole ? (
          <div className="flex">
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm">
              <GraduationCap size={15} aria-hidden="true" /> {s.currentGrade?.name || 'Sınıfım'}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-[var(--color-text-muted)]">Sınıf</span>
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]" role="group" aria-label="Sınıf seç">
              {s.grades.map((g) => {
                const on = String(s.selectedGradeId) === String(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => s.setSelectedGradeId(g.id)}
                    className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold transition sm:min-h-10 ${
                      on
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-border)] shadow-sm lg:grid-cols-4">
          {metrics.map(({ key, label, value, note, Icon, tone, pct }) => (
            <div key={key} className="flex min-w-0 flex-col gap-2.5 bg-[var(--color-surface)] p-3.5 sm:p-4">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dd className="m-0 truncate text-xl font-bold leading-none tabular-nums text-[var(--color-text)]">{value}</dd>
                <dt className="mt-1.5 text-xs text-[var(--color-text-muted)]">{label}</dt>
                <dd className="m-0 mt-0.5 truncate text-xs text-[var(--color-text-muted)]/80">{note}</dd>
                {pct !== undefined && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Okunan özet oranı">
                    <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </dl>

        <SummaryCatalogView
          isDark={s.isDark}
          userId={s.userId}
          filteredSubjects={s.filteredSubjects}
          selectedSubjectId={s.selectedSubjectId}
          setSelectedSubjectId={s.setSelectedSubjectId}
          currentSubject={s.currentSubject}
          filteredUnits={s.filteredUnits}
          units={s.units}
          topics={s.topics}
          searchQuery={s.searchQuery}
          setSearchQuery={s.setSearchQuery}
          filterStatus={s.filterStatus}
          setFilterStatus={s.setFilterStatus}
          colLayout={s.colLayout}
          setColLayout={s.setColLayout}
          openUnitIds={s.openUnitIds}
          allUnitsOpen={s.allUnitsOpen}
          onToggleUnit={s.toggleUnit}
          onExpandAll={s.handleExpandAll}
          onCollapseAll={s.handleCollapseAll}
          hasSummary={s.hasSummary}
          isSummaryRead={s.isSummaryRead}
          toggleSummaryRead={s.toggleSummaryRead}
          onSelectTarget={s.setActiveReadingTarget}
        />
      </div>
    </PageShell>
  );
}
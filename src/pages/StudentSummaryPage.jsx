import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, GraduationCap, Layers, Play } from 'lucide-react';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import { useStudentSummaries } from '../features/student-summaries/hooks/useStudentSummaries';
import SummaryReaderView from '../features/student-summaries/components/SummaryReaderView';
import SummaryCatalogView from '../features/student-summaries/components/SummaryCatalogView';
import './StudentSummaryPage.css';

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

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="Ders Notları ve Konu Özetleri"
        subtitle="Müfredatla uyumlu ünite özetleri, ders notları ve okundu takibi"
        icon="📚"
        iconGradient="from-indigo-500 to-cyan-500 shadow-indigo-500/30"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {s.isStudentRole ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-extrabold shadow-sm">
                <GraduationCap size={14} /> {s.currentGrade?.name || 'Sınıfım'}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-slate-900/70">
                <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-2">
                  Sınıf:
                </span>
                {s.grades.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => s.setSelectedGradeId(g.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      String(s.selectedGradeId) === String(g.id)
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-extrabold shadow-sm shadow-amber-500/25 hover:brightness-105 cursor-pointer"
            >
              <Play size={12} fill="currentColor" /> Çalışma Odası
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          label="Aktif Sınıf"
          value={s.currentGrade?.name || '—'}
          subtext="Müfredat seviyesi"
          icon={<GraduationCap size={16} />}
          tone="indigo"
        />
        <StatCard
          label="Ders Sayısı"
          value={s.filteredSubjects.length}
          subtext="Bu sınıftaki dersler"
          icon={<BookOpen size={16} />}
          tone="sky"
        />
        <StatCard
          label="Ünite"
          value={s.filteredUnits.length}
          subtext={s.currentSubject?.name || 'Seçili ders'}
          icon={<Layers size={16} />}
          tone="violet"
        />
        <StatCard
          label="Okunan Özet"
          value={`${s.readSummariesCountInGrade} / ${s.totalSummariesInGrade}`}
          subtext="Sınıf geneli ilerleme"
          icon={<CheckCircle2 size={16} />}
          tone="emerald"
        />
      </div>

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
    </PageShell>
  );
}

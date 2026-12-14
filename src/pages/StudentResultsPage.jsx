import React from 'react';
import { Award, Plus, Trash2, Play, GraduationCap } from 'lucide-react';
import { PageShell, PageHeader } from '../components/v2';
import PeriodicQuestionAnalytics from '../components/PeriodicQuestionAnalytics';
import ManualTestModal from '../components/ManualTestModal';
import TeacherStudentQuickReportModal from '../components/teacher/TeacherStudentQuickReportModal';
import { TAB_DEFS } from '../features/student-results/domain/resultsSelectors';
import { useStudentResults } from '../features/student-results/hooks/useStudentResults';
import { OverviewTabPanel } from '../features/student-results/components/OverviewTabPanel';
import { SubjectsTabPanel } from '../features/student-results/components/SubjectsTabPanel';
import { TrendTabPanel } from '../features/student-results/components/TrendTabPanel';
import { AllResultsTabPanel } from '../features/student-results/components/AllResultsTabPanel';

export default function StudentResultsPage({ studentId: propStudentId, onBack, embedded = false }) {
  const results = useStudentResults({ propStudentId, onBack });
  const {
    currentUser,
    isStudentRole,
    studentMembers,
    selectedStudent,
    handleSelectStudent,
    activeTab,
    setActiveTab,
    submissions,
    homeworks,
    books,
    bookTests,
    grades,
    coachedIds,
    toggleCoachedStudent,
    generalTrialExams,
    otherHomeworkSubmissions,
    studentSubmissions,
    overallStats,
    radarData,
    typeBreakdown,
    subjectBreakdown,
    trendData,
    filteredSubs,
    paginatedSubs,
    tableTotals,
    topBestTopics,
    topWeakTopics,
    chartSeries,
    searchQuery,
    setSearchQuery,
    subjectFilter,
    setSubjectFilter,
    typeFilter,
    setTypeFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    datePreset,
    handleDatePreset,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    setPageSize,
    viewMode,
    setViewMode,
    tableSortBy,
    handleSort,
    perfViewMode,
    setPerfViewMode,
    subjChartType,
    setSubjChartType,
    selectedSubjFilter,
    setSelectedSubjFilter,
    expandedSubject,
    setExpandedSubject,
    manualTestModalData,
    setManualTestModalData,
    isReportModalOpen,
    setIsReportModalOpen,
    handleDeleteResult,
    handleClearAllResults,
    handleOpenReview,
    handleBack,
    goToStudyRoom
  } = results;

  const content = (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={
          selectedStudent
            ? `${selectedStudent.name} — Gelişim & Karne`
            : 'Gelişim Merkezi & Karne'
        }
        subtitle={`Ders bazlı · Konu bazlı · ${overallStats.total} Sınav/Test · %${overallStats.avgScore} Başarı`}
        icon="📊"
        iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
        backTo={embedded ? undefined : isStudentRole ? '/student-v2' : '/statistics'}
        backLabel={
          embedded ? 'Genel İstatistiklere Dön' : isStudentRole ? 'Ana Sayfa' : 'İstatistikler'
        }
        onBack={embedded ? handleBack : undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!embedded && (
              <button
                type="button"
                onClick={goToStudyRoom}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold shadow-sm shadow-amber-500/25 cursor-pointer"
              >
                <Play size={13} fill="currentColor" /> Çalışma Odası
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm shadow-indigo-500/25 cursor-pointer"
            >
              <Award size={14} /> Karne İndir / Yazdır
            </button>
            <button
              type="button"
              onClick={() =>
                setManualTestModalData({ isOpen: true, data: { studentId: selectedStudent?.id } })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm shadow-emerald-500/25 cursor-pointer"
            >
              <Plus size={14} /> Manuel Test Ekle
            </button>
            {!isStudentRole && (
              <button
                type="button"
                onClick={handleClearAllResults}
                title="Seçili öğrencinin tüm sınav sonuçlarını temizle"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-extrabold cursor-pointer hover:bg-rose-500/15"
              >
                <Trash2 size={14} /> Sonuçları Temizle
              </button>
            )}
          </div>
        }
      />

      {/* Teacher/Admin Student Selector */}
      {!isStudentRole && studentMembers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-4 py-2.5 shadow-2xs backdrop-blur-xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--color-text-muted)]">
            <GraduationCap size={15} className="text-indigo-500" /> Seçili Öğrenci:
          </span>
          <select
            value={selectedStudent?.id || ''}
            onChange={(e) => handleSelectStudent(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-extrabold outline-none cursor-pointer"
          >
            {studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.className ? `(${s.className})` : s.grade ? `(${s.grade})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 5-Tab Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:p-2">
        {TAB_DEFS.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-all sm:flex-1 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              <Icon size={15} />
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <OverviewTabPanel
          overallStats={overallStats}
          radarData={radarData}
          typeBreakdown={typeBreakdown}
          studentSubmissions={studentSubmissions}
          topBestTopics={topBestTopics}
          topWeakTopics={topWeakTopics}
          perfViewMode={perfViewMode}
          setPerfViewMode={setPerfViewMode}
          isStudentRole={isStudentRole}
          onOpenReview={handleOpenReview}
          onDeleteResult={handleDeleteResult}
        />
      )}

      {activeTab === 'periodic' && (
        <PeriodicQuestionAnalytics
          homeworkSubmissions={
            studentSubmissions && studentSubmissions.length > 0
              ? studentSubmissions
              : otherHomeworkSubmissions
          }
          mockExams={generalTrialExams}
          studentName={selectedStudent?.name || currentUser?.name || 'Öğrenci'}
        />
      )}

      {activeTab === 'subjects' && (
        <SubjectsTabPanel
          subjectBreakdown={subjectBreakdown}
          chartSeries={chartSeries}
          subjChartType={subjChartType}
          setSubjChartType={setSubjChartType}
          selectedSubjFilter={selectedSubjFilter}
          setSelectedSubjFilter={setSelectedSubjFilter}
          expandedSubject={expandedSubject}
          setExpandedSubject={setExpandedSubject}
        />
      )}

      {activeTab === 'trend' && <TrendTabPanel trendData={trendData} />}

      {activeTab === 'all' && (
        <AllResultsTabPanel
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          subjectFilter={subjectFilter}
          setSubjectFilter={setSubjectFilter}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          datePreset={datePreset}
          onDatePreset={handleDatePreset}
          tableSortBy={tableSortBy}
          onSort={handleSort}
          viewMode={viewMode}
          setViewMode={setViewMode}
          tableTotals={tableTotals}
          filteredSubs={filteredSubs}
          paginatedSubs={paginatedSubs}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          setPageSize={setPageSize}
          isStudentRole={isStudentRole}
          onOpenReview={handleOpenReview}
          onDeleteResult={handleDeleteResult}
        />
      )}

      <ManualTestModal
        isOpen={manualTestModalData.isOpen}
        initialData={manualTestModalData.data}
        onClose={() => setManualTestModalData({ isOpen: false, data: null })}
      />

      {isReportModalOpen && (
        <TeacherStudentQuickReportModal
          student={selectedStudent || currentUser || {}}
          submissions={submissions || []}
          homeworks={homeworks || []}
          books={books || []}
          bookTests={bookTests || []}
          grades={grades}
          teacherName={
            currentUser?.role === 'student'
              ? 'Sınıf Rehber Öğretmeni'
              : currentUser?.name || 'Öğretmeniniz'
          }
          isCoached={Boolean(coachedIds?.includes?.((selectedStudent || currentUser)?.id))}
          onToggleCoaching={() =>
            (selectedStudent || currentUser)?.id &&
            toggleCoachedStudent?.(
              currentUser?.id || 'teacher_1',
              (selectedStudent || currentUser)?.id
            )
          }
          onClose={() => setIsReportModalOpen(false)}
        />
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return <PageShell>{content}</PageShell>;
}

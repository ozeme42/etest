import React from 'react';
import { ClipboardList, BarChart2, Zap, Plus, BookOpen, Play } from 'lucide-react';
import { PageShell, PageHeader, EmptyState } from '../components/v2';
import { useStudentExams } from '../features/student-exams/hooks/useStudentExams';
import { ExamsListTabPanel } from '../features/student-exams/components/ExamsListTabPanel';
import { ExamChartsTabPanel } from '../features/student-exams/components/ExamChartsTabPanel';
import { ExamMistakesTabPanel } from '../features/student-exams/components/ExamMistakesTabPanel';
import {
  ManualMockModal,
  AddExamBookModal
} from '../features/student-exams/components/ExamModals';

const TABS = [
  { id: 'exams', label: 'Denemelerim', icon: ClipboardList },
  { id: 'charts', label: 'Grafik & Net Trendi', icon: BarChart2 },
  { id: 'mistakes', label: 'Hata Analizi', icon: Zap }
];

export default function StudentExamsPage() {
  const exams = useStudentExams();
  const {
    navigate,
    allExamsList,
    displayedExams,
    overallStats,
    examChartData,
    examSubjectChartData,
    trendData,
    examMistakeStats,
    getExamSubjectScoresForStudent,
    activeMainTab,
    setActiveMainTab,
    chartMetric,
    setChartMetric,
    examChartViewMode,
    setExamChartViewMode,
    examChartMetric,
    setExamChartMetric,
    viewMode,
    setViewMode,
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    showClassifiedQuestions,
    setShowClassifiedQuestions,
    isSaving,
    isAddModalOpen,
    setIsAddModalOpen,
    newBook,
    setNewBook,
    showMockModal,
    setShowMockModal,
    editingMockId,
    newSubjectName,
    setNewSubjectName,
    netRule,
    newManualMock,
    setNewManualMock,
    totalMockStats,
    handleOpenMockModal,
    handleDeleteExam,
    addSubjectToMock,
    handleNetRuleChange,
    updateSubjectScore,
    removeSubjectFromMock,
    handleSaveMock,
    handleSaveNewBook,
    handleOpenExam
  } = exams;

  const isEmpty = allExamsList.length === 0;

  return (
    <PageShell>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Denemelerim & Net Takibi"
          subtitle={`Fiziki & manuel deneme karneleri · ${allExamsList.length} kayıtlı deneme`}
          icon="🏅"
          iconGradient="from-violet-500 via-indigo-500 to-sky-500"
          backTo="/student-v2"
          backLabel="Ana Sayfa"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/study-room')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Play size={13} fill="currentColor" /> Çalışma Odası
              </button>
              <button
                type="button"
                onClick={() => handleOpenMockModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Plus size={14} /> Manuel Deneme Gir
              </button>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <BookOpen size={14} /> Deneme Kitabı Ekle
              </button>
            </div>
          }
        />

        {isEmpty ? (
          <EmptyState
            icon="🏅"
            title="Henüz Deneme Sınavı Kaydınız Yok"
            description="Manuel olarak deneme netlerinizi girebilir veya takip etmek istediğiniz bir deneme kitabı ekleyebilirsiniz."
            action={
              <button
                type="button"
                onClick={() => handleOpenMockModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <Plus size={15} /> İlk Denemeyi Ekle
              </button>
            }
          />
        ) : (
          <>
            {/* 3-Tab Segmented Bar */}
            <div className="grid grid-cols-3 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:p-2">
              {TABS.map((t) => {
                const Icon = t.icon;
                const isActive = activeMainTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveMainTab(t.id)}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {activeMainTab === 'exams' && (
              <ExamsListTabPanel
                overallStats={overallStats}
                allExamsList={allExamsList}
                displayedExams={displayedExams}
                activeSection={activeSection}
                setActiveSection={setActiveSection}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                viewMode={viewMode}
                setViewMode={setViewMode}
                getExamSubjectScoresForStudent={getExamSubjectScoresForStudent}
                onOpenExam={handleOpenExam}
                onOpenMockModal={handleOpenMockModal}
                onDeleteExam={handleDeleteExam}
              />
            )}

            {activeMainTab === 'charts' && (
              <ExamChartsTabPanel
                examChartData={examChartData}
                examSubjectChartData={examSubjectChartData}
                trendData={trendData}
                overallStats={overallStats}
                examChartViewMode={examChartViewMode}
                setExamChartViewMode={setExamChartViewMode}
                examChartMetric={examChartMetric}
                setExamChartMetric={setExamChartMetric}
                chartMetric={chartMetric}
                setChartMetric={setChartMetric}
              />
            )}

            {activeMainTab === 'mistakes' && (
              <ExamMistakesTabPanel
                examMistakeStats={examMistakeStats}
                showClassifiedQuestions={showClassifiedQuestions}
                setShowClassifiedQuestions={setShowClassifiedQuestions}
              />
            )}
          </>
        )}
      </div>

      <ManualMockModal
        open={showMockModal}
        onClose={() => setShowMockModal(false)}
        editingMockId={editingMockId}
        netRule={netRule}
        onNetRuleChange={handleNetRuleChange}
        newManualMock={newManualMock}
        setNewManualMock={setNewManualMock}
        newSubjectName={newSubjectName}
        setNewSubjectName={setNewSubjectName}
        onAddSubject={addSubjectToMock}
        onUpdateScore={updateSubjectScore}
        onRemoveSubject={removeSubjectFromMock}
        totals={totalMockStats}
        onSave={handleSaveMock}
      />

      <AddExamBookModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        newBook={newBook}
        setNewBook={setNewBook}
        isSaving={isSaving}
        onSave={handleSaveNewBook}
      />
    </PageShell>
  );
}

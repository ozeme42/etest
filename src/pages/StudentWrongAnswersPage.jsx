import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  Scissors,
  AlertCircle,
  Sparkles,
  Camera,
  BarChart3,
  Play,
  GraduationCap
} from 'lucide-react';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import LeitnerPracticeModal from '../components/quiz/runner/LeitnerPracticeModal';
import PdfQuestionSlicerModal from '../components/question-bank/PdfQuestionSlicerModal';
import { useWrongAnswers } from '../features/wrong-answers/hooks/useWrongAnswers';
import { RemedialTestsTabPanel } from '../features/wrong-answers/components/RemedialTestsTabPanel';
import CatchUpTasksPanel from '../features/wrong-answers/components/CatchUpTasksPanel';
import { SubmissionsTabPanel } from '../features/wrong-answers/components/SubmissionsTabPanel';
import { LeitnerTabPanel } from '../features/wrong-answers/components/LeitnerTabPanel';
import { NotebookTabPanel } from '../features/wrong-answers/components/NotebookTabPanel';
import { AnalyticsTabPanel } from '../features/wrong-answers/components/AnalyticsTabPanel';
import {
  AddErrorModal,
  ViewErrorModal,
  PrintBookletModal
} from '../features/wrong-answers/components/WrongAnswerModals';
import '../features/student-hubs/StudentProgressHub.css';

const TABS = [
  { id: 'remedial', label: 'Yanlışlarım', shortLabel: 'Yanlışlar', icon: Scissors, tone: 'text-rose-500' },
  { id: 'submissions', label: 'Testlerim', shortLabel: 'Testler', icon: AlertCircle, tone: 'text-amber-500' },
  { id: 'leitner', label: 'Tekrar Zamanı', shortLabel: 'Tekrar', icon: Sparkles, tone: 'text-indigo-500' },
  { id: 'notebook', label: 'Yanlış Defterim', shortLabel: 'Defter', icon: Camera, tone: 'text-fuchsia-500' },
  { id: 'analytics', label: 'Hata Analizi', shortLabel: 'Analiz', icon: BarChart3, tone: 'text-emerald-500' }
];

export default function StudentWrongAnswersPage() {
  const location = useLocation();
  const fromPath = location.state?.from;
  const wa = useWrongAnswers();
  const {
    navigate,
    currentUser,
    studentMembers,
    selectedStudent,
    setSelectedStudent,
    activeStudent,
    currentStudentId,
    studentGradeName,
    submissions,
    activeMainTab,
    setActiveMainTab,
    reviewFilter,
    setReviewFilter,
    selectedSubject,
    setSelectedSubject,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    wrongOnlyFilter,
    setWrongOnlyFilter,
    viewMode,
    setViewMode,
    remedialViewMode,
    setRemedialViewMode,
    remedialTests,
    unreviewedSubmissions,
    reviewedSubmissions,
    currentTabBaseList,
    availableBooks,
    selectedBookId,
    setSelectedBookId,
    selectedBook,
    bookMistakesViewMode,
    setBookMistakesViewMode,
    filteredTestSubmissions,
    bookSequentialMistakes,
    paginatedSubmissions,
    currentPage,
    setCurrentPage,
    totalSubmissionsPages,
    totalSubmissionsCount,
    pageSize,
    setPageSize,
    totalWrongQuestionsCount,
    totalBlankQuestionsCount,
    allFlatWrongQuestions,
    remedialTestsLeitnerData,
    selectedLeitnerBoxLevel,
    setSelectedLeitnerBoxLevel,
    studentErrors,
    paginatedNotebookErrors,
    notebookPage,
    setNotebookPage,
    totalNotebookPages,
    totalNotebookCount,
    notebookPageSize,
    setNotebookPageSize,
    notebookStatusFilter,
    setNotebookStatusFilter,
    notebookSearchQuery,
    setNotebookSearchQuery,
    overallMistakeStats,
    showClassifiedQuestions,
    setShowClassifiedQuestions,
    isSlicerModalOpen,
    setIsSlicerModalOpen,
    isLeitnerModalOpen,
    setIsLeitnerModalOpen,
    leitnerPracticeQuestions,
    setLeitnerPracticeQuestions,
    showAddModal,
    setShowAddModal,
    viewingErrorModal,
    setViewingErrorModal,
    showPrintModal,
    setShowPrintModal,
    programToast,
    openDaySelectorId,
    setOpenDaySelectorId,
    newErrorForm,
    setNewErrorForm,
    handleAddTestToProgram,
    handleAddSpacedRepetitionPlan,
    handlePracticeTestMistakes,
    handleDeleteRemedialTest,
    toggleSubmissionReviewed,
    handleOpenReview,
    handleOpenAddModal,
    handleImageUpload,
    handleSaveNewError,
    handleToggleErrorResolved,
    handleDeleteErrorRecord,
    handleExportCSV
  } = wa;

  const isTeacher = currentUser?.role !== 'student';

  return (
    <PageShell>
      <div className="spg spg-page">
        <PageHeader
          embeddedVariant="progress"
          title="Yanlışlarım & Tekrar"
          subtitle={`${activeStudent?.name || 'Öğrenci'} · Yanlışlarını tekrar et, eksiklerini kapat`}
          icon="🎯"
          iconGradient="from-rose-500 via-orange-500 to-amber-500"
          backTo={fromPath || (isTeacher ? '/teacher' : '/student-v2')}
          backLabel={
            fromPath ? 'Gelişim Merkezi' : isTeacher ? 'Öğretmen Paneli' : 'Ana Sayfa'
          }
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
                onClick={() => setIsSlicerModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Scissors size={14} /> PDF Soru Kırp
              </button>
              <button
                type="button"
                onClick={() => handleOpenAddModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Camera size={14} /> Hata Fotoğrafı Ekle
              </button>
            </div>
          }
        />

        {/* Teacher Student Picker */}
        {isTeacher && studentMembers.length > 0 && (
          <div className="spg-picker">
            <span className="spg-picker-label">
              <GraduationCap size={15} className="text-indigo-500" /> Öğrenci Seçimi:
            </span>
            <select
              value={selectedStudent?.id || ''}
              onChange={(e) => {
                const st = studentMembers.find((u) => String(u.id) === String(e.target.value));
                if (st) setSelectedStudent(st);
              }}
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-extrabold outline-none cursor-pointer"
            >
              {studentMembers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Toast */}
        {programToast && (
          <div className="spg-toast bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 font-extrabold">
            {programToast}
          </div>
        )}

        {/* 4 Summary KPI StatCards */}
        <div className="spg-kpi-grid">
          <StatCard
            label="Tekrar Testlerim"
            value={remedialTests.length}
            subtext="Sana özel & atanan testler"
            icon={<Scissors size={18} />}
            tone="rose"
          />
          <StatCard
            label="Toplam Yanlış"
            value={totalWrongQuestionsCount}
            subtext={`${unreviewedSubmissions.length} kontrol bekleyen`}
            icon="❌"
            tone="amber"
          />
          <StatCard
            label="Boş Bırakılan"
            value={totalBlankQuestionsCount}
            subtext="Tamamlanmamış sorular"
            icon="⚪"
            tone="sky"
          />
          <StatCard
            label="Yanlış Defterim"
            value={studentErrors.length}
            subtext="Kayıtlı fotoğraf & not"
            icon={<Camera size={18} />}
            tone="fuchsia"
          />
        </div>

        {/* Yanlışlar ve tekrar sekmeleri */}
        <div className="spg-tabs" role="tablist" aria-label="Yanlışlar ve tekrar bölümleri">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = activeMainTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveMainTab(t.id)}
                className={`spg-tab${isActive ? ' is-active' : ''}`}
              >
                <Icon aria-hidden="true" className={isActive ? '' : t.tone} />
                <span className="spg-tab-short">{t.shortLabel}</span>
                <span className="spg-tab-full">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {activeMainTab === 'remedial' && (
          <div className="flex flex-col gap-4">
            <CatchUpTasksPanel
              studentId={currentStudentId}
              selectedStudent={activeStudent}
              onOpenNotebook={() => setActiveMainTab('notebook')}
            />
            <RemedialTestsTabPanel
              remedialTests={remedialTests}
              submissions={submissions}
              currentUser={currentUser}
              currentStudentId={currentStudentId}
              remedialViewMode={remedialViewMode}
              setRemedialViewMode={setRemedialViewMode}
              openDaySelectorId={openDaySelectorId}
              setOpenDaySelectorId={setOpenDaySelectorId}
              onOpenSlicer={() => setIsSlicerModalOpen(true)}
              onAddTestToProgram={handleAddTestToProgram}
              onAddSpacedPlan={handleAddSpacedRepetitionPlan}
              onPracticeMistakes={handlePracticeTestMistakes}
              onDeleteRemedialTest={handleDeleteRemedialTest}
              onNavigate={navigate}
            />
          </div>
        )}

        {activeMainTab === 'submissions' && (
          <SubmissionsTabPanel
            reviewFilter={reviewFilter}
            setReviewFilter={setReviewFilter}
            unreviewedCount={unreviewedSubmissions.length}
            reviewedCount={reviewedSubmissions.length}
            currentTabBaseList={currentTabBaseList}
            availableBooks={availableBooks}
            selectedBookId={selectedBookId}
            setSelectedBookId={setSelectedBookId}
            selectedBook={selectedBook}
            bookMistakesViewMode={bookMistakesViewMode}
            setBookMistakesViewMode={setBookMistakesViewMode}
            selectedSubject={selectedSubject}
            setSelectedSubject={setSelectedSubject}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            wrongOnlyFilter={wrongOnlyFilter}
            setWrongOnlyFilter={setWrongOnlyFilter}
            sortBy={sortBy}
            setSortBy={setSortBy}
            viewMode={viewMode}
            setViewMode={setViewMode}
            filteredTestSubmissions={filteredTestSubmissions}
            paginatedSubmissions={paginatedSubmissions}
            bookSequentialMistakes={bookSequentialMistakes}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            totalSubmissionsPages={totalSubmissionsPages}
            totalSubmissionsCount={totalSubmissionsCount}
            pageSize={pageSize}
            setPageSize={setPageSize}
            onToggleReviewed={toggleSubmissionReviewed}
            onOpenReview={handleOpenReview}
            onOpenPrint={() => setShowPrintModal(true)}
            onExportCSV={handleExportCSV}
          />
        )}

        {activeMainTab === 'leitner' && (
          <LeitnerTabPanel
            remedialTestsLeitnerData={remedialTestsLeitnerData}
            selectedLeitnerBoxLevel={selectedLeitnerBoxLevel}
            setSelectedLeitnerBoxLevel={setSelectedLeitnerBoxLevel}
            allFlatWrongQuestions={allFlatWrongQuestions}
            currentStudentId={currentStudentId}
            onStartLeitnerModal={(qs) => {
              setLeitnerPracticeQuestions(qs);
              setIsLeitnerModalOpen(true);
            }}
            onNavigate={navigate}
          />
        )}

        {activeMainTab === 'notebook' && (
          <NotebookTabPanel
            studentErrors={studentErrors}
            paginatedNotebookErrors={paginatedNotebookErrors}
            selectedSubject={selectedSubject}
            setSelectedSubject={setSelectedSubject}
            notebookStatusFilter={notebookStatusFilter}
            setNotebookStatusFilter={setNotebookStatusFilter}
            notebookSearchQuery={notebookSearchQuery}
            setNotebookSearchQuery={setNotebookSearchQuery}
            notebookPage={notebookPage}
            setNotebookPage={setNotebookPage}
            totalNotebookPages={totalNotebookPages}
            totalNotebookCount={totalNotebookCount}
            notebookPageSize={notebookPageSize}
            setNotebookPageSize={setNotebookPageSize}
            onOpenAddModal={handleOpenAddModal}
            onViewError={setViewingErrorModal}
            onToggleResolved={handleToggleErrorResolved}
            onDeleteError={handleDeleteErrorRecord}
          />
        )}

        {activeMainTab === 'analytics' && (
          <AnalyticsTabPanel
            overallMistakeStats={overallMistakeStats}
            showClassifiedQuestions={showClassifiedQuestions}
            setShowClassifiedQuestions={setShowClassifiedQuestions}
          />
        )}
      </div>

      {isLeitnerModalOpen && leitnerPracticeQuestions.length > 0 && (
        <LeitnerPracticeModal
          isOpen={isLeitnerModalOpen}
          onClose={() => {
            setIsLeitnerModalOpen(false);
            setLeitnerPracticeQuestions([]);
          }}
          questions={leitnerPracticeQuestions}
          studentId={currentStudentId}
        />
      )}

      {isSlicerModalOpen && (
        <PdfQuestionSlicerModal
          isOpen={isSlicerModalOpen}
          onClose={() => setIsSlicerModalOpen(false)}
          defaultSubject={selectedSubject !== 'Tümü' ? selectedSubject : 'Matematik'}
          defaultGrade={studentGradeName}
          defaultStudentId={currentStudentId}
        />
      )}

      <AddErrorModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        newErrorForm={newErrorForm}
        setNewErrorForm={setNewErrorForm}
        onImageUpload={handleImageUpload}
        onSave={handleSaveNewError}
      />

      <ViewErrorModal
        errItem={viewingErrorModal}
        onClose={() => setViewingErrorModal(null)}
        onToggleResolved={handleToggleErrorResolved}
        onDelete={handleDeleteErrorRecord}
      />

      <PrintBookletModal
        open={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        activeStudent={activeStudent}
        selectedBook={selectedBook}
        bookSequentialMistakes={bookSequentialMistakes}
        onExportCSV={() => handleExportCSV(selectedBook?.title, filteredTestSubmissions)}
      />
    </PageShell>
  );
}

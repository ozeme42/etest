import React, { useMemo, useState, lazy, Suspense } from 'react';
import {
  BookOpen,
  ArrowLeft,
  Lock,
  Target,
  BarChart2,
  FileText,
  Scissors,
  ClipboardList,
  Settings,
  CheckCircle2,
  Award,
  Clock,
  Play,
  PlayCircle,
  Columns2,
  Maximize2,
  X
} from 'lucide-react';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import ManualTestModal from '../components/ManualTestModal';
import { useBookDetails } from '../features/book-details/hooks/useBookDetails';
import { BookFocusQueueView } from '../features/book-details/components/BookFocusQueueView';
import { BookTestsAccordionView } from '../features/book-details/components/BookTestsAccordionView';
import {
  BulkSettingsModal,
  SingleTestEditModal,
  TestMistakeModal
} from '../features/book-details/components/BookDetailsModals';

const PdfViewerPanel = lazy(() => import('../components/PdfViewerPanel'));
const PdfQuestionSlicerModal = lazy(() => import('../components/question-bank/PdfQuestionSlicerModal'));
const BookAnalyticsTabView = lazy(() =>
  import('../features/book-details/components/BookAnalyticsTabView').then((m) => ({
    default: m.BookAnalyticsTabView
  }))
);

export default function StudentBookDetailsPage() {
  const bd = useBookDetails();
  const {
    navigate,
    currentUser,
    isTeacherViewing,
    studentId,
    book,
    bookData,
    isDataLoading,
    subjectProgress,
    filteredSubjectProgress,
    nextIncompleteTest,
    allFocusedTests,
    filteredFocusedTests,
    pendingFocusCount,
    completedFocusCount,
    totals,
    subjectChartData,
    currentChartSubjectObj,
    currentChartTopicObj,
    bookMistakeStats,
    activeBookTab,
    setActiveBookTab,
    testSearchQuery,
    setTestSearchQuery,
    testStatusFilter,
    setTestStatusFilter,
    isFocusMode,
    handleToggleFocusMode,
    focusTestFilter,
    setFocusTestFilter,
    openSubjects,
    openTopics,
    toggleSubject,
    toggleTopic,
    expandAllSubjects,
    collapseAllSubjects,
    selectedChartSubject,
    setSelectedChartSubject,
    selectedChartTopic,
    setSelectedChartTopic,
    bookChartMetric,
    setBookChartMetric,
    showBookPdf,
    setShowBookPdf,
    feedbackToast,
    mistakeModalTest,
    setMistakeModalTest,
    manualTestModalData,
    setManualTestModalData,
    isEditTestModalOpen,
    setIsEditTestModalOpen,
    editingTest,
    editTestFormData,
    setEditTestFormData,
    isBulkSettingsModalOpen,
    setIsBulkSettingsModalOpen,
    bulkSettings,
    setBulkSettings,
    isSavingBulk,
    isSlicerModalOpen,
    setIsSlicerModalOpen,
    handleOpenEditTest,
    handleSaveEditTest,
    handleOpenManualTest,
    handleStartInStudyRoom,
    handleReviewTest,
    handleSaveBulkSettings,
    handleAssignMistakeInModal,
    handleResetTestResult
  } = bd;

  const [isPdfSplitView, setIsPdfSplitView] = useState(true);

  const mistakesByTestMap = useMemo(() => {
    const map = {};
    (bookMistakeStats?.testsWithMistakesList || []).forEach((item) => {
      if (item?.testId) map[String(item.testId)] = item;
    });
    return map;
  }, [bookMistakeStats]);

  const handleJumpToTopic = (subjId, topicId) => {
    if (openSubjects[subjId] === false) {
      toggleSubject(subjId);
    }
    if (topicId && !openTopics[topicId]) {
      toggleTopic(topicId);
    }
    setTimeout(() => {
      const targetEl = document.getElementById(topicId ? `book-topic-${topicId}` : `book-subj-${subjId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  if (!book) {
    if (isDataLoading) {
      return (
        <PageShell>
          <div className="py-20 text-center flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-4 border-[var(--color-border)] border-t-indigo-600 animate-spin" />
            <p className="text-sm font-bold text-[var(--color-text-muted)]">Kitap Yükleniyor...</p>
          </div>
        </PageShell>
      );
    }
    return (
      <PageShell>
        <div className="py-16 text-center flex flex-col items-center gap-4">
          <div className="text-4xl">📚</div>
          <h3 className="m-0 text-lg font-extrabold text-[var(--color-text)]">İçerik Bulunamadı</h3>
          <p className="m-0 text-sm text-[var(--color-text-muted)] max-w-md">
            Aradığınız kitap veya test haritası bulunamadı veya silinmiş olabilir.
          </p>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <ArrowLeft size={16} /> Kitaplarıma Dön
          </button>
        </div>
      </PageShell>
    );
  }

  if (!bookData.hasAccess && !isDataLoading && currentUser?.role === 'student' && !isTeacherViewing) {
    return (
      <PageShell>
        <div className="py-16 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <Lock size={30} />
          </div>
          <h2 className="m-0 text-xl font-black text-[var(--color-text)]">
            Bu Kitap Size Atanmamıştır
          </h2>
          <p className="m-0 text-sm text-[var(--color-text-muted)] max-w-md">
            Yalnızca size veya sınıfınıza tanımlanan kitapların testlerini çözebilirsiniz.
          </p>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-extrabold cursor-pointer"
          >
            <ArrowLeft size={16} /> Kitaplarıma Dön
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-5">
        <PageHeader
          title={book.title}
          subtitle={`${book.publisher || 'Yayın'} · ${totals.overallCompleted}/${totals.overallTotal} Test Tamamlandı`}
          icon="📖"
          iconGradient="from-indigo-500 via-violet-500 to-pink-500"
          backTo={isTeacherViewing ? '/books' : '/student/books'}
          backLabel={isTeacherViewing ? 'Kitap Yönetimi' : 'Kitaplarım'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFocusMode}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer border transition-all ${
                  isFocusMode
                    ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text)]'
                }`}
              >
                <Target size={14} /> {isFocusMode ? 'Odak Modu: AÇIK' : 'Odak Modu'}
              </button>

              <button
                type="button"
                onClick={() => setIsSlicerModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white text-xs font-extrabold cursor-pointer shadow-sm"
              >
                <Scissors size={14} /> PDF Soru Kırp
              </button>

              <button
                type="button"
                onClick={() => handleOpenManualTest()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
              >
                <ClipboardList size={14} /> Manuel Sonuç Gir
              </button>

              {book.pdfUrl && (
                <button
                  type="button"
                  onClick={() => setShowBookPdf((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                >
                  <FileText size={14} /> {showBookPdf ? 'PDF Gizle' : 'Kitap PDF'}
                </button>
              )}

              {isTeacherViewing && (
                <button
                  type="button"
                  onClick={() => setIsBulkSettingsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                >
                  <Settings size={14} /> Toplu Ayarlar
                </button>
              )}
            </div>
          }
        />

        {feedbackToast && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-extrabold">
            {feedbackToast}
          </div>
        )}

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="Tamamlanan Test"
            value={`${totals.overallCompleted}/${totals.overallTotal}`}
            subtext={`İlerleme %${totals.overallPct}`}
            icon={<CheckCircle2 size={18} />}
            tone="emerald"
            progressPct={totals.overallPct}
          />
          <StatCard
            label="Genel Başarı"
            value={`%${totals.overallSuccessRate}`}
            subtext={`${totals.overallCorrect} D · ${totals.overallWrong} Y · ${totals.overallBlank} B`}
            icon={<Award size={18} />}
            tone="indigo"
          />
          <StatCard
            label="Çözülen Soru"
            value={totals.totalQ}
            subtext="Toplam değerlendirilen"
            icon={<BookOpen size={18} />}
            tone="sky"
          />
          <StatCard
            label="Kalan Süre"
            value={bookData.remainingDays !== null ? `${bookData.remainingDays} Gün` : 'Süresiz'}
            subtext={bookData.targetDueDate ? 'Hedef teslim' : 'Esnek çalışma'}
            icon={<Clock size={18} />}
            tone="amber"
          />
        </div>

        {/* Optional Sticky Split Workspace when PDF is open */}
        <div
          className={
            showBookPdf && book.pdfUrl && isPdfSplitView
              ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
              : 'flex flex-col gap-5'
          }
        >
          {showBookPdf && book.pdfUrl && (
            <div
              className={
                isPdfSplitView
                  ? 'xl:col-span-6 xl:sticky xl:top-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-md'
                  : 'bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm'
              }
            >
              <div className="px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text)] truncate">
                  <FileText size={14} className="text-indigo-500 shrink-0" />
                  <span className="truncate">E-Kitap Çalışma Alanı</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPdfSplitView((v) => !v)}
                    className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[11px] font-extrabold text-[var(--color-text)] cursor-pointer hover:border-indigo-400"
                    title={isPdfSplitView ? 'Tam Genişliğe Geç' : 'Yan Yana Bölünmüş Görünüme Geç'}
                  >
                    {isPdfSplitView ? <Maximize2 size={12} /> : <Columns2 size={12} />}
                    {isPdfSplitView ? 'Tam Genişlik' : 'Yan Yana'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBookPdf(false)}
                    className="p-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-rose-500 cursor-pointer"
                    title="PDF Panelini Kapat"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
              <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-[var(--color-text-muted)]">PDF yükleniyor...</div>}>
                <PdfViewerPanel pdfUrl={book.pdfUrl} title={book.title} defaultOpen={true} />
              </Suspense>
            </div>
          )}

          <div className={showBookPdf && book.pdfUrl && isPdfSplitView ? 'xl:col-span-6 flex flex-col gap-5 min-w-0' : 'flex flex-col gap-5 min-w-0'}>
            {/* Quick Continue / Next Up Card (Always available on Tests tab when not in Focus Mode) */}
            {activeBookTab === 'tests' && !isFocusMode && nextIncompleteTest && (
              <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-600/12 via-violet-600/10 to-fuchsia-600/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <PlayCircle size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                        Kaldığın Yer · Sıradaki Test
                      </span>
                      <span className="text-[11px] font-bold text-[var(--color-text-muted)] truncate">
                        {nextIncompleteTest.subject?.name}
                        {nextIncompleteTest.topic?.name ? ` › ${nextIncompleteTest.topic.name}` : ''}
                      </span>
                    </div>
                    <h3 className="m-0 mt-1 text-sm sm:text-base font-black text-[var(--color-text)] truncate">
                      {nextIncompleteTest.test?.name}
                    </h3>
                    <p className="m-0 text-[11px] font-bold text-[var(--color-text-muted)]">
                      {nextIncompleteTest.test?.questionCount || 20} Soru · Kitapta kalan{' '}
                      {Math.max(0, (totals.overallTotal || 0) - (totals.overallCompleted || 0))} test
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenManualTest(
                        nextIncompleteTest.test,
                        nextIncompleteTest.subject?.name,
                        nextIncompleteTest.topic?.name
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer hover:border-indigo-400"
                  >
                    <ClipboardList size={13} /> Optik Gir
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleStartInStudyRoom(
                        nextIncompleteTest.test,
                        nextIncompleteTest.subject?.name,
                        nextIncompleteTest.topic?.name
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 text-white text-xs font-extrabold cursor-pointer shadow-xs hover:brightness-105"
                  >
                    <Play size={12} fill="currentColor" /> Çalışma Odası
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/book-quiz/${nextIncompleteTest.test.id}?studentId=${studentId}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold cursor-pointer shadow-sm hover:brightness-105"
                  >
                    <PlayCircle size={14} /> Hemen Çöz
                  </button>
                </div>
              </div>
            )}

            {/* 2-Tab Bar */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveBookTab('tests')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
                  activeBookTab === 'tests'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <BookOpen size={15} /> Testler &amp; Üniteler
              </button>
              <button
                type="button"
                onClick={() => setActiveBookTab('analytics')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
                  activeBookTab === 'analytics'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <BarChart2 size={15} /> Analiz &amp; Hata Teşhisi
              </button>
            </div>

            {/* Tab Views */}
            {activeBookTab === 'tests' ? (
              isFocusMode ? (
                <BookFocusQueueView
                  focusTestFilter={focusTestFilter}
                  setFocusTestFilter={setFocusTestFilter}
                  pendingFocusCount={pendingFocusCount}
                  completedFocusCount={completedFocusCount}
                  allFocusedCount={allFocusedTests.length}
                  filteredFocusedTests={filteredFocusedTests}
                  nextIncompleteTest={nextIncompleteTest}
                  studentId={studentId}
                  onStartQuiz={(testId) => navigate(`/book-quiz/${testId}?studentId=${studentId}`)}
                  onStartStudyRoom={handleStartInStudyRoom}
                  onOpenManualTest={handleOpenManualTest}
                  onReviewTest={handleReviewTest}
                />
              ) : (
                <BookTestsAccordionView
                  filteredSubjectProgress={filteredSubjectProgress}
                  testSearchQuery={testSearchQuery}
                  setTestSearchQuery={setTestSearchQuery}
                  testStatusFilter={testStatusFilter}
                  setTestStatusFilter={setTestStatusFilter}
                  openSubjects={openSubjects}
                  openTopics={openTopics}
                  onToggleSubject={toggleSubject}
                  onToggleTopic={toggleTopic}
                  onExpandAll={expandAllSubjects}
                  onCollapseAll={collapseAllSubjects}
                  onJumpToTopic={handleJumpToTopic}
                  mistakesByTestMap={mistakesByTestMap}
                  onOpenMistakeModal={setMistakeModalTest}
                  isTeacherViewing={isTeacherViewing}
                  onStartStudyRoom={handleStartInStudyRoom}
                  onStartQuiz={(testId) => navigate(`/book-quiz/${testId}?studentId=${studentId}`)}
                  onOpenManualTest={handleOpenManualTest}
                  onReviewTest={handleReviewTest}
                  onOpenEditTest={handleOpenEditTest}
                  onResetTestResult={handleResetTestResult}
                />
              )
            ) : (
              <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-[var(--color-text-muted)]">Analiz yükleniyor...</div>}>
                <BookAnalyticsTabView
                  subjectProgress={subjectProgress}
                  subjectChartData={subjectChartData}
                  selectedChartSubject={selectedChartSubject}
                  setSelectedChartSubject={setSelectedChartSubject}
                  selectedChartTopic={selectedChartTopic}
                  setSelectedChartTopic={setSelectedChartTopic}
                  currentChartSubjectObj={currentChartSubjectObj}
                  currentChartTopicObj={currentChartTopicObj}
                  bookChartMetric={bookChartMetric}
                  setBookChartMetric={setBookChartMetric}
                  bookMistakeStats={bookMistakeStats}
                  onOpenMistakeModal={setMistakeModalTest}
                />
              </Suspense>
            )}
          </div>
        </div>
      </div>

      <BulkSettingsModal
        open={isBulkSettingsModalOpen}
        onClose={() => setIsBulkSettingsModalOpen(false)}
        subjectProgress={subjectProgress}
        bulkSettings={bulkSettings}
        setBulkSettings={setBulkSettings}
        isSavingBulk={isSavingBulk}
        onSave={handleSaveBulkSettings}
      />

      <SingleTestEditModal
        open={isEditTestModalOpen}
        editingTest={editingTest}
        onClose={() => setIsEditTestModalOpen(false)}
        editTestFormData={editTestFormData}
        setEditTestFormData={setEditTestFormData}
        onSave={handleSaveEditTest}
      />

      <TestMistakeModal
        mistakeModalTest={mistakeModalTest}
        onClose={() => setMistakeModalTest(null)}
        onAssignReason={handleAssignMistakeInModal}
      />

      <ManualTestModal
        isOpen={manualTestModalData.isOpen}
        initialData={manualTestModalData.data}
        onClose={() => setManualTestModalData({ isOpen: false, data: null })}
      />

      {isSlicerModalOpen && (
        <Suspense fallback={null}>
          <PdfQuestionSlicerModal
            isOpen={isSlicerModalOpen}
            onClose={() => setIsSlicerModalOpen(false)}
            mode="mistakes"
            initialBook={book}
            initialPdfUrl={book?.pdfUrl}
            studentId={studentId || currentUser?.id}
            subject={book?.subject || 'Matematik'}
            grade={book?.grade ? `${book.grade}. Sınıf` : '8. Sınıf'}
          />
        </Suspense>
      )}
    </PageShell>
  );
}

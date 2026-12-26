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
import ManualTestModal from '../components/ManualTestModal';
import { useBookDetails } from '../features/book-details/hooks/useBookDetails';
import { BookFocusQueueView } from '../features/book-details/components/BookFocusQueueView';
import { BookTestsAccordionView } from '../features/book-details/components/BookTestsAccordionView';
import {
  BulkSettingsModal,
  SingleTestEditModal,
  TestMistakeModal
} from '../features/book-details/components/BookDetailsModals';
import './StudentBookDetailsPage.css';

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
    canResetTestResult,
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

  const backTo = isTeacherViewing ? '/books' : '/student/books';
  const backLabel = isTeacherViewing ? 'Kitap Yönetimi' : 'Kitaplarım';

  if (!book) {
    if (isDataLoading) {
      return (
        <div className="sbd-page">
          <div className="sbd-shell">
            <div className="sbd-state">
              <div className="sbd-spin" aria-hidden="true" />
              <p className="sbd-state-sub">Kitap Yükleniyor...</p>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="sbd-page">
        <div className="sbd-shell">
          <div className="sbd-state">
            <div className="sbd-state-emoji" aria-hidden="true">📚</div>
            <h3 className="sbd-state-title">İçerik Bulunamadı</h3>
            <p className="sbd-state-sub">
              Aradığınız kitap veya test haritası bulunamadı ya da silinmiş olabilir.
            </p>
            <button type="button" onClick={() => navigate('/student/books')} className="sbd-state-btn">
              <ArrowLeft size={15} aria-hidden="true" /> Kitaplarıma Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!bookData.hasAccess && !isDataLoading && currentUser?.role === 'student' && !isTeacherViewing) {
    return (
      <div className="sbd-page">
        <div className="sbd-shell">
          <div className="sbd-state">
            <div className="sbd-state-ico" aria-hidden="true">
              <Lock size={26} />
            </div>
            <h3 className="sbd-state-title">Bu Kitap Size Atanmamıştır</h3>
            <p className="sbd-state-sub">
              Yalnızca size veya sınıfınıza tanımlanan kitapların testlerini çözebilirsiniz.
            </p>
            <button type="button" onClick={() => navigate('/student/books')} className="sbd-state-btn">
              <ArrowLeft size={15} aria-hidden="true" /> Kitaplarıma Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sbd-page">
      <div className="sbd-shell">
        {/* ── Kompakt üst bar ── */}
        <header className="sbd-topbar">
          <button type="button" onClick={() => navigate(backTo)} className="sbd-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          <span className="sbd-topmeta">
            <BookOpen size={13} aria-hidden="true" />
            <span>{isTeacherViewing ? 'Öğretmen görünümü' : 'Kitap Detayı'}</span>
          </span>
        </header>

        {/* ── Gradyan kitap hero'su ── */}
        <section className="sbd-hero" aria-label="Kitap özeti">
          <div className="sbd-hero-main">
            <span className="sbd-hero-eyebrow">📖 Kitap Detayı</span>
            <h1 className="sbd-hero-title">{book.title}</h1>
            <p className="sbd-hero-sub">
              {book.publisher || 'Yayın'} · {totals.overallCompleted}/{totals.overallTotal} test tamamlandı
            </p>
            <div className="sbd-hero-chips">
              <span className="sbd-hero-chip">
                <CheckCircle2 size={11} aria-hidden="true" /> {totals.overallCompleted}/{totals.overallTotal} test
              </span>
              <span className="sbd-hero-chip">🎯 %{totals.overallSuccessRate} başarı</span>
              <span className="sbd-hero-chip">{totals.totalQ} soru</span>
              {isFocusMode && <span className="sbd-hero-chip is-focus">🎯 Odak modu</span>}
            </div>
          </div>

          <div className="sbd-hero-side">
            <div className="sbd-hero-progress" title="Genel kitap ilerlemesi">
              <span className="sbd-hero-progress-ico" aria-hidden="true">
                <Target size={17} />
              </span>
              <strong>%{totals.overallPct}</strong>
              <span>Tamamlanma</span>
            </div>

            <div className="sbd-hero-actions">
              <button
                type="button"
                onClick={handleToggleFocusMode}
                className={`sbd-hbtn is-focus${isFocusMode ? ' is-on' : ''}`}
                aria-pressed={isFocusMode}
              >
                <Target size={13} aria-hidden="true" />
                <span>{isFocusMode ? 'Odak: Açık' : 'Odak Modu'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSlicerModalOpen(true)}
                className="sbd-hbtn"
              >
                <Scissors size={13} aria-hidden="true" />
                <span>PDF Kırp</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenManualTest()}
                className="sbd-hbtn"
              >
                <ClipboardList size={13} aria-hidden="true" />
                <span>Manuel Gir</span>
              </button>

              {book.pdfUrl && (
                <button
                  type="button"
                  onClick={() => setShowBookPdf((v) => !v)}
                  className={`sbd-hbtn${showBookPdf ? ' is-on-soft' : ''}`}
                  aria-pressed={showBookPdf}
                >
                  <FileText size={13} aria-hidden="true" />
                  <span>{showBookPdf ? 'PDF Gizle' : 'Kitap PDF'}</span>
                </button>
              )}

              {isTeacherViewing && (
                <button
                  type="button"
                  onClick={() => setIsBulkSettingsModalOpen(true)}
                  className="sbd-hbtn"
                >
                  <Settings size={13} aria-hidden="true" />
                  <span>Toplu Ayarlar</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── 4 özet KPI kartı ── */}
        <div className="sbd-stats">
          <div className="sbd-stat">
            <span className="sbd-stat-ico is-emerald" aria-hidden="true">
              <CheckCircle2 size={16} />
            </span>
            <div className="sbd-stat-body">
              <span className="sbd-stat-val">
                {totals.overallCompleted}/{totals.overallTotal}
              </span>
              <span className="sbd-stat-label">Tamamlanan Test</span>
              <span className="sbd-stat-sub">İlerleme %{totals.overallPct}</span>
              <span className="sbd-stat-bar" aria-hidden="true">
                <span style={{ width: `${Math.min(100, Math.max(0, totals.overallPct))}%` }} />
              </span>
            </div>
          </div>

          <div className="sbd-stat">
            <span className="sbd-stat-ico is-indigo" aria-hidden="true">
              <Award size={16} />
            </span>
            <div className="sbd-stat-body">
              <span className="sbd-stat-val">%{totals.overallSuccessRate}</span>
              <span className="sbd-stat-label">Genel Başarı</span>
              <span className="sbd-stat-sub">
                {totals.overallCorrect} D · {totals.overallWrong} Y · {totals.overallBlank} B
              </span>
            </div>
          </div>

          <div className="sbd-stat">
            <span className="sbd-stat-ico is-sky" aria-hidden="true">
              <BookOpen size={16} />
            </span>
            <div className="sbd-stat-body">
              <span className="sbd-stat-val">{totals.totalQ}</span>
              <span className="sbd-stat-label">Çözülen Soru</span>
              <span className="sbd-stat-sub">Toplam değerlendirilen</span>
            </div>
          </div>

          <div className="sbd-stat">
            <span className="sbd-stat-ico is-amber" aria-hidden="true">
              <Clock size={16} />
            </span>
            <div className="sbd-stat-body">
              <span className="sbd-stat-val">
                {bookData.remainingDays !== null ? `${bookData.remainingDays} Gün` : 'Süresiz'}
              </span>
              <span className="sbd-stat-label">Kalan Süre</span>
              <span className="sbd-stat-sub">{bookData.targetDueDate ? 'Hedef teslim' : 'Esnek çalışma'}</span>
            </div>
          </div>
        </div>

        {feedbackToast && (
          <div className="sbd-toast" role="status">
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{feedbackToast}</span>
          </div>
        )}

        {/* ── PDF + İçerik çalışma alanı ── */}
        <div className={`sbd-work${showBookPdf && book.pdfUrl && isPdfSplitView ? ' is-split' : ''}`}>
          {showBookPdf && book.pdfUrl && (
            <div className="sbd-pdf">
              <div className="sbd-pdf-head">
                <div className="sbd-pdf-title">
                  <FileText size={14} aria-hidden="true" />
                  <span>E-Kitap Çalışma Alanı</span>
                </div>
                <div className="sbd-pdf-tools">
                  <button
                    type="button"
                    onClick={() => setIsPdfSplitView((v) => !v)}
                    className="sbd-chipbtn sbd-split-toggle"
                    title={isPdfSplitView ? 'Tam Genişliğe Geç' : 'Yan Yana Bölünmüş Görünüme Geç'}
                  >
                    {isPdfSplitView ? <Maximize2 size={12} aria-hidden="true" /> : <Columns2 size={12} aria-hidden="true" />}
                    <span>{isPdfSplitView ? 'Tam Genişlik' : 'Yan Yana'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBookPdf(false)}
                    className="sbd-iconbtn is-muted"
                    title="PDF Panelini Kapat"
                    aria-label="PDF Panelini Kapat"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <Suspense fallback={<div className="sbd-loading">PDF yükleniyor...</div>}>
                <PdfViewerPanel pdfUrl={book.pdfUrl} title={book.title} defaultOpen={true} />
              </Suspense>
            </div>
          )}

          <div className="sbd-main">
            {/* ── Kaldığın Yer / Sıradaki Test kartı ── */}
            {activeBookTab === 'tests' && !isFocusMode && nextIncompleteTest && (
              <section className="sbd-next" aria-label="Sıradaki test">
                <div className="sbd-next-main">
                  <div className="sbd-next-chips">
                    <span className="sbd-next-chip is-solid">
                      <PlayCircle size={11} aria-hidden="true" /> Kaldığın Yer · Sıradaki Test
                    </span>
                    <span className="sbd-next-chip">
                      {nextIncompleteTest.subject?.name}
                      {nextIncompleteTest.topic?.name ? ` › ${nextIncompleteTest.topic.name}` : ''}
                    </span>
                  </div>
                  <h2 className="sbd-next-title">{nextIncompleteTest.test?.name}</h2>
                  <p className="sbd-next-sub">
                    <span>{nextIncompleteTest.test?.questionCount || 20} Soru</span>
                    <span>·</span>
                    <strong>
                      Kitapta kalan {Math.max(0, (totals.overallTotal || 0) - (totals.overallCompleted || 0))} test
                    </strong>
                  </p>
                </div>

                <div className="sbd-next-actions">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenManualTest(
                        nextIncompleteTest.test,
                        nextIncompleteTest.subject?.name,
                        nextIncompleteTest.topic?.name
                      )
                    }
                    className="sbd-next-btn is-glass"
                  >
                    <ClipboardList size={13} aria-hidden="true" /> Optik Gir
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
                    className="sbd-next-btn is-amber"
                  >
                    <Play size={12} fill="currentColor" aria-hidden="true" /> Çalışma Odası
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/book-quiz/${nextIncompleteTest.test.id}?studentId=${studentId}`)}
                    className="sbd-next-btn is-primary"
                  >
                    <PlayCircle size={14} aria-hidden="true" /> Hemen Çöz
                  </button>
                </div>
              </section>
            )}

            {/* ── Yapışkan sekmeler ── */}
            <nav className="sbd-tabs-wrap" aria-label="Kitap sekmeleri">
              <div className="sbd-tabs" role="tablist" aria-label="Kitap görünümü">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeBookTab === 'tests'}
                  onClick={() => setActiveBookTab('tests')}
                  className={`sbd-tab${activeBookTab === 'tests' ? ' is-on' : ''}`}
                >
                  <BookOpen size={15} aria-hidden="true" />
                  <span className="sbd-tab-label is-short">Testler</span>
                  <span className="sbd-tab-label is-long">Testler &amp; Üniteler</span>
                  <span className="sbd-tab-badge">%{totals.overallPct}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeBookTab === 'analytics'}
                  onClick={() => setActiveBookTab('analytics')}
                  className={`sbd-tab${activeBookTab === 'analytics' ? ' is-on' : ''}`}
                >
                  <BarChart2 size={15} aria-hidden="true" />
                  <span className="sbd-tab-label is-short">Analiz</span>
                  <span className="sbd-tab-label is-long">Analiz &amp; Hata Teşhisi</span>
                </button>
              </div>
            </nav>

            {/* ── Sekme içerikleri ── */}
            <section key={activeBookTab} className="sbd-panel" aria-label="Kitap içeriği">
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
                    canResetTestResult={canResetTestResult}
                    onResetTestResult={handleResetTestResult}
                  />
                )
              ) : (
                <Suspense fallback={<div className="sbd-loading">Analiz yükleniyor...</div>}>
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
            </section>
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
    </div>
  );
}

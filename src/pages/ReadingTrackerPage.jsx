import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Award,
  Flame,
  Sparkles,
  Plus,
  Play,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import BulkAddBooksModal from '../components/reading/BulkAddBooksModal';
import CreateReadingScheduleModal from '../components/reading/CreateReadingScheduleModal';
import { useReadingTracker } from '../features/reading-tracker/hooks/useReadingTracker';
import ReadingActivityStrip from '../features/reading-tracker/components/ReadingActivityStrip';
import ReadingBooksTabPanel from '../features/reading-tracker/components/ReadingBooksTabPanel';
import ToReadQueueTabPanel from '../features/reading-tracker/components/ToReadQueueTabPanel';
import CompletedBooksTabPanel from '../features/reading-tracker/components/CompletedBooksTabPanel';
import {
  ReorderQueueModal,
  AddEditBookModal,
  ProgressUpdateModal,
  FinishBookModal,
  QuickLogModal,
} from '../features/reading-tracker/components/ReadingModals';

export default function ReadingTrackerPage() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const tracker = useReadingTracker();

  const {
    stats,
    readingBooks,
    toReadBooks,
    completedBooks,
    totalToReadPages,
    cumulativeRanges,
    max7DayPages,
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    isSelectMode,
    setIsSelectMode,
    selectedBookIds,
    setSelectedBookIds,
    draggedBookId,
    dragOverBookId,
    isReorderModalOpen,
    setIsReorderModalOpen,
    isAddModalOpen,
    setIsAddModalOpen,
    isBulkModalOpen,
    setIsBulkModalOpen,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    scheduleInitialBookIds,
    openScheduleModalWithIds,
    isProgressModalOpen,
    setIsProgressModalOpen,
    isFinishModalOpen,
    setIsFinishModalOpen,
    isQuickLogModalOpen,
    setIsQuickLogModalOpen,
    selectedBook,
    formState,
    actions,
  } = tracker;

  const tabs = [
    {
      id: 'reading',
      label: 'Okunanlar',
      icon: '📖',
      count: readingBooks.length,
      activeBg: 'from-pink-500 to-rose-500 shadow-pink-500/25',
    },
    {
      id: 'to_read',
      label: 'Okunacaklar',
      icon: '⏳',
      count: toReadBooks.length,
      activeBg: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
    },
    {
      id: 'completed',
      label: 'Bitenler',
      icon: '✅',
      count: completedBooks.length,
      activeBg: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
    },
  ];

  return (
    <PageShell>
      <PageHeader
        title="Kitap Okuma Takibi"
        subtitle="Düzenli kitap oku, sayfalarını kaydet, okuma planını oluştur ve serini koru"
        icon="📖"
        iconGradient="from-pink-500 to-rose-500 shadow-pink-500/30"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-extrabold shadow-sm shadow-amber-500/25 hover:brightness-105 cursor-pointer"
            >
              <Play size={12} fill="currentColor" /> Çalışma Odası
            </button>
            <button
              type="button"
              onClick={() => setIsQuickLogModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-100 text-xs font-extrabold hover:border-pink-400 cursor-pointer"
            >
              <Sparkles size={14} className="text-rose-500" /> Hızlı Sayfa Ekle
            </button>
            {stats.duplicateCount > 0 && (
              <button
                type="button"
                onClick={actions.handleCleanDuplicates}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-black cursor-pointer"
              >
                🧹 Yinelenenleri Temizle ({stats.duplicateCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => openScheduleModalWithIds(Array.from(selectedBookIds))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold cursor-pointer"
            >
              <Calendar size={14} /> Çalışma Planına Ekle
            </button>
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-500/35 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold cursor-pointer"
            >
              ⚡ Toplu Kitap Ekle
            </button>
            <button
              type="button"
              onClick={() => actions.handleOpenAdd(activeTab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black shadow-md shadow-pink-500/30 hover:brightness-105 cursor-pointer"
            >
              <Plus size={15} /> Yeni Kitap Ekle
            </button>
          </div>
        }
      />

      {/* 4 KPI Kartı */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
        <StatCard
          label="Bugün Okunan"
          value={`${stats.todayPages || 0} sf`}
          subtext={
            stats.todayPages > 0 ? 'Harika! Bugün kitap okudun 👏' : 'Bugün henüz sayfa girmedin'
          }
          icon={<Bookmark size={16} />}
          tone="rose"
        />
        <StatCard
          label="Bu Ay"
          value={`${stats.monthPages || 0} sf`}
          subtext={`Bu ay ${stats.monthFinishedBooks || 0} kitap tamamlandı`}
          icon={<Calendar size={16} />}
          tone="indigo"
        />
        <StatCard
          label="Biten Kitaplar"
          value={`${stats.completedCount || 0} kitap`}
          subtext={`Toplam ${stats.allTimePages || 0} sayfa okundu`}
          icon={<Award size={16} />}
          tone="emerald"
        />
        <StatCard
          label="Okuma Serisi"
          value={`${stats.streak || 0} gün`}
          subtext={
            stats.streak > 0 ? 'Ateşi söndürme, devam et 🔥' : 'Bugün oku, seriyi başlat!'
          }
          icon={<Flame size={16} />}
          tone="amber"
        />
      </div>

      {/* Son 7 Günlük Sayfa Grafiği */}
      <ReadingActivityStrip last7Days={stats.last7Days} max7DayPages={max7DayPages} />

      {/* 3 Sekmeli Gezinti Çubuğu */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-slate-900/70 mb-6 w-fit">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                isActive
                  ? `bg-gradient-to-r ${tab.activeBg} text-white shadow-md`
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sekme İçerikleri */}
      {activeTab === 'reading' && (
        <ReadingBooksTabPanel
          books={readingBooks}
          viewMode={viewMode}
          setViewMode={setViewMode}
          isDark={isDark}
          onOpenAdd={actions.handleOpenAdd}
          onOpenProgress={actions.handleOpenProgress}
          onOpenFinish={actions.handleOpenFinish}
          onOpenEdit={actions.handleOpenEdit}
          onDeleteBook={actions.deleteBook}
        />
      )}

      {activeTab === 'to_read' && (
        <ToReadQueueTabPanel
          books={toReadBooks}
          totalToReadPages={totalToReadPages}
          cumulativeRanges={cumulativeRanges}
          duplicateCount={stats.duplicateCount || 0}
          viewMode={viewMode}
          setViewMode={setViewMode}
          isSelectMode={isSelectMode}
          setIsSelectMode={setIsSelectMode}
          selectedBookIds={selectedBookIds}
          setSelectedBookIds={setSelectedBookIds}
          draggedBookId={draggedBookId}
          dragOverBookId={dragOverBookId}
          isDark={isDark}
          onOpenAdd={actions.handleOpenAdd}
          onOpenBulk={() => setIsBulkModalOpen(true)}
          onOpenReorder={() => setIsReorderModalOpen(true)}
          onOpenSchedule={openScheduleModalWithIds}
          onOpenEdit={actions.handleOpenEdit}
          onDeleteBook={actions.deleteBook}
          onCleanDuplicates={actions.handleCleanDuplicates}
          onSelectAll={actions.handleSelectAllToRead}
          onToggleSelect={actions.toggleSelectBook}
          onDeleteSelected={actions.handleDeleteSelected}
          onStartReading={actions.startReadingBook}
          onMoveBookOrder={actions.moveBookOrder}
          onSetBookOrderRank={actions.setBookOrderRank}
          onPromptOrderRank={actions.handlePromptOrderRank}
          onDragStart={actions.handleDragStart}
          onDragOver={actions.handleDragOver}
          onDrop={actions.handleDrop}
          onDragEnd={actions.handleDragEnd}
        />
      )}

      {activeTab === 'completed' && (
        <CompletedBooksTabPanel
          books={completedBooks}
          viewMode={viewMode}
          setViewMode={setViewMode}
          isDark={isDark}
          onUncompleteBook={actions.uncompleteBook}
          onStartReadingBook={actions.startReadingBook}
          onOpenEdit={actions.handleOpenEdit}
          onDeleteBook={actions.deleteBook}
        />
      )}

      {/* Modallar */}
      <ReorderQueueModal
        isOpen={isReorderModalOpen}
        onClose={() => setIsReorderModalOpen(false)}
        toReadBooks={toReadBooks}
        draggedBookId={draggedBookId}
        dragOverBookId={dragOverBookId}
        onDragStart={actions.handleDragStart}
        onDragOver={actions.handleDragOver}
        onDrop={actions.handleDrop}
        onDragEnd={actions.handleDragEnd}
        onMoveBookOrder={actions.moveBookOrder}
        onSetBookOrderRank={actions.setBookOrderRank}
        onReorderToReadBooks={actions.reorderToReadBooks}
      />

      <AddEditBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        selectedBook={selectedBook}
        formState={formState}
        onSubmit={actions.handleSaveBook}
      />

      <ProgressUpdateModal
        isOpen={isProgressModalOpen}
        onClose={() => setIsProgressModalOpen(false)}
        selectedBook={selectedBook}
        formState={formState}
        onSubmit={actions.handleSaveProgress}
      />

      <FinishBookModal
        isOpen={isFinishModalOpen}
        onClose={() => setIsFinishModalOpen(false)}
        selectedBook={selectedBook}
        formState={formState}
        onSubmit={actions.handleSaveFinish}
      />

      <QuickLogModal
        isOpen={isQuickLogModalOpen}
        onClose={() => setIsQuickLogModalOpen(false)}
        readingBooks={readingBooks}
        formState={formState}
        onSubmit={actions.handleSaveQuickLog}
      />

      <BulkAddBooksModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onAddBulk={actions.handleAddBulk}
        isDark={isDark}
        isMobile={isMobile}
      />

      <CreateReadingScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        initialBookIds={scheduleInitialBookIds}
        isDark={isDark}
        isMobile={isMobile}
      />
    </PageShell>
  );
}

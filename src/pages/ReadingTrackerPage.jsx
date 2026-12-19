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
  Eye,
  RefreshCw,
  Layers,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { PageShell, PageHeader, StatCard, useIsEmbeddedHub } from '../components/v2';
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
  const isEmbedded = useIsEmbeddedHub();
  const tracker = useReadingTracker();

  const {
    isLoading,
    activeStudentId,
    setActiveStudentId,
    isTeacherPreview,
    studentMembers,
    refreshReading,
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

  const readingStatItems = [
    {
      key: 'today',
      label: 'Bugün Okunan',
      value: `${stats.todayPages || 0} sf`,
      sub: stats.todayPages > 0 ? 'Harika! Bugün kitap okudun 👏' : 'Bugün henüz sayfa girmedin',
      Icon: Bookmark,
      tone: 'is-rose',
    },
    {
      key: 'month',
      label: 'Bu Ay',
      value: `${stats.monthPages || 0} sf`,
      sub: `Bu ay ${stats.monthFinishedBooks || 0} kitap tamamlandı`,
      Icon: Calendar,
      tone: 'is-indigo',
    },
    {
      key: 'completed',
      label: 'Biten Kitaplar',
      value: `${stats.completedCount || 0} kitap`,
      sub: `Toplam ${stats.allTimePages || 0} sayfa okundu`,
      Icon: Award,
      tone: 'is-emerald',
    },
    {
      key: 'streak',
      label: 'Okuma Serisi',
      value: `${stats.streak || 0} gün`,
      sub: stats.streak > 0 ? 'Ateşi söndürme, devam et 🔥' : 'Bugün oku, seriyi başlat!',
      Icon: Flame,
      tone: 'is-amber',
    },
  ];

  const loadingState = isEmbedded ? (
    <div className="sb-read-loading">
      <span className="sb-read-loading-ico" aria-hidden="true">
        <RefreshCw size={17} className="sb-spin" />
      </span>
      <span className="sb-read-loading-title">Kayıtlı okuma kitapları yükleniyor...</span>
      <p className="sb-read-loading-sub">Kitapların buluttan senkronize ediliyor.</p>
    </div>
  ) : (
    <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 p-10 text-center shadow-sm">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-500">
        <RefreshCw size={22} className="animate-spin" />
      </div>
      <div className="text-sm font-black text-slate-800 dark:text-white">
        Kayıtlı okuma kitapları yükleniyor...
      </div>
      <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
        Kitapların buluttan senkronize ediliyor.
      </p>
    </div>
  );

  const tabPanels =
    isLoading && readingBooks.length === 0 && toReadBooks.length === 0 && completedBooks.length === 0 ? (
      loadingState
    ) : (
      <>
        {activeTab === 'reading' && (
          <ReadingBooksTabPanel
            books={readingBooks}
            viewMode={viewMode}
            setViewMode={setViewMode}
            isDark={isDark}
            isMobile={isMobile}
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
            isMobile={isMobile}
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
            isMobile={isMobile}
            onUncompleteBook={actions.uncompleteBook}
            onStartReadingBook={actions.startReadingBook}
            onOpenEdit={actions.handleOpenEdit}
            onDeleteBook={actions.deleteBook}
          />
        )}
      </>
    );

  const modals = (
    <>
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
    </>
  );

  // Gömülü görünüm (/student/books → Okuma): kompakt başlık, ölçüler ve alt sekmeler
  if (isEmbedded) {
    return (
      <>
        <div className="sb-read-head">
          <div className="sb-read-head-main">
            <span className="sb-read-eyebrow">
              <Bookmark size={12} aria-hidden="true" />
              Kitap Okuma Takibi
            </span>
            <p className="sb-read-head-sub">Düzenli oku, sayfa kaydet, serini koru</p>
          </div>
          <div className="sb-read-actions" role="group" aria-label="Okuma hızlı işlemleri">
            <button
              type="button"
              onClick={refreshReading}
              disabled={isLoading}
              className="sb-chip-btn"
              title="Buluttan kitapları yenile"
            >
              <RefreshCw size={13} className={isLoading ? 'sb-spin' : ''} aria-hidden="true" />
              <span>Yenile</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="sb-chip-btn is-amber"
            >
              <Play size={12} fill="currentColor" aria-hidden="true" />
              <span>Çalışma Odası</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQuickLogModalOpen(true)}
              className="sb-chip-btn is-pink"
              aria-label="Hızlı sayfa ekle"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>Hızlı Sayfa</span>
            </button>
            {stats.duplicateCount > 0 && (
              <button
                type="button"
                onClick={actions.handleCleanDuplicates}
                className="sb-chip-btn is-amber"
                aria-label={`Yinelenen kitapları temizle (${stats.duplicateCount})`}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>Yinelenenler ({stats.duplicateCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openScheduleModalWithIds(Array.from(selectedBookIds))}
              className="sb-chip-btn is-emerald"
              aria-label="Okuma planına ekle"
            >
              <Calendar size={13} aria-hidden="true" />
              <span>Planına Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="sb-chip-btn is-indigo"
              aria-label="Toplu kitap ekle"
            >
              <Layers size={13} aria-hidden="true" />
              <span>Toplu Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => actions.handleOpenAdd(activeTab)}
              className="sb-chip-btn is-solid"
              aria-label="Yeni kitap ekle"
            >
              <Plus size={14} aria-hidden="true" />
              <span>Yeni Kitap</span>
            </button>
          </div>
        </div>

        <dl className="sb-stats" aria-label="Okuma özeti">
          {readingStatItems.map(({ key, label, value, sub, Icon, tone }) => (
            <div key={key} className="sb-stat">
              <span className={`sb-stat-ico ${tone}`} aria-hidden="true">
                <Icon size={17} />
              </span>
              <div className="sb-stat-body">
                <dd className="sb-stat-val">{value}</dd>
                <dt className="sb-stat-label">{label}</dt>
                <dd className="sb-stat-sub">{sub}</dd>
              </div>
            </div>
          ))}
        </dl>

        <ReadingActivityStrip last7Days={stats.last7Days} max7DayPages={max7DayPages} />

        <div className="sb-subtabs" role="tablist" aria-label="Okuma sekmeleri">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`sb-subtab${isActive ? ' is-on' : ''}`}
              >
                <span aria-hidden="true">{tab.icon}</span>
                <span className="sb-subtab-label">{tab.label}</span>
                <span className="sb-subtab-badge">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {tabPanels}
        {modals}
      </>
    );
  }

  return (
    <PageShell>
      {isTeacherPreview && studentMembers.length > 0 && (
        <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-3.5 py-2 shadow-xs backdrop-blur-md">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-pink-500">
            <Eye size={14} />
            Öğrenci:
          </span>
          <select
            value={activeStudentId || ''}
            onChange={(e) => setActiveStudentId(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-pink-500"
          >
            {studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name || s.username || s.email} {s.className ? `(${s.className})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <PageHeader
        title="Kitap Okuma Takibi"
        subtitle="Düzenli kitap oku, sayfalarını kaydet, okuma planını oluştur ve serini koru"
        icon="📖"
        iconGradient="from-pink-500 to-rose-500 shadow-pink-500/30"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshReading}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-100 text-xs font-extrabold hover:border-pink-400 cursor-pointer disabled:opacity-50"
              title="Buluttan kitapları yenile"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin text-pink-500' : ''} /> Yenile
            </button>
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
        {readingStatItems.map(({ key, label, value, sub, Icon, tone }) => (
          <StatCard
            key={key}
            label={label}
            value={value}
            subtext={sub}
            icon={<Icon size={16} />}
            tone={tone.replace('is-', '')}
          />
        ))}
      </div>

      {/* Son 7 Günlük Sayfa Grafiği */}
      <div className="mb-5">
        <ReadingActivityStrip last7Days={stats.last7Days} max7DayPages={max7DayPages} />
      </div>

      {/* 3 Sekmeli Tek Satır Şık Gezinti Çubuğu */}
      <div className="mb-5 grid w-full grid-cols-3 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:mb-6 sm:w-fit sm:p-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-w-0 inline-flex items-center justify-center gap-[3px] sm:gap-2 px-1 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[10.5px] sm:text-sm font-extrabold tracking-tight transition-all duration-200 cursor-pointer whitespace-nowrap ${
                isActive
                  ? `bg-gradient-to-r ${tab.activeBg} text-white shadow-md`
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-white/5'
              }`}
            >
              <span className="text-[11px] sm:text-sm leading-none shrink-0">{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
              <span
                className={`px-1 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[11px] font-black leading-none shrink-0 ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sekme İçerikleri */}
      {tabPanels}

      {/* Modallar */}
      {modals}
    </PageShell>
  );
}

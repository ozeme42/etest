import React, { useState, lazy, Suspense } from 'react';
import { BookOpen, Plus, BarChart2, Brain, CheckCircle2, Trophy, Target, Edit3, Eye } from 'lucide-react';
import { PageShell, PageHeader, StatCard, EmbeddedHubProvider } from '../components/v2';
import { BookMarked } from 'lucide-react';
import ManualTestModal from '../components/ManualTestModal';
import { useStudentBooks } from '../features/student-books/hooks/useStudentBooks';
import BooksHeroBanner from '../features/student-books/components/BooksHeroBanner';
import BooksGridView from '../features/student-books/components/BooksGridView';
import AddBookModal from '../features/student-books/components/AddBookModal';

const BooksChartsView = lazy(() => import('../features/student-books/components/BooksChartsView'));
const BooksMistakeView = lazy(() => import('../features/student-books/components/BooksMistakeView'));
const ReadingTrackerPage = lazy(() => import('./ReadingTrackerPage'));

/**
 * StudentBooksPage (v2)
 * Clean, colorful library & book progress center built on the shared v2 design system.
 */
export default function StudentBooksPage() {
  const vm = useStudentBooks();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManualTestModalOpen, setIsManualTestModalOpen] = useState(false);

  const tabs = [
    { id: 'kitaplar', label: 'Soru Bankalarım', icon: BookOpen, count: vm.overallStats.totalBooks, gradient: 'from-sky-500 to-indigo-600' },
    { id: 'okuma', label: 'Okuma Kitaplarım', icon: BookMarked, count: vm.readingCount, gradient: 'from-emerald-500 to-teal-600' },
    { id: 'grafikler', label: 'Performans Grafikleri', icon: BarChart2, gradient: 'from-indigo-500 to-violet-600' },
    { id: 'analiz', label: 'Hata Analizi', icon: Brain, gradient: 'from-fuchsia-500 to-rose-500' }
  ];

  return (
    <PageShell>
      {/* Teacher Preview Switcher */}
      {vm.isTeacherPreview && (
        <div className="flex items-center gap-2.5 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-3.5 py-2 shadow-2xs backdrop-blur-xl">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-indigo-500">
            <Eye size={14} />
            Öğrenci:
          </span>
          <select
            value={vm.activeStudent?.id || ''}
            onChange={(e) => vm.setSelectedStudentId(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            {vm.studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.className ? `(${s.className})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <PageHeader
        title="Kitaplarım & Soru Bankaları"
        subtitle={`${vm.activeStudent?.name ? `${vm.activeStudent.name} · ` : ''}Takip edilen kitapların ve konu testlerin`}
        icon={<BookOpen size={20} />}
        iconGradient="from-sky-400 via-blue-500 to-indigo-600"
        backTo="/student-v2"
        actions={
          <>
            {vm.isCoachedStudent && (
              <button
                type="button"
                onClick={() => setIsManualTestModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
              >
                <Edit3 size={14} />
                <span>Manuel Sonuç</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Kitap Ekle</span>
            </button>
          </>
        }
      />

      {/* 4 KPI StatCards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          label="Toplam Kitap"
          value={vm.overallStats.totalBooks}
          badge={`${vm.overallStats.completedBooks} Bitti`}
          icon={<BookOpen size={18} />}
          tone="sky"
        />
        <StatCard
          label="Çözülen Test"
          value={`${vm.overallStats.totalSolved} / ${vm.overallStats.totalAssigned}`}
          badge={`%${vm.overallStats.progressRate}`}
          icon={<CheckCircle2 size={18} />}
          tone="indigo"
          progressPct={vm.overallStats.progressRate}
        />
        <StatCard
          label="Genel Başarı"
          value={`%${vm.overallStats.successRate}`}
          subtext={`${vm.overallStats.totalD} D · ${vm.overallStats.totalY} Y`}
          icon={<Target size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Kitap XP Puanı"
          value={vm.overallStats.totalXp.toLocaleString('tr-TR')}
          badge={vm.overallStats.urgentBooks > 0 ? `${vm.overallStats.urgentBooks} Acil` : 'Zamanında'}
          icon={<Trophy size={18} />}
          tone="amber"
        />
      </div>

      {/* Segmented Main Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:p-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = vm.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => vm.setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-extrabold transition sm:rounded-2xl sm:text-sm ${
                isActive
                  ? `bg-gradient-to-r ${tab.gradient} text-white shadow-sm`
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
              }`}
            >
              <Icon size={15} className="shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {vm.activeTab === 'kitaplar' && (
        <>
          <BooksHeroBanner heroBook={vm.heroBook} studentId={vm.studentId} />
          <BooksGridView
            studentId={vm.studentId}
            displayedBooks={vm.displayedBooks}
            searchQuery={vm.searchQuery}
            onSearchChange={vm.setSearchQuery}
            statusFilter={vm.statusFilter}
            onStatusFilterChange={vm.setStatusFilter}
            subjectChips={vm.subjectChips}
            subjectFilter={vm.subjectFilter}
            onSubjectFilterChange={vm.setSubjectFilter}
            sortBy={vm.sortBy}
            onSortChange={vm.setSortBy}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        </>
      )}

      {vm.activeTab === 'okuma' && (
        <EmbeddedHubProvider>
          <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-[var(--color-text-muted)]">Okuma kitapları yükleniyor...</div>}>
            <ReadingTrackerPage />
          </Suspense>
        </EmbeddedHubProvider>
      )}

      {vm.activeTab === 'grafikler' && (
        <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-[var(--color-text-muted)]">Grafikler yükleniyor...</div>}>
          <BooksChartsView
            bookChartData={vm.chartsData.bookChartData}
            subjectChartData={vm.chartsData.subjectChartData}
          />
        </Suspense>
      )}

      {vm.activeTab === 'analiz' && (
        <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-[var(--color-text-muted)]">Hata analizi yükleniyor...</div>}>
          <BooksMistakeView mistakeStats={vm.mistakeStats} />
        </Suspense>
      )}

      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        defaultOptionCount={vm.defaultOptionCount}
        gradeSubjectNames={vm.gradeSubjectNames}
        onSave={vm.saveNewBook}
      />

      <ManualTestModal
        isOpen={isManualTestModalOpen}
        studentId={vm.studentId}
        onClose={() => setIsManualTestModalOpen(false)}
      />
    </PageShell>
  );
}

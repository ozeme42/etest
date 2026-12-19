import React, { useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Sparkles,
  BookOpen,
  BookMarked,
  BarChart2,
  Brain,
  Plus,
  Edit3,
  CheckCircle2,
  Trophy,
  Target,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ManualTestModal from '../components/ManualTestModal';
import { EmbeddedHubProvider } from '../components/v2';
import { useStudentBooks } from '../features/student-books/hooks/useStudentBooks';
import BooksHeroBanner from '../features/student-books/components/BooksHeroBanner';
import BooksGridView from '../features/student-books/components/BooksGridView';
import AddBookModal from '../features/student-books/components/AddBookModal';
import './StudentBooksPage.css';

const BooksChartsView = lazy(() => import('../features/student-books/components/BooksChartsView'));
const BooksMistakeView = lazy(() => import('../features/student-books/components/BooksMistakeView'));
const ReadingTrackerPage = lazy(() => import('./ReadingTrackerPage'));

const BOOKS_TABS = [
  { id: 'kitaplar', label: 'Kitaplar', longLabel: 'Soru Bankalarım', icon: BookOpen },
  { id: 'okuma', label: 'Okuma', longLabel: 'Okuma Kitaplarım', icon: BookMarked },
  { id: 'grafikler', label: 'Grafikler', longLabel: 'Performans Grafikleri', icon: BarChart2 },
  { id: 'analiz', label: 'Analiz', longLabel: 'Hata Analizi', icon: Brain }
];

/**
 * StudentBooksPage (/student/books)
 * Mobil öncelikli kütüphane & soru bankası merkezi: kompakt üst bar,
 * gradyan hero, özet ölçüler, yapışkan sekmeler ve kart tabanlı panel.
 */
export default function StudentBooksPage() {
  const vm = useStudentBooks();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManualTestModalOpen, setIsManualTestModalOpen] = useState(false);

  const isStudent = currentUser?.role === 'student';
  const backTo = isStudent ? '/student-v2' : '/teacher';
  const backLabel = isStudent ? 'Ana sayfa' : 'Panel';
  const todayLabel = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  const tabs = BOOKS_TABS.map((tab) => ({
    ...tab,
    count: tab.id === 'kitaplar' ? vm.overallStats.totalBooks : tab.id === 'okuma' ? vm.readingCount : undefined
  }));

  const stats = [
    {
      key: 'books',
      label: 'Toplam Kitap',
      value: vm.overallStats.totalBooks,
      unit: 'kitap',
      sub: `${vm.overallStats.completedBooks} bitti · ${Math.max(0, vm.overallStats.totalBooks - vm.overallStats.completedBooks)} devam`,
      Icon: BookOpen,
      tone: 'is-sky'
    },
    {
      key: 'tests',
      label: 'Çözülen Test',
      value: `${vm.overallStats.totalSolved} / ${vm.overallStats.totalAssigned}`,
      unit: '',
      sub: `%${vm.overallStats.progressRate} tamamlandı`,
      Icon: CheckCircle2,
      tone: 'is-indigo',
      progressPct: vm.overallStats.progressRate
    },
    {
      key: 'success',
      label: 'Genel Başarı',
      value: `%${vm.overallStats.successRate}`,
      unit: '',
      sub: `${vm.overallStats.totalD} D · ${vm.overallStats.totalY} Y · ${vm.overallStats.totalB} B`,
      Icon: Target,
      tone: 'is-emerald'
    },
    {
      key: 'xp',
      label: 'Kitap XP Puanı',
      value: vm.overallStats.totalXp.toLocaleString('tr-TR'),
      unit: 'XP',
      sub: vm.overallStats.urgentBooks > 0 ? `${vm.overallStats.urgentBooks} acil kitap` : 'Zamanında ilerliyor',
      Icon: Trophy,
      tone: 'is-amber'
    }
  ];

  const studentName = vm.activeStudent?.name || vm.activeStudent?.username || '';

  return (
    <div className="sb-page">
      <div className="sb-shell">
        {/* Kompakt üst bar */}
        <header className="sb-topbar">
          <button type="button" onClick={() => navigate(backTo)} className="sb-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          <span className="sb-date">
            <Calendar size={14} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
        </header>

        {/* Öğretmen / koç öğrenci seçici */}
        {vm.isTeacherPreview && vm.studentMembers.length > 0 && (
          <div className="sb-students" role="group" aria-label="Görüntülenecek öğrenci">
            {vm.studentMembers.map((s) => {
              const on = String(s.id) === String(vm.activeStudent?.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => vm.setSelectedStudentId(s.id)}
                  className={`sb-student-pill${on ? ' is-on' : ''}`}
                >
                  {s.name || s.username || s.email}
                </button>
              );
            })}
          </div>
        )}

        {/* Hero */}
        <section className="sb-hero" aria-label="Kitaplık özeti">
          <div className="sb-hero-main">
            <span className="sb-hero-eyebrow">
              <Sparkles size={11} aria-hidden="true" />
              Kütüphane &amp; Soru Bankası
            </span>
            <h1 className="sb-hero-title">Kitaplarım &amp; Soru Bankaları</h1>
            <p className="sb-hero-sub">
              {studentName ? `${studentName} · ` : ''}
              Takip edilen kitaplar, okuma serisi ve performansın tek ekranda
            </p>
            <div className="sb-hero-chips">
              <span className="sb-hero-chip">
                <BookOpen size={12} aria-hidden="true" />
                {vm.overallStats.totalBooks} kitap
              </span>
              <span className="sb-hero-chip">
                <CheckCircle2 size={12} aria-hidden="true" />
                {vm.overallStats.totalSolved}/{vm.overallStats.totalAssigned} test
              </span>
              <span className="sb-hero-chip">
                <Target size={12} aria-hidden="true" />
                %{vm.overallStats.successRate} başarı
              </span>
            </div>
          </div>

          <div className="sb-hero-side">
            <div className="sb-hero-progress" title="Genel kitap ilerlemesi">
              <span className="sb-hero-progress-ico" aria-hidden="true">
                <BookMarked size={19} />
              </span>
              <strong>%{vm.overallStats.progressRate}</strong>
              <span>tamamlandı</span>
            </div>
            <div className="sb-hero-actions">
              {vm.isCoachedStudent && (
                <button
                  type="button"
                  onClick={() => setIsManualTestModalOpen(true)}
                  className="sb-hero-btn is-ghost"
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>Manuel Sonuç</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="sb-hero-btn is-primary"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Kitap Ekle</span>
              </button>
            </div>
          </div>
        </section>

        {/* Özet ölçüler */}
        <section aria-label="Kitaplık özeti ölçüleri">
          <dl className="sb-stats">
            {stats.map(({ key, label, value, unit, sub, Icon, tone, progressPct }) => (
              <div key={key} className="sb-stat">
                <span className={`sb-stat-ico ${tone}`} aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div className="sb-stat-body">
                  <dd className="sb-stat-val">
                    {value}
                    {unit && <span>{unit}</span>}
                  </dd>
                  <dt className="sb-stat-label">{label}</dt>
                  <dd className="sb-stat-sub">{sub}</dd>
                  {progressPct !== undefined && (
                    <span className="sb-stat-bar" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }} />
                    </span>
                  )}
                </div>
              </div>
            ))}
          </dl>
        </section>

        {/* Sekmeler */}
        <nav className="sb-tabs-wrap" aria-label="Kitap sekmeleri">
          <div className="sb-tabs" role="tablist" aria-label="Kitap görünümü">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const on = vm.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`books-tab-${tab.id}`}
                  aria-selected={on}
                  aria-controls={`books-panel-${tab.id}`}
                  aria-label={tab.longLabel}
                  title={tab.longLabel}
                  onClick={() => vm.setActiveTab(tab.id)}
                  className={`sb-tab${on ? ' is-on' : ''}`}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="sb-tab-label sb-tab-label-short">{tab.label}</span>
                  <span className="sb-tab-label sb-tab-label-long">{tab.longLabel}</span>
                  {tab.count !== undefined && <span className="sb-tab-badge">{tab.count}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Panel */}
        <section key={vm.activeTab} className="sb-panel" aria-label="Kitap içeriği">
          {vm.activeTab === 'kitaplar' && (
            <div
              role="tabpanel"
              id="books-panel-kitaplar"
              aria-labelledby="books-tab-kitaplar"
              className="sb-books"
            >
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
            </div>
          )}

          {vm.activeTab === 'okuma' && (
            <div
              role="tabpanel"
              id="books-panel-okuma"
              aria-labelledby="books-tab-okuma"
              className="sb-reading"
            >
              <EmbeddedHubProvider>
                <Suspense
                  fallback={
                    <div className="sb-read-loading">
                      <span className="sb-read-loading-ico" aria-hidden="true">
                        <RefreshCw size={17} className="sb-spin" />
                      </span>
                      <span className="sb-read-loading-title">Okuma kitapları yükleniyor...</span>
                      <p className="sb-read-loading-sub">Kitapların senkronize ediliyor.</p>
                    </div>
                  }
                >
                  <ReadingTrackerPage />
                </Suspense>
              </EmbeddedHubProvider>
            </div>
          )}

          {vm.activeTab === 'grafikler' && (
            <div
              role="tabpanel"
              id="books-panel-grafikler"
              aria-labelledby="books-tab-grafikler"
              className="sb-books"
            >
              <Suspense
                fallback={
                  <div className="sb-loading">
                    <RefreshCw size={15} className="sb-spin" aria-hidden="true" />
                    <span>Grafikler yükleniyor...</span>
                  </div>
                }
              >
                <BooksChartsView
                  bookChartData={vm.chartsData.bookChartData}
                  subjectChartData={vm.chartsData.subjectChartData}
                />
              </Suspense>
            </div>
          )}

          {vm.activeTab === 'analiz' && (
            <div
              role="tabpanel"
              id="books-panel-analiz"
              aria-labelledby="books-tab-analiz"
              className="sb-books"
            >
              <Suspense
                fallback={
                  <div className="sb-loading">
                    <RefreshCw size={15} className="sb-spin" aria-hidden="true" />
                    <span>Hata analizi yükleniyor...</span>
                  </div>
                }
              >
                <BooksMistakeView mistakeStats={vm.mistakeStats} />
              </Suspense>
            </div>
          )}
        </section>
      </div>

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
    </div>
  );
}

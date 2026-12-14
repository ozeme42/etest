import React, { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Calendar, Database, FileText, GraduationCap, Map } from 'lucide-react';
import { PageHeader, PageShell } from '../../components/v2';
import { EmbeddedHubProvider } from '../../components/v2/PageShell';
import ActiveStudentBar from '../../components/workspace/ActiveStudentBar';

const BookManager = lazy(() => import('../../pages/BookManager'));
const QuestionBank = lazy(() => import('../../pages/QuestionBank'));
const SummaryManagerPage = lazy(() => import('../../pages/SummaryManagerPage'));
const StudyPlanManager = lazy(() => import('../../pages/StudyPlanManager'));
const MebWeeklyCurriculumPage = lazy(() => import('../../pages/MebWeeklyCurriculumPage'));
const StudentDersligPage = lazy(() => import('../../pages/StudentDersligPage'));

function StudioFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-bold text-[var(--color-text-muted)]">
      Stüdyo modülü yükleniyor...
    </div>
  );
}

export default function ContentStudioHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'books';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const tabs = [
    { id: 'books', label: 'Kitaplar & Kaynaklar', icon: BookOpen },
    { id: 'questions', label: 'Soru Bankası', icon: Database },
    { id: 'summaries', label: 'Ders Özetleri', icon: FileText },
    { id: 'plans', label: 'Adım Zinciri Planları', icon: Map },
    { id: 'meb', label: 'Okul Takvimi (MEB)', icon: Calendar },
    { id: 'konu', label: 'Konu Yol Haritaları', icon: GraduationCap }
  ];

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="İçerik & Müfredat Stüdyosu"
        subtitle="Soru bankaları, kitaplar, konu özetleri, yol haritaları ve MEB kazanım takibini tek merkezde yönetin"
        icon="🎨"
        iconGradient="from-cyan-500 via-indigo-500 to-violet-600"
        backTo="/teacher"
        backLabel="Öğretmen Masası"
      />

      {(activeTab === 'meb' || activeTab === 'konu') && <ActiveStudentBar compact />}

      <nav
        aria-label="İçerik Stüdyosu Sekmeleri"
        className="flex flex-wrap items-center gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-2 shadow-sm backdrop-blur-xl"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      <EmbeddedHubProvider>
        <Suspense fallback={<StudioFallback />}>
          {activeTab === 'books' && <BookManager />}
          {activeTab === 'questions' && <QuestionBank />}
          {activeTab === 'summaries' && <SummaryManagerPage />}
          {activeTab === 'plans' && <StudyPlanManager />}
          {activeTab === 'meb' && <MebWeeklyCurriculumPage />}
          {activeTab === 'konu' && <StudentDersligPage />}
        </Suspense>
      </EmbeddedHubProvider>
    </PageShell>
  );
}

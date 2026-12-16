import React, { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, TrendingUp, AlertCircle, BarChart3 } from 'lucide-react';
import { PageShell, PageHeader, EmbeddedHubProvider } from '../../components/v2';

const StudentResultsPage = lazy(() => import('../../pages/StudentResultsPage'));
const StudentExamsPage = lazy(() => import('../../pages/StudentExamsPage'));
const StudentWrongAnswersPage = lazy(() => import('../../pages/StudentWrongAnswersPage'));

const TABS = [
  { id: 'sonuclar', label: 'Test Sonuçlarım', icon: Award },
  { id: 'denemeler', label: 'Denemelerim', icon: TrendingUp },
  { id: 'hatalar', label: 'Hatalarım & Boşlarım', icon: AlertCircle }
];

function HubFallback({ label }) {
  return (
    <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-semibold text-[var(--color-text-muted)]">
      {label}
    </div>
  );
}

export default function StudentProgressHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === requestedTab) ? requestedTab : 'sonuclar';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  return (
    <PageShell>
      <PageHeader
        title="Gelişimim ve Sonuçlarım"
        subtitle="Çözdüğün testler, deneme karnelerin ve telafi etmen gereken sorular tek yerde"
        icon={<BarChart3 size={20} />}
        iconGradient="from-emerald-500 via-teal-500 to-sky-600"
        backTo="/student-v2"
      />

      <div className="mb-4 grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={active}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <EmbeddedHubProvider>
        {activeTab === 'sonuclar' && (
          <Suspense fallback={<HubFallback label="Test sonuçları yükleniyor..." />}>
            <StudentResultsPage />
          </Suspense>
        )}
        {activeTab === 'denemeler' && (
          <Suspense fallback={<HubFallback label="Denemeler yükleniyor..." />}>
            <StudentExamsPage />
          </Suspense>
        )}
        {activeTab === 'hatalar' && (
          <Suspense fallback={<HubFallback label="Hata defteri yükleniyor..." />}>
            <StudentWrongAnswersPage />
          </Suspense>
        )}
      </EmbeddedHubProvider>
    </PageShell>
  );
}
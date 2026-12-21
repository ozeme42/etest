import React, { lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Award, TrendingUp, AlertCircle, BarChart3, ArrowLeft, Sparkles } from 'lucide-react';
import { PageShell, EmbeddedHubProvider } from '../../components/v2';
import DevelopmentOverview from '../student-progress/components/DevelopmentOverview';
import './StudentProgressHub.css';

const StudentResultsPage = lazy(() => import('../../pages/StudentResultsPage'));
const StudentExamsPage = lazy(() => import('../../pages/StudentExamsPage'));
const StudentWrongAnswersPage = lazy(() => import('../../pages/StudentWrongAnswersPage'));

const TABS = [
  { id: 'ozet', label: 'Gelişim Özeti', shortLabel: 'Özet', icon: Sparkles },
  { id: 'sonuclar', label: 'Test Sonuçlarım', shortLabel: 'Sonuçlar', icon: Award },
  { id: 'denemeler', label: 'Denemelerim', shortLabel: 'Denemeler', icon: TrendingUp },
  { id: 'hatalar', label: 'Hatalarım & Boşlarım', shortLabel: 'Hatalar', icon: AlertCircle }
];

function HubFallback({ label }) {
  return <div className="spg-fallback">{label}</div>;
}

export default function StudentProgressHub() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === requestedTab) ? requestedTab : 'ozet';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  return (
    <PageShell>
      <div className="spg">
        <header className="spg-hero">
          <button
            type="button"
            onClick={() => navigate('/student-v2')}
            className="spg-hero-back"
            aria-label="Ana Sayfaya Dön"
            title="Ana Sayfa"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="spg-hero-ico" aria-hidden="true">
            <BarChart3 size={18} />
          </span>
          <div className="spg-hero-copy">
            <h1>Gelişim Merkezi</h1>
            <p>Haftalık karnen, ders gelişimin, test sonuçların ve hataların tek yerde</p>
          </div>
        </header>

        <div className="spg-hub-tabs" role="tablist" aria-label="Gelişim bölümleri">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-pressed={active}
                onClick={() => setActiveTab(tab.id)}
                className={`spg-hub-tab${active ? ' is-active' : ''}`}
              >
                <Icon aria-hidden="true" />
                <span className="spg-hub-tab-short">{tab.shortLabel}</span>
                <span className="spg-hub-tab-full">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <EmbeddedHubProvider>
          {activeTab === 'ozet' && <DevelopmentOverview />}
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
      </div>
    </PageShell>
  );
}

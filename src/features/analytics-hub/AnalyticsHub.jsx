import React, { lazy, Suspense, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, BarChart2, ListTree, Printer, TrendingUp } from 'lucide-react';
import StudentMebSourcePrintModal from '../../components/reports/StudentMebSourcePrintModal';
import { PageHeader, PageShell } from '../../components/v2';
import { EmbeddedHubProvider } from '../../components/v2/PageShell';
import ActiveStudentBar from '../../components/workspace/ActiveStudentBar';
import { useWorkspace } from '../../context/WorkspaceContext';

const StatisticsDashboard = lazy(() => import('../../pages/StatisticsDashboard'));
const StudentResultsPage = lazy(() => import('../../pages/StudentResultsPage'));
const ExamAnalysisPage = lazy(() => import('../../pages/ExamAnalysisPage'));
const ScalePage = lazy(() => import('../../pages/ScalePage'));

function AnalyticsFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-bold text-[var(--color-text-muted)]">
      Analiz modülü yükleniyor...
    </div>
  );
}

export default function AnalyticsHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedStudent } = useWorkspace();
  const [showPrintChart, setShowPrintChart] = useState(false);
  const activeTab = searchParams.get('tab') || 'statistics';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const tabs = [
    { id: 'statistics', label: 'Sınıf İstatistikleri', icon: BarChart2 },
    { id: 'results', label: 'Tüm Sınav Sonuçları', icon: Award },
    { id: 'exam-analysis', label: 'Deneme & Net Analizi', icon: TrendingUp },
    { id: 'scales', label: 'Ölçek & Takip', icon: ListTree }
  ];

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="Analiz, Ölçek & Rapor Merkezi"
        subtitle="Sınıf geneli performans, öğrenci karneleri, fiziki deneme analizleri ve gelişim ölçekleri"
        icon="📊"
        iconGradient="from-emerald-500 via-teal-500 to-indigo-600"
        backTo="/teacher"
        backLabel="Öğretmen Masası"
        actions={
          <button
            type="button"
            onClick={() => setShowPrintChart(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:opacity-95"
          >
            <Printer size={14} /> Çizelge Yazdır (MEB · Kaynak)
          </button>
        }
      />

      <ActiveStudentBar compact />

      <nav
        aria-label="Analiz Merkezi Sekmeleri"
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
        <Suspense fallback={<AnalyticsFallback />}>
          {activeTab === 'statistics' && <StatisticsDashboard />}
          {activeTab === 'results' && <StudentResultsPage studentId={selectedStudent?.id} embedded />}
          {activeTab === 'exam-analysis' && <ExamAnalysisPage />}
          {activeTab === 'scales' && <ScalePage />}
        </Suspense>
      </EmbeddedHubProvider>
      <StudentMebSourcePrintModal
        isOpen={showPrintChart}
        onClose={() => setShowPrintChart(false)}
        initialStudentId={selectedStudent?.id || null}
        preferLatestActiveStudent={!selectedStudent?.id}
      />
    </PageShell>
  );
}

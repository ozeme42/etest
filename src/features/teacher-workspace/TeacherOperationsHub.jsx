import React, { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookMarked, CheckSquare, ClipboardCheck, Scissors, ShieldCheck } from 'lucide-react';
import { PageHeader, PageShell } from '../../components/v2';
import { EmbeddedHubProvider } from '../../components/v2/PageShell';
import ActiveStudentBar from '../../components/workspace/ActiveStudentBar';
import { useNavBadges } from '../../hooks/useNavBadges';

const ApprovalsPage = lazy(() => import('../../pages/ApprovalsPage'));
const HomeworkManager = lazy(() => import('../../pages/HomeworkManager'));
const RemedialTrackerPage = lazy(() => import('../../pages/RemedialTrackerPage'));
const EvaluationManager = lazy(() => import('../../pages/EvaluationManager'));
const ExamManager = lazy(() => import('../../pages/ExamManager'));

function HubFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-bold text-[var(--color-text-muted)]">
      Operasyon modülü yükleniyor...
    </div>
  );
}

export default function TeacherOperationsHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pendingApprovalsCount } = useNavBadges();
  const activeTab = searchParams.get('tab') || 'approvals';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const tabs = [
    { id: 'approvals', label: 'Onay Merkezi', icon: ShieldCheck, badge: pendingApprovalsCount },
    { id: 'homeworks', label: 'Ödev Yönetimi', icon: BookMarked },
    { id: 'remedials', label: 'Telafi & Ustalık', icon: Scissors },
    { id: 'evaluations', label: 'Değerlendirmeler', icon: CheckSquare },
    { id: 'exams', label: 'Fiziki Deneme & Optik', icon: ClipboardCheck }
  ];

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="Akademik Operasyon & Onay Merkezi"
        subtitle="Onay bekleyen testler, sınıf ödevleri, telafi havuzu ve optik denemeler tek çatı altında"
        icon="⚙️"
        iconGradient="from-rose-500 via-pink-500 to-indigo-600"
        backTo="/teacher"
        backLabel="Öğretmen Masası"
      />

      <ActiveStudentBar compact />

      <nav
        aria-label="Operasyon Merkezi Sekmeleri"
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
              {Boolean(t.badge) && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                    active ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <EmbeddedHubProvider>
        <Suspense fallback={<HubFallback />}>
          {activeTab === 'approvals' && <ApprovalsPage />}
          {activeTab === 'homeworks' && <HomeworkManager />}
          {activeTab === 'remedials' && <RemedialTrackerPage />}
          {activeTab === 'evaluations' && <EvaluationManager />}
          {activeTab === 'exams' && <ExamManager />}
        </Suspense>
      </EmbeddedHubProvider>
    </PageShell>
  );
}

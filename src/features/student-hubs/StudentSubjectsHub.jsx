import React, { lazy, Suspense, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Compass, FileText, Map, SlidersHorizontal, BookOpen } from 'lucide-react';
import { PageShell, PageHeader, EmbeddedHubProvider } from '../../components/v2';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { useRoadmaps } from '../../context/RoadmapContext';
import { useWorkspace } from '../../context/WorkspaceContext';

const MebWeeklyCurriculumPage = lazy(() => import('../../pages/MebWeeklyCurriculumPage'));
const StudentDersligPage = lazy(() => import('../../pages/StudentDersligPage'));
const StudentSummaryPage = lazy(() => import('../../pages/StudentSummaryPage'));
const StudentStudyPlanView = lazy(() => import('../../pages/StudentStudyPlanView'));

function HubFallback({ label }) {
  return (
    <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-semibold text-[var(--color-text-muted)]">
      {label}
    </div>
  );
}

export default function StudentSubjectsHub() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const workspace = useWorkspace();
  const { getRoadmapsForStudent } = useRoadmaps();

  const targetStudent = useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.role === 'student') return currentUser;
    const students = (users || []).filter((u) => u.role === 'student');
    const chosenId = searchParams.get('studentId') || workspace?.selectedStudentId || '';
    if (chosenId) {
      const found = students.find((s) => String(s.id) === String(chosenId));
      if (found) return found;
    }
    return students[0] || currentUser;
  }, [currentUser, users, searchParams, workspace?.selectedStudentId]);

  const assignedRoadmaps = useMemo(() => {
    if (!targetStudent || !getRoadmapsForStudent) return [];
    return getRoadmapsForStudent(targetStudent);
  }, [targetStudent, getRoadmapsForStudent]);

  const hasAssignedRoadmaps = assignedRoadmaps.length > 0;

  const tabs = useMemo(() => {
    return [
      { id: 'meb', label: 'MEB Konu Takibi', icon: Calendar },
      ...(hasAssignedRoadmaps ? [{ id: 'roadmap', label: `Konu Yol Haritam (${assignedRoadmaps.length})`, icon: Map }] : []),
      { id: 'ozetler', label: 'Ders Özetleri', icon: FileText },
      { id: 'planlar', label: 'Adım Planım', icon: Compass }
    ];
  }, [hasAssignedRoadmaps, assignedRoadmaps.length]);

  const requestedTab = searchParams.get('tab');
  const activeTab = tabs.some((t) => t.id === requestedTab) ? requestedTab : tabs[0].id;

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  return (
    <PageShell>
      <PageHeader
        title="Derslerim ve Konularım"
        subtitle="MEB haftalık konu takibi, atanan yol haritası, ders özetleri ve kendi adım planların"
        icon={<BookOpen size={20} />}
        iconGradient="from-indigo-500 via-sky-500 to-teal-500"
        backTo="/student-v2"
        actions={
          <button
            type="button"
            onClick={() => navigate('/student/setup')}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Ders & Konu Ayarla</span>
          </button>
        }
      />

      <div className="mb-4 flex overflow-x-auto gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={active}
              className={`min-h-[44px] flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-sky-600 text-white shadow-sm'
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
        {activeTab === 'meb' && (
          <Suspense fallback={<HubFallback label="MEB konu takibi yükleniyor..." />}>
            <MebWeeklyCurriculumPage />
          </Suspense>
        )}
        {activeTab === 'roadmap' && hasAssignedRoadmaps && (
          <Suspense fallback={<HubFallback label="Konu yol haritası yükleniyor..." />}>
            <StudentDersligPage />
          </Suspense>
        )}
        {activeTab === 'ozetler' && (
          <Suspense fallback={<HubFallback label="Ders özetleri yükleniyor..." />}>
            <StudentSummaryPage />
          </Suspense>
        )}
        {activeTab === 'planlar' && (
          <Suspense fallback={<HubFallback label="Adım planları yükleniyor..." />}>
            <StudentStudyPlanView />
          </Suspense>
        )}
      </EmbeddedHubProvider>
    </PageShell>
  );
}

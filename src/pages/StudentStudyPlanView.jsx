import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Compass, Play, Target, Trophy } from 'lucide-react';
import ManualTestModal from '../components/ManualTestModal';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import { useStudentRoadmap } from '../features/student-roadmap/hooks/useStudentRoadmap';
import RoadmapSubjectsGrid from '../features/student-roadmap/components/RoadmapSubjectsGrid';
import RoadmapSubjectDetail from '../features/student-roadmap/components/RoadmapSubjectDetail';

export default function StudentStudyPlanView() {
  const navigate = useNavigate();
  const rm = useStudentRoadmap();

  if (!rm.plan) {
    return (
      <PageShell>
        <PageHeader
          title="Ders Yol Haritası"
          subtitle="Müfredat ve adım zinciri planlaması"
          icon="🗺️"
          iconGradient="from-indigo-500 to-violet-600 shadow-indigo-500/30"
        />
        <EmptyState
          icon="🗺️"
          title="Yol Haritası Hazırlanıyor"
          description="Şu an atanmış bir ders planı bulunmuyor. Haftalık ders programından ve konu havuzundan tüm çalışma hedeflerinizi yönetebilirsiniz."
          actionLabel="🧭 Müfredat Hedeflerini Aç"
          onAction={() => navigate('/my-program?tab=konular')}
          secondaryActionLabel="Ana Sayfa"
          onSecondaryAction={() => navigate('/student-v2')}
        />
      </PageShell>
    );
  }

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title={rm.selectedDersName ? `${rm.selectedDersName} — Yol Haritası` : 'Ders Yol Haritası'}
        subtitle={
          rm.selectedDersName
            ? 'Konu adımlarını zincir şeklinde tamamla, test sonuçlarını kaydet'
            : 'Her dersin ünite ve konu adımlarını zincir şeklinde tamamla, hedeflerine ulaş'
        }
        icon="🗺️"
        iconGradient="from-indigo-500 to-purple-600 shadow-indigo-500/30"
        backLabel={rm.selectedDersName ? 'Tüm Derslere Dön' : 'Ana Sayfa'}
        onBack={() =>
          rm.selectedDersName ? rm.setSelectedDersName(null) : navigate('/student-v2')
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/my-program?tab=konular')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold cursor-pointer"
            >
              <Compass size={14} /> Haftalık Program
            </button>
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-extrabold shadow-sm shadow-amber-500/25 cursor-pointer hover:brightness-105"
            >
              <Play size={12} fill="currentColor" /> Odak &amp; Çalışma Odası
            </button>
          </div>
        }
      />

      {!rm.selectedDersName ? (
        <div className="space-y-6">
          {rm.myAssignments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {rm.myAssignments.map((asgn) => {
                const p = (rm.studyPlans || []).find(
                  (sp) => String(sp.id) === String(asgn.planId || asgn.studyPlanId)
                );
                const isSel = String(asgn.id) === String(rm.assignment?.id);
                return (
                  <button
                    key={asgn.id}
                    type="button"
                    onClick={() => rm.setActiveAssignmentId(asgn.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                      isSel
                        ? 'border-indigo-500 bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    🗺️ {p?.title || 'Yol Haritası'}
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Genel İlerleme"
              value={`%${rm.overallPct}`}
              subtext="Müfredat tamamlama"
              icon={<Target size={16} />}
              tone="indigo"
              progressPct={rm.overallPct}
            />
            <StatCard
              label="Tamamlanan Konu"
              value={`${rm.completedPlanTopics} / ${rm.totalPlanTopics}`}
              subtext="Konu adımları"
              icon={<CheckCircle2 size={16} />}
              tone="emerald"
            />
            <StatCard
              label="Kazanılan Deneyim"
              value={`+${rm.completedPlanTopics * 25} XP`}
              subtext="Konu başı +25 XP"
              icon={<Trophy size={16} />}
              tone="amber"
            />
            <StatCard
              label="Aktif Müfredat"
              value={`${rm.dersGroups.length} Ders`}
              subtext={rm.plan.title || 'Aktif yol haritası'}
              icon={<BookOpen size={16} />}
              tone="violet"
            />
          </div>

          <RoadmapSubjectsGrid
            dersGroups={rm.dersGroups}
            onSelectSubject={rm.selectSubject}
          />
        </div>
      ) : (
        <RoadmapSubjectDetail
          plan={rm.plan}
          studentId={rm.studentId}
          currentDers={rm.currentDers}
          unitsToDisplay={rm.unitsToDisplay}
          activeUnitFilter={rm.activeUnitFilter}
          setActiveUnitFilter={rm.setActiveUnitFilter}
          activeStatusFilter={rm.activeStatusFilter}
          setActiveStatusFilter={rm.setActiveStatusFilter}
          expandedUnits={rm.expandedUnits}
          toggleUnit={rm.toggleUnit}
          handleToggleAllUnits={rm.handleToggleAllUnits}
          lookupTopicResult={rm.lookupTopicResult}
          onMarkCompleted={rm.handleMarkCompleted}
          onUnmarkCompleted={rm.handleUnmarkCompleted}
          onOpenManualTestModal={rm.setManualTestModalData}
        />
      )}

      <ManualTestModal
        isOpen={rm.manualTestModalData.isOpen}
        initialData={rm.manualTestModalData.data}
        onClose={() =>
          rm.setManualTestModalData({ isOpen: false, data: null, topicId: null })
        }
        onSaved={() => {
          if (rm.manualTestModalData.topicId) {
            rm.handleMarkCompleted(rm.manualTestModalData.topicId);
          }
        }}
      />
    </PageShell>
  );
}

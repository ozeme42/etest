import React from 'react';
import { AlertCircle, Scissors, Search, Sparkles, Users } from 'lucide-react';
import { PageHeader, PageShell, StatCard } from '../components/v2';
import { useIsEmbeddedHub } from '../components/v2/PageShell';
import TeacherRemedialTracker from '../components/teacher/TeacherRemedialTracker';
import TeacherStudentMistakesPool from '../components/teacher/TeacherStudentMistakesPool';
import PdfQuestionSlicerModal from '../components/question-bank/PdfQuestionSlicerModal';
import { useRemedialTracker } from '../features/teacher-ops/hooks/useRemedialTracker';

export default function RemedialTrackerPage() {
  const r = useRemedialTracker();
  const isEmbedded = useIsEmbeddedHub();
  const activeMetrics = r.selectedStudentId ? r.studentMetrics[String(r.selectedStudentId)] : null;

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="Telafi Testleri & Ustalık Merkezi"
        subtitle="Öğrencilerin yanlış havuzundaki sorularından tek tıkla telafi testi oluşturup aralıklı tekrara bağlayın"
        icon="✂️"
        iconGradient="from-rose-500 via-pink-500 to-fuchsia-600"
        backTo="/teacher"
        backLabel="Öğretmen Paneli"
        actions={
          <button
            type="button"
            onClick={() => {
              r.setSlicerConfig({
                studentId: r.activeStudent?.id || null,
                bookId: null,
                mistakes: null,
              });
              r.setIsSlicerOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs sm:text-sm font-black shadow-lg shadow-rose-500/25 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Scissors size={16} />
            PDF'ten Doğrudan Soru Kırp
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard label="Toplam Öğrenci" value={r.studentList.length} icon="👥" tone="indigo" />
        <StatCard label="Havuzdaki Yanlış" value={r.totals.totalMistakes} icon="⚠️" tone="rose" />
        <StatCard label="Atanan Telafi Testi" value={r.totals.totalRemedials} icon="📝" tone="amber" />
        <StatCard
          label="Seçili Öğrenci"
          value={r.activeStudent ? r.activeStudent.name || r.activeStudent.fullName : 'Tümü'}
          icon="🎯"
          tone="emerald"
        />
      </div>

      {/* Student Selector Card (standalone only; Hubs use global ActiveStudentBar) */}
      {!isEmbedded && (
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-sm mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2">
            <Users size={17} className="text-indigo-500" />
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
              Hedef Öğrenci Seçimi ({r.studentList.length} Öğrenci)
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={r.studentSearch}
              onChange={(e) => r.setStudentSearch(e.target.value)}
              placeholder="Öğrenci veya sınıf ara..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              r.setSelectedStudentId('all');
              r.setActiveTab('remedial_tests');
            }}
            className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
              r.selectedStudentId === 'all'
                ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-indigo-300'
            }`}
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center text-sm shrink-0">
              👥
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                Tüm Öğrenciler
              </div>
              <div className="text-[11px] font-semibold text-slate-400 truncate">
                Genel Telafi Paneli
              </div>
            </div>
          </button>

          {r.filteredStudentList.map((st) => {
            const isSelected = String(r.selectedStudentId) === String(st.id);
            const gradeLbl = r.getStudentGradeLabel(st);
            const m = r.studentMetrics[String(st.id)] || { remedialCount: 0, mistakeCount: 0 };
            const initial = (st.name || st.fullName || 'Ö')[0].toUpperCase();

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => r.setSelectedStudentId(st.id)}
                className={`flex items-center justify-between gap-2 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-rose-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-br from-rose-500 to-pink-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                      {st.name || st.fullName}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400 truncate">
                      {gradeLbl || 'Öğrenci'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {m.mistakeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-black">
                      ⚠️ {m.mistakeCount}
                    </span>
                  )}
                  {m.remedialCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[10px] font-black">
                      📝 {m.remedialCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Tab Pill Strip */}
      <div className="flex flex-wrap gap-2 mb-4">
        {r.selectedStudentId !== 'all' && (
          <button
            type="button"
            onClick={() => r.setActiveTab('mistakes_pool')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              r.activeTab === 'mistakes_pool'
                ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <AlertCircle size={15} />
            <span>Yanlışlar Havuzu &amp; Telafi Oluşturucu</span>
            {activeMetrics?.mistakeCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
                {activeMetrics.mistakeCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => r.setActiveTab('remedial_tests')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
            r.activeTab === 'remedial_tests'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Sparkles size={15} />
          <span>Atanan Telafi Testleri &amp; Ustalık Takibi</span>
          {activeMetrics?.remedialCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
              {activeMetrics.remedialCount}
            </span>
          )}
        </button>
      </div>

      {/* Main Content Container */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-sm">
        {r.activeTab === 'mistakes_pool' && r.activeStudent ? (
          <TeacherStudentMistakesPool
            student={r.activeStudent}
            isDark={r.isDark}
            onLaunchSlicer={r.handleLaunchSlicer}
          />
        ) : (
          <TeacherRemedialTracker
            isDark={r.isDark}
            targetStudentId={r.selectedStudentId !== 'all' ? r.selectedStudentId : null}
          />
        )}
      </div>

      {r.isSlicerOpen && (
        <PdfQuestionSlicerModal
          isOpen={r.isSlicerOpen}
          onClose={() => {
            r.setIsSlicerOpen(false);
            r.setSlicerConfig(null);
          }}
          onSaveQuestions={() => {
            r.setActiveTab('remedial_tests');
          }}
          mode="mistakes"
          studentId={r.slicerConfig?.studentId || r.activeStudent?.id}
          initialBook={r.slicerConfig?.book}
          initialBookId={r.slicerConfig?.bookId}
          initialPdfUrl={r.slicerConfig?.pdfUrl}
          initialMistakes={r.slicerConfig?.mistakes}
          initialSubject={r.slicerConfig?.subject}
          initialGrade={r.slicerConfig?.grade}
        />
      )}
    </PageShell>
  );
}

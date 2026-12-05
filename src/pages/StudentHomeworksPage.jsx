import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, Clock, CheckCircle2, Target, RefreshCw, Headphones, Eye } from 'lucide-react';
import { PageShell, PageHeader, StatCard, FilterBar, EmptyState } from '../components/v2';
import { useStudentHomeworks } from '../features/student-homeworks/hooks/useStudentHomeworks';
import HomeworkGroupList from '../features/student-homeworks/components/HomeworkGroupList';

/**
 * StudentHomeworksPage (v2)
 * Clean, colorful homework center built on the shared v2 design system.
 */
export default function StudentHomeworksPage() {
  const navigate = useNavigate();
  const hw = useStudentHomeworks();

  const filterTabs = [
    { id: 'pending', label: 'Bekleyenler', count: hw.stats.pendingCount, gradient: 'from-rose-500 to-orange-500' },
    { id: 'completed', label: 'Tamamlananlar', count: hw.stats.completedCount, gradient: 'from-emerald-500 to-teal-500' },
    { id: 'all', label: 'Tümü', count: hw.stats.totalCount, gradient: 'from-indigo-500 to-violet-600' }
  ];

  return (
    <PageShell onRefresh={hw.handleRefresh}>
      {/* Teacher Preview Switcher */}
      {hw.isTeacherPreview && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-3.5 py-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-indigo-500">
            <Eye size={14} />
            Öğrenci:
          </span>
          <select
            value={hw.selectedStudent?.id || ''}
            onChange={(e) => {
              const s = hw.studentMembers.find((st) => String(st.id) === String(e.target.value));
              if (s) hw.setSelectedStudent(s);
            }}
            className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            {hw.studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.className ? `(${s.className})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <PageHeader
        title="Ödevlerim & Görevlerim"
        subtitle={`${hw.selectedStudent?.name ? `${hw.selectedStudent.name} · ` : ''}Öğretmenin veya koçun tarafından atanan ödevler`}
        icon={<BookMarked size={20} />}
        iconGradient="from-rose-500 via-orange-500 to-amber-500"
        backTo="/student-v2"
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
            >
              <Headphones size={14} />
              <span>Çalışma Odası</span>
            </button>
            <button
              type="button"
              onClick={hw.handleRefresh}
              disabled={hw.isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-text)] shadow-xs transition hover:border-indigo-400 disabled:opacity-60"
            >
              <RefreshCw size={14} className={hw.isRefreshing ? 'animate-spin text-indigo-500' : ''} />
              <span>{hw.isRefreshing ? 'Yenileniyor...' : 'Yenile'}</span>
            </button>
          </>
        }
      />

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          label="Toplam Görev"
          value={hw.stats.totalCount}
          badge={`${hw.stats.setCount} Set`}
          icon={<BookMarked size={18} />}
          tone="sky"
        />
        <StatCard
          label="Bekleyen Ödev"
          value={hw.stats.pendingCount}
          badge={hw.stats.pendingCount > 0 ? 'Öncelikli' : 'Tertemiz'}
          icon={<Clock size={18} />}
          tone="rose"
        />
        <StatCard
          label="Tamamlanan"
          value={hw.stats.completedCount}
          badge="Bitti 🎉"
          icon={<CheckCircle2 size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Genel İlerleme"
          value={`%${hw.stats.progressPct}`}
          icon={<Target size={18} />}
          tone="violet"
          progressPct={hw.stats.progressPct}
        />
      </div>

      {/* Tabs + Search + Subject Filter */}
      <FilterBar
        tabs={filterTabs}
        activeTab={hw.activeTab}
        onTabChange={hw.setActiveTab}
        searchQuery={hw.searchQuery}
        onSearchChange={hw.setSearchQuery}
        searchPlaceholder="Ödev veya test ara..."
        chips={hw.subjectChips.length > 2 ? hw.subjectChips : []}
        activeChip={hw.selectedSubject}
        onChipChange={hw.setSelectedSubject}
        chipLabel="Ders:"
      />

      {/* Homework Groups or Empty State */}
      {hw.dayGroups.length === 0 ? (
        <EmptyState
          icon={hw.activeTab === 'pending' ? '🎉' : '📂'}
          title={hw.activeTab === 'pending' ? 'Bekleyen Ödevin Bulunmuyor!' : 'Bu kriterde ödev kaydı bulunamadı'}
          description={
            hw.activeTab === 'pending'
              ? 'Tüm ödevlerini başarıyla tamamladın. Harika bir performans!'
              : 'Farklı bir filtre seçerek veya arama terimini değiştirerek tekrar deneyebilirsin.'
          }
        />
      ) : (
        <HomeworkGroupList
          dayGroups={hw.dayGroups}
          canDelete={hw.canDelete}
          onStartTask={hw.handleStartTask}
          onReviewTask={hw.handleReviewTask}
          onDeleteTask={hw.handleDeleteTask}
        />
      )}
    </PageShell>
  );
}

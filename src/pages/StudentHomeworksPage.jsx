import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, CheckCircle2, Clock, Eye, Headphones, RefreshCw, Search } from 'lucide-react';
import { PageShell, PageHeader, EmptyState } from '../components/v2';
import { useStudentHomeworks } from '../features/student-homeworks/hooks/useStudentHomeworks';
import HomeworkGroupList from '../features/student-homeworks/components/HomeworkGroupList';

const BTN =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition sm:min-h-10';

// Ders çipi hem metin hem nesne olarak gelebilir; ikisini de destekle
const chipId = (c) => (c && typeof c === 'object' ? c.id ?? c.value ?? c.key ?? c.label : c);
const chipLabel = (c) => (c && typeof c === 'object' ? c.label ?? c.name ?? chipId(c) : c);

function Ring({ pct = 0, size = 88, stroke = 8 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct || 0));
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--color-border)' }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p / 100)}
          className={p >= 100 ? 'stroke-emerald-500' : 'stroke-indigo-500'}
          style={{ transition: 'stroke-dashoffset .5s ease' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums text-[var(--color-text)]">
        %{p}
      </span>
    </span>
  );
}

/**
 * StudentHomeworksPage
 * Mobil öncelikli ödev merkezi: ilerleme özeti, sekmeler, arama ve ders filtresi.
 */
export default function StudentHomeworksPage() {
  const navigate = useNavigate();
  const hw = useStudentHomeworks();
  const s = hw.stats;

  const tabs = [
    { id: 'pending', label: 'Bekleyen', count: s.pendingCount, active: 'bg-rose-500' },
    { id: 'completed', label: 'Tamamlanan', count: s.completedCount, active: 'bg-emerald-600' },
    { id: 'all', label: 'Tümü', count: s.totalCount, active: 'bg-indigo-600' }
  ];
  const showChips = hw.subjectChips.length > 2;

  return (
    <PageShell onRefresh={hw.handleRefresh}>
      <div className="flex min-w-0 flex-col gap-4 pb-8">
        {/* Öğretmen önizleme seçici */}
        {hw.isTeacherPreview && (
          <label className="flex items-center gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
              <Eye size={16} /> Öğrenci
            </span>
            <select
              value={hw.selectedStudent?.id || ''}
              onChange={(e) => {
                const st = hw.studentMembers.find((m) => String(m.id) === String(e.target.value));
                if (st) hw.setSelectedStudent(st);
              }}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-10 sm:text-sm"
            >
              {hw.studentMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.className ? `(${m.className})` : ''}
                </option>
              ))}
            </select>
          </label>
        )}

        <PageHeader
          title="Ödevlerim ve görevlerim"
          subtitle={`${hw.selectedStudent?.name ? `${hw.selectedStudent.name} · ` : ''}Öğretmenin veya koçun tarafından atanan ödevler`}
          icon={<BookMarked size={20} />}
          iconGradient="from-rose-500 via-orange-500 to-amber-500"
          backTo="/student-v2"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/study-room')}
                className={`${BTN} bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm hover:brightness-110`}
              >
                <Headphones size={16} /> Çalışma odası
              </button>
              <button
                type="button"
                onClick={hw.handleRefresh}
                disabled={hw.isRefreshing}
                className={`${BTN} border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400 disabled:opacity-60`}
              >
                <RefreshCw size={16} className={hw.isRefreshing ? 'animate-spin text-indigo-500' : ''} />
                {hw.isRefreshing ? 'Yenileniyor' : 'Yenile'}
              </button>
            </div>
          }
        />

        {/* İlerleme özeti */}
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="flex items-center gap-4 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-5">
            <Ring pct={s.progressPct} />
            <div className="min-w-0">
              <div className="text-xs text-[var(--color-text-muted)]">Genel ilerleme</div>
              <div className="mt-0.5 text-xl font-bold leading-tight tabular-nums text-[var(--color-text)]">
                {s.completedCount}/{s.totalCount} görev
              </div>
              <div className="mt-0.5 text-sm text-[var(--color-text-muted)]">{s.setCount} set içinde</div>
            </div>
          </div>

          <dl className="m-0 grid grid-cols-3 gap-px overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-border)] shadow-sm">
            {[
              { label: 'Bekleyen', value: s.pendingCount, note: s.pendingCount > 0 ? 'Öncelikli' : 'Tertemiz', Icon: Clock, tone: 'text-rose-500 bg-rose-500/12' },
              { label: 'Tamamlanan', value: s.completedCount, note: 'Bitti 🎉', Icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-500/12' },
              { label: 'Toplam', value: s.totalCount, note: `${s.setCount} set`, Icon: BookMarked, tone: 'text-sky-600 bg-sky-500/12' }
            ].map(({ label, value, note, Icon, tone }) => (
              <div key={label} className="flex flex-col items-start gap-2 bg-[var(--color-surface)] p-3.5 sm:p-4">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <dd className="m-0 text-2xl font-bold leading-none tabular-nums text-[var(--color-text)]">{value}</dd>
                  <dt className="mt-1 text-xs text-[var(--color-text-muted)]">{label}</dt>
                  <dd className="m-0 mt-0.5 hidden text-xs font-semibold text-[var(--color-text-muted)] sm:block">{note}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        {/* Sekmeler, arama, ders filtresi */}
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label="Ödev durumu" className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1">
            {tabs.map((t) => {
              const on = hw.activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => hw.setActiveTab(t.id)}
                  className={`flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold transition ${
                    on ? `${t.active} text-white shadow-sm` : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <span className="truncate">{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 text-xs font-bold leading-5 tabular-nums ${
                      on ? 'bg-white/25 text-white' : 'bg-[var(--color-border)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="search"
              value={hw.searchQuery}
              onChange={(e) => hw.setSearchQuery(e.target.value)}
              placeholder="Ödev veya test ara"
              className="min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] pl-10 pr-3 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:text-sm"
            />
          </div>

          {showChips && (
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm text-[var(--color-text-muted)]">Ders</span>
              <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {hw.subjectChips.map((c) => {
                  const id = chipId(c);
                  const on = String(hw.selectedSubject) === String(id);
                  return (
                    <button
                      key={String(id)}
                      type="button"
                      aria-pressed={on}
                      onClick={() => hw.setSelectedSubject(id)}
                      className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition ${
                        on
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                      }`}
                    >
                      {chipLabel(c)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Liste veya boş durum */}
        {hw.dayGroups.length === 0 ? (
          <EmptyState
            icon={hw.activeTab === 'pending' ? '🎉' : '📂'}
            title={hw.activeTab === 'pending' ? 'Bekleyen ödevin yok!' : 'Bu kriterde ödev kaydı bulunamadı'}
            description={
              hw.activeTab === 'pending'
                ? 'Tüm ödevlerini tamamladın. Harika bir performans!'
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
      </div>
    </PageShell>
  );
}
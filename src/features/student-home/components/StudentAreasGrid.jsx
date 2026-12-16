import React from 'react';
import {
  BookOpen,
  BarChart3,
  Headphones,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Tek çerçeve içinde 4 ana öğrenme bölümüne renkli hızlı geçiş listesi.
 */
export default function StudentAreasGrid({
  pendingHomeworksCount = 0,
  gradeLevel = 5,
  isCoachedStudent = true
}) {
  const navigate = useNavigate();

  const areas = [
    {
      title: 'Konu ve soru takibi',
      subtitle: `${gradeLevel}. sınıf adım adım konu ve MEB takibi`,
      status: 'Müfredat hazır',
      icon: GraduationCap,
      to: '/student/konu-takibi',
      cellBg: 'bg-emerald-500/[0.05] hover:bg-emerald-500/[0.1]',
      iconBox: 'bg-emerald-500/18 text-emerald-600 dark:text-emerald-300',
      statusText: 'text-emerald-700 dark:text-emerald-300'
    },
    isCoachedStudent
      ? {
          title: 'Ödevler ve kitaplar',
          subtitle:
            pendingHomeworksCount > 0
              ? `${pendingHomeworksCount} açık ödevin var`
              : 'Atanan ödevler ve soru bankaların',
          status: pendingHomeworksCount > 0 ? 'Ödev bekliyor' : 'Güncel',
          icon: BookOpen,
          to: '/student/homeworks',
          cellBg: 'bg-sky-500/[0.05] hover:bg-sky-500/[0.1]',
          iconBox: 'bg-sky-500/18 text-sky-600 dark:text-sky-300',
          statusText: 'text-sky-700 dark:text-sky-300'
        }
      : {
          title: 'Kitaplarım ve okuma',
          subtitle: 'Soru bankaların, testlerin ve okuma takip listen',
          status: 'Kitaplarım',
          icon: BookOpen,
          to: '/student/books',
          cellBg: 'bg-sky-500/[0.05] hover:bg-sky-500/[0.1]',
          iconBox: 'bg-sky-500/18 text-sky-600 dark:text-sky-300',
          statusText: 'text-sky-700 dark:text-sky-300'
        },
    {
      title: 'Gelişim ve hatalarım',
      subtitle: 'Test sonuçların, konu analizlerin ve yanlış defterin',
      status: 'Analiz',
      icon: BarChart3,
      to: '/student-results',
      cellBg: 'bg-indigo-500/[0.05] hover:bg-indigo-500/[0.1]',
      iconBox: 'bg-indigo-500/18 text-indigo-600 dark:text-indigo-300',
      statusText: 'text-indigo-700 dark:text-indigo-300'
    },
    {
      title: 'Odak ve denemeler',
      subtitle: 'Çalışma odası sayacı ve genel deneme sınavların',
      status: 'Odak',
      icon: Headphones,
      to: '/study-room',
      cellBg: 'bg-fuchsia-500/[0.05] hover:bg-fuchsia-500/[0.1]',
      iconBox: 'bg-fuchsia-500/18 text-fuchsia-600 dark:text-fuchsia-300',
      statusText: 'text-fuchsia-700 dark:text-fuchsia-300'
    }
  ];

  return (
    <section aria-label="Hızlı geçişler" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">Hızlı geçişler</h3>
        <span className="text-xs text-[var(--color-text-muted)]">
          İhtiyacın olan bölüme doğrudan geç
        </span>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)] lg:grid-cols-4 lg:divide-y-0 lg:divide-x">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <button
              key={area.title}
              type="button"
              onClick={() => navigate(area.to)}
              className={`flex min-h-[44px] min-w-0 cursor-pointer items-start gap-3 p-3 text-left transition sm:p-3.5 ${area.cellBg}`}
            >
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${area.iconBox}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-sm font-semibold text-[var(--color-text)]">
                    {area.title}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-xs leading-snug text-[var(--color-text-muted)] break-words">
                  {area.subtitle}
                </p>
                <span className={`mt-1 inline-block text-xs font-medium ${area.statusText}`}>
                  {area.status}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
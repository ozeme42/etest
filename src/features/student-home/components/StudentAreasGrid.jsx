import React from 'react';
import {
  BookOpen,
  BarChart3,
  Headphones,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Colorful 4-pillar learning ecosystem hub + quick-access strip with up-to-date student routes.
 */
export default function StudentAreasGrid({
  pendingHomeworksCount = 0,
  gradeLevel = 5
}) {
  const navigate = useNavigate();

  const areas = [
    {
      title: 'Konu & Soru Takibi',
      subtitle: `${gradeLevel}. sınıf adım adım konu ilerlemen ve MEB kazanım takibi`,
      icon: GraduationCap,
      cardTint: 'from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/25 hover:border-emerald-400/60',
      iconBox: 'from-emerald-400 to-teal-600 shadow-emerald-500/25',
      linkColor: 'text-emerald-600 dark:text-emerald-300',
      to: '/student/konu-takibi',
      secondaryLink: { label: 'MEB Konu Takip', to: '/student/meb-curriculum' }
    },
    {
      title: 'Ödevler & Kitaplar',
      subtitle: pendingHomeworksCount > 0 ? `${pendingHomeworksCount} açık ödevin var · Kaynak kitaplar` : 'Atanan ödevlerin ve soru bankası kitapların',
      icon: BookOpen,
      cardTint: 'from-sky-500/10 via-blue-500/5 to-transparent border-sky-500/25 hover:border-sky-400/60',
      iconBox: 'from-sky-400 to-blue-600 shadow-sky-500/25',
      linkColor: 'text-sky-600 dark:text-sky-300',
      to: '/student/homeworks',
      secondaryLink: { label: 'Kitaplarım', to: '/student/books' }
    },
    {
      title: 'Gelişim & Hatalarım',
      subtitle: 'Test sonuçların, konu analizlerin ve yanlış defterin',
      icon: BarChart3,
      cardTint: 'from-indigo-500/10 via-violet-500/5 to-transparent border-indigo-500/25 hover:border-indigo-400/60',
      iconBox: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
      linkColor: 'text-indigo-600 dark:text-indigo-300',
      to: '/student-results',
      secondaryLink: { label: 'Yanlış Defterim', to: '/wrong-answers' }
    },
    {
      title: 'Odak & Denemeler',
      subtitle: 'Pomodoro çalışma odası ve genel deneme sınavların',
      icon: Headphones,
      cardTint: 'from-fuchsia-500/10 via-rose-500/5 to-transparent border-fuchsia-500/25 hover:border-fuchsia-400/60',
      iconBox: 'from-fuchsia-500 to-rose-600 shadow-fuchsia-500/25',
      linkColor: 'text-fuchsia-600 dark:text-fuchsia-300',
      to: '/study-room',
      secondaryLink: { label: 'Denemelerim', to: '/student/exams' }
    }
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-black text-[var(--color-text)]">⚡ Hızlı Geçişler</h3>
        <span className="text-xs font-semibold text-[var(--color-text-muted)]">
          İhtiyacın olan bölüme hemen git
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <button
              key={area.title}
              type="button"
              onClick={() => navigate(area.to)}
              className={`flex cursor-pointer items-start gap-3.5 rounded-[22px] border bg-gradient-to-br bg-[var(--color-surface)] p-4 text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${area.cardTint}`}
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${area.iconBox}`}>
                <Icon size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-sm font-black text-[var(--color-text)] sm:text-base">
                    {area.title}
                  </span>
                  <ChevronRight size={15} className="shrink-0 text-[var(--color-text-muted)]" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-snug text-[var(--color-text-muted)]">
                  {area.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
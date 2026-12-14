import React from 'react';
import {
  BookOpen,
  Calendar,
  BarChart3,
  Headphones,
  ChevronRight,
  GraduationCap,
  FileText,
  Compass,
  Target,
  BookMarked
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Colorful 4-pillar learning ecosystem hub + quick-access strip with up-to-date student routes.
 */
export default function StudentAreasGrid({
  pendingHomeworksCount = 0,
  goalsCount = 0,
  readingBooksCount = 0,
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

  const quickChips = [
    { label: 'Ders Özetleri', to: '/student/summaries', icon: FileText },
    { label: 'Yol Haritası', to: '/student/roadmap', icon: Compass },
    { label: goalsCount > 0 ? `Hedeflerim (${goalsCount})` : 'Hedefler & Takvim', to: '/goals', icon: Target },
    { label: `Kitap Okuma (${readingBooksCount})`, to: '/student/reading', icon: BookMarked },
    { label: 'Çalışma Planım', to: '/my-program', icon: Calendar }
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-[var(--color-text)]">🚀 Çalışma Ekosistemin</h3>
        <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
          Tüm araçlara tek dokunuşla eriş
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-4">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <div
              key={area.title}
              className={`flex flex-col justify-between rounded-[22px] border bg-gradient-to-br bg-[var(--color-surface)] p-3.5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-4 ${area.cardTint}`}
            >
              <button
                type="button"
                onClick={() => navigate(area.to)}
                className="flex items-start gap-3 text-left"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md sm:h-10 sm:w-10 sm:rounded-2xl ${area.iconBox}`}>
                  <Icon size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-black text-[var(--color-text)] sm:text-sm">
                      {area.title}
                    </span>
                    <ChevronRight size={13} className="shrink-0 text-[var(--color-text-muted)]" />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
                    {area.subtitle}
                  </p>
                </div>
              </button>

              {area.secondaryLink && (
                <button
                  type="button"
                  onClick={() => navigate(area.secondaryLink.to)}
                  className={`mt-3 border-t border-[var(--color-border)]/70 pt-2.5 text-left text-[11px] font-extrabold hover:underline ${area.linkColor}`}
                >
                  {area.secondaryLink.label} →
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Utility Strip */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {quickChips.map((chip) => {
          const ChipIcon = chip.icon;
          return (
            <button
              key={chip.to}
              type="button"
              onClick={() => navigate(chip.to)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/85 px-3 py-1.5 text-xs font-bold text-[var(--color-text-secondary)] shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-indigo-300"
            >
              <ChipIcon size={13} className="text-indigo-500" />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
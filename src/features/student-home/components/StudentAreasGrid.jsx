import React from 'react';
import { BookOpen, Calendar, BarChart3, Headphones, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Colorful, modern 4-pillar area hub replacing fragmented shortcut strips and nested tabs.
 */
export default function StudentAreasGrid({
  pendingHomeworksCount = 0,
  goalsCount = 0,
  readingBooksCount = 0
}) {
  const navigate = useNavigate();

  const areas = [
    {
      title: 'Dersler & Ödevler',
      subtitle: pendingHomeworksCount > 0 ? `${pendingHomeworksCount} açık ödev · Kitaplar & Derslig` : 'Kitaplar, Ödevler & Derslig',
      icon: BookOpen,
      cardTint: 'from-sky-500/10 via-blue-500/5 to-transparent border-sky-500/25 hover:border-sky-400/60',
      iconBox: 'from-sky-400 to-blue-600 shadow-sky-500/25',
      linkColor: 'text-sky-600 dark:text-sky-300',
      to: '/student/homeworks',
      secondaryLink: { label: 'Derslig 5. Sınıf', to: '/student/derslig' }
    },
    {
      title: 'Planım & Hedefler',
      subtitle: goalsCount > 0 ? `${goalsCount} aktif hedef · Yol haritası` : 'Hedefler, Program & Okuma',
      icon: Calendar,
      cardTint: 'from-indigo-500/10 via-violet-500/5 to-transparent border-indigo-500/25 hover:border-indigo-400/60',
      iconBox: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
      linkColor: 'text-indigo-600 dark:text-indigo-300',
      to: '/goals',
      secondaryLink: { label: `Kitap Okuma (${readingBooksCount})`, to: '/student/reading' }
    },
    {
      title: 'Gelişim & Sonuçlar',
      subtitle: 'Denemeler, Analiz & Yanlış Defteri',
      icon: BarChart3,
      cardTint: 'from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/25 hover:border-emerald-400/60',
      iconBox: 'from-emerald-400 to-teal-600 shadow-emerald-500/25',
      linkColor: 'text-emerald-600 dark:text-emerald-300',
      to: '/student-results',
      secondaryLink: { label: 'Yanlış Defterim', to: '/wrong-answers' }
    },
    {
      title: 'Çalışma Odası',
      subtitle: 'Odak sayacı & çalışma ortamı',
      icon: Headphones,
      cardTint: 'from-fuchsia-500/10 via-rose-500/5 to-transparent border-fuchsia-500/25 hover:border-fuchsia-400/60',
      iconBox: 'from-fuchsia-500 to-rose-600 shadow-fuchsia-500/25',
      linkColor: 'text-fuchsia-600 dark:text-fuchsia-300',
      to: '/study-room',
      secondaryLink: { label: 'Denemelerim', to: '/student/exams' }
    }
  ];

  return (
    <section>
      <h3 className="mb-2.5 text-sm font-black text-[var(--color-text)]">🚀 Çalışma Alanların</h3>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <div
              key={area.title}
              className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-br bg-[var(--color-surface)] p-3 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:rounded-3xl sm:p-4 ${area.cardTint}`}
            >
              <button
                type="button"
                onClick={() => navigate(area.to)}
                className="flex items-start gap-2.5 text-left sm:gap-3"
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md sm:h-10 sm:w-10 sm:rounded-2xl ${area.iconBox}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-black text-[var(--color-text)] sm:text-sm">
                      {area.title}
                    </span>
                    <ChevronRight size={13} className="shrink-0 text-[var(--color-text-muted)]" />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[var(--color-text-muted)] sm:text-xs">{area.subtitle}</p>
                </div>
              </button>

              {area.secondaryLink && (
                <button
                  type="button"
                  onClick={() => navigate(area.secondaryLink.to)}
                  className={`mt-2.5 border-t border-[var(--color-border)]/70 pt-2 text-left text-[10px] font-extrabold hover:underline sm:mt-3 sm:pt-2.5 sm:text-[11px] ${area.linkColor}`}
                >
                  {area.secondaryLink.label} →
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

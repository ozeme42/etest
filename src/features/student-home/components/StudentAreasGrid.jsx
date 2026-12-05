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
      subtitle: pendingHomeworksCount > 0 ? `${pendingHomeworksCount} açık ödev · Kitaplar & Özetler` : 'Kitaplar, Ödevler & Özetler',
      icon: BookOpen,
      cardTint: 'from-sky-500/10 via-blue-500/5 to-transparent border-sky-500/25 hover:border-sky-400/60',
      iconBox: 'from-sky-400 to-blue-600 shadow-sky-500/25',
      linkColor: 'text-sky-600 dark:text-sky-300',
      to: '/student/homeworks',
      secondaryLink: { label: 'Ders Özetleri', to: '/student/summaries' }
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
      <h3 className="mb-3 text-sm font-black text-[var(--color-text)]">🚀 Çalışma Alanların</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <div
              key={area.title}
              className={`flex flex-col justify-between rounded-3xl border bg-gradient-to-br bg-[var(--color-surface)] p-4 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${area.cardTint}`}
            >
              <button
                type="button"
                onClick={() => navigate(area.to)}
                className="flex items-start gap-3 text-left"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${area.iconBox}`}>
                  <Icon size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-black text-[var(--color-text)]">
                      {area.title}
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-[var(--color-text-muted)]" />
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{area.subtitle}</p>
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
    </section>
  );
}

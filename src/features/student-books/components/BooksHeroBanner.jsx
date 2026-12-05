import React from 'react';
import { Play, ChevronRight, Sparkles, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Focal hero banner highlighting the highest-priority book for the student.
 */
export default function BooksHeroBanner({ heroBook, studentId }) {
  const navigate = useNavigate();
  if (!heroBook) return null;

  const theme = getSubjectTheme(heroBook.primarySubject || heroBook.title);
  const nextTest = heroBook.nextIncompleteTest;
  const isUrgent = heroBook.remainingDays !== undefined && heroBook.remainingDays <= 3 && heroBook.progressPct < 100;

  return (
    <section
      className="relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sm:p-6"
      style={{
        background: isUrgent
          ? 'linear-gradient(135deg, #e11d48 0%, #f97316 55%, #f59e0b 100%)'
          : theme.gradient || 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #ec4899 100%)'
      }}
    >
      <div className="pointer-events-none absolute -top-14 -right-10 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold backdrop-blur-sm">
              <Sparkles size={12} />
              <span>{isUrgent ? 'Acil Kitap Görevi' : 'Önerilen Kitap'}</span>
            </span>
            <span className="rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
              %{heroBook.progressPct} tamamlandı · {heroBook.totalSolvedTests}/{heroBook.totalAssignedTests} test
            </span>
            {heroBook.remainingDays !== undefined && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white/90">
                <Clock size={12} />
                {heroBook.remainingDays} gün kaldı
              </span>
            )}
          </div>

          <h2 className="mt-2 truncate text-xl font-black tracking-tight sm:text-2xl">{heroBook.title}</h2>
          {nextTest && (
            <p className="mt-1 truncate text-xs font-semibold text-white/90">
              Sıradaki test: <span className="font-extrabold">{nextTest.name || nextTest.title}</span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {nextTest && (
            <button
              type="button"
              onClick={() => navigate(`/book-quiz/${nextTest.id}?studentId=${studentId}`, { state: { from: '/student/books' } })}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-50"
            >
              <Play size={15} fill="currentColor" className="text-indigo-600" />
              <span>Testi Çöz</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(`/student/books/${heroBook.id}`)}
            className="inline-flex items-center gap-1 rounded-2xl bg-white/20 px-4 py-3 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/30"
          >
            <span>İçeriği Gör</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}

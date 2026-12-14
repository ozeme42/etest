import React from 'react';
import { LayoutGrid, List, Star, RotateCcw, Edit3, Trash2 } from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import CircularProgressRing from './CircularProgressRing';

export default function CompletedBooksTabPanel({
  books = [],
  viewMode,
  setViewMode,
  isDark,
  isMobile = false,
  onUncompleteBook,
  onStartReadingBook,
  onOpenEdit,
  onDeleteBook,
}) {
  if (books.length === 0) {
    return (
      <EmptyState
        icon="🏆"
        title="Henüz bitirdiğin kitap yok"
        description="Okuduğun kitapları tamamladıkça burada rozetleri, puanların ve özet notlarınla arşivlenecek."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-black text-slate-900 dark:text-white m-0">
            ✅ Tamamlanan Kitaplar
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            {books.length} Kitap
          </span>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
              viewMode === 'grid'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid size={13} /> Dairesel
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
              viewMode === 'table'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List size={13} /> Tablo
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
          {books.map((book) => (
            <div
              key={book.id}
              className="relative rounded-2xl sm:rounded-3xl border border-emerald-500/30 bg-white/95 dark:bg-slate-900/85 p-3 sm:p-5 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-all"
            >
              <span className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 text-[9px] sm:text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black">
                ✓ Bitti
              </span>

              <div className="mt-4 sm:mt-2 mb-2.5 sm:mb-3.5">
                <CircularProgressRing
                  pct={100}
                  size={isMobile ? 96 : 138}
                  stroke={isMobile ? 7 : 9}
                  color="#10b981"
                  trackColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)'}
                >
                  <div
                    className="w-full h-full rounded-full flex flex-col items-center justify-center"
                    style={{
                      background: isDark
                        ? 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.75) 100%)'
                        : 'radial-gradient(circle, #ecfdf5 0%, #ffffff 100%)',
                    }}
                  >
                    <span className="text-xl leading-none">🏆</span>
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                      %100
                    </span>
                    <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      {book.totalPages} sf.
                    </span>
                  </div>
                </CircularProgressRing>
              </div>

              <div className="w-full mb-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white line-clamp-2 min-h-[2.4em] m-0">
                  {book.title}
                </h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                  {book.author ? `✍️ ${book.author}` : '—'}
                </p>
              </div>

              <div className="flex items-center gap-0.5 mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    fill={star <= (book.rating || 5) ? '#f59e0b' : 'transparent'}
                    color={star <= (book.rating || 5) ? '#f59e0b' : '#94a3b8'}
                  />
                ))}
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
                <span>🏁 Bitiş:</span>
                <strong>{book.finishDate || 'Tamamlandı'}</strong>
              </div>

              {book.notes && (
                <div className="w-full text-xs italic text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 rounded-xl px-3 py-1.5 mb-3 line-clamp-2">
                  💬 "{book.notes}"
                </div>
              )}

              <div className="w-full mt-auto space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `"${book.title}" kitabının bitti durumunu geri almak ve okunanlara geri taşımak istiyor musunuz?`
                        )
                      ) {
                        onUncompleteBook(book.id);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-extrabold cursor-pointer"
                  >
                    <RotateCcw size={12} /> Geri Al
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartReadingBook(book.id)}
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold cursor-pointer"
                  >
                    <RotateCcw size={12} /> Tekrar Oku
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenEdit(book)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                  >
                    <Edit3 size={12} /> Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`"${book.title}" kitabını silmek istiyor musunuz?`)) {
                        onDeleteBook(book.id);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                  >
                    <Trash2 size={12} /> Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Kitap &amp; Yazar</th>
                <th className="py-3 px-3 hidden sm:table-cell">Sayfa</th>
                <th className="py-3 px-3 hidden md:table-cell">Puan</th>
                <th className="py-3 px-3 hidden md:table-cell">Bitiş Tarihi</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
              {books.map((book) => (
                <tr key={book.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition">
                  <td className="py-3 px-4">
                    <div className="font-extrabold text-slate-900 dark:text-white">{book.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {book.author || 'Yazar belirtilmedi'}
                    </div>
                  </td>
                  <td className="py-3 px-3 hidden sm:table-cell text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    {book.totalPages} sf.
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell">
                    <div className="inline-flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={12}
                          fill={star <= (book.rating || 5) ? '#f59e0b' : 'transparent'}
                          color={star <= (book.rating || 5) ? '#f59e0b' : '#94a3b8'}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {book.finishDate || 'Tamamlandı'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartReadingBook(book.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold cursor-pointer"
                      >
                        Tekrar Oku
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEdit(book)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-300 cursor-pointer"
                        title="Düzenle"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`"${book.title}" kitabını silmek istiyor musunuz?`)) {
                            onDeleteBook(book.id);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 cursor-pointer"
                        title="Sil"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

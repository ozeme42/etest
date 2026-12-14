import React from 'react';
import {
  LayoutGrid,
  List,
  Plus,
  Bookmark,
  CheckCircle2,
  Edit3,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import { getBookColorObj } from '../domain/readingSelectors';
import CircularProgressRing from './CircularProgressRing';

export default function ReadingBooksTabPanel({
  books = [],
  viewMode,
  setViewMode,
  isDark,
  isMobile = false,
  onOpenAdd,
  onOpenProgress,
  onOpenFinish,
  onOpenEdit,
  onDeleteBook,
}) {
  if (books.length === 0) {
    return (
      <EmptyState
        icon="📚"
        title="Şu an okuduğun kitap yok"
        description="Okunacaklar listenden bir kitaba başla veya hemen yeni bir kitap ekleyerek serini başlat."
        actionLabel="+ Kitap Ekle & Başla"
        onAction={() => onOpenAdd('reading')}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-black text-slate-900 dark:text-white m-0">
            📖 Şu An Okunan Kitaplar
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-pink-500/15 text-pink-600 dark:text-pink-400">
            {books.length} Kitap
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm'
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
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List size={13} /> Tablo
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenAdd('reading')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-extrabold shadow-sm shadow-pink-500/25 hover:brightness-105 cursor-pointer"
          >
            <Plus size={14} /> Yeni Kitap Ekle
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
          {books.map((book) => {
            const colorObj = getBookColorObj(book.color);
            const total = Number(book.totalPages) || 0;
            const current = Number(book.currentPage) || 0;
            const progressPct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
            const remainingPages = Math.max(0, total - current);
            const strokeColor = colorObj.bg || '#ec4899';

            return (
              <div
                key={book.id}
                className="relative rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 p-3 sm:p-5 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-all"
              >
                <span
                  className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 text-[9px] sm:text-[11px] px-2 py-0.5 rounded-full font-extrabold"
                  style={{ background: colorObj.light, color: strokeColor }}
                >
                  {book.category || 'Roman'}
                </span>

                <div className="mt-4 sm:mt-2 mb-2.5 sm:mb-3.5">
                  <CircularProgressRing
                    pct={progressPct}
                    size={isMobile ? 96 : 138}
                    stroke={isMobile ? 7 : 9}
                    color={strokeColor}
                    trackColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)'}
                  >
                    <div
                      className="w-full h-full rounded-full flex flex-col items-center justify-center"
                      style={{
                        background: isDark
                          ? `radial-gradient(circle, ${colorObj.light} 0%, rgba(15,23,42,0.75) 100%)`
                          : `radial-gradient(circle, ${colorObj.light} 0%, #ffffff 100%)`,
                      }}
                    >
                      <span className="text-xl leading-none">📖</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white mt-0.5 tracking-tight">
                        %{progressPct}
                      </span>
                      <span className="text-[11px] font-extrabold mt-0.5" style={{ color: strokeColor }}>
                        {current} / {total} sf
                      </span>
                    </div>
                  </CircularProgressRing>
                </div>

                <div className="w-full mb-2.5">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white line-clamp-2 min-h-[2.4em] m-0">
                    {book.title}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                    {book.author ? `✍️ ${book.author}` : '—'}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 mb-3.5">
                  <span>Kalan:</span>
                  <strong style={{ color: remainingPages === 0 ? '#10b981' : strokeColor }}>
                    {remainingPages} sf.
                  </strong>
                  {book.startDate && (
                    <span className="text-slate-400">• 🗓️ {book.startDate}</span>
                  )}
                </div>

                <div className="w-full mt-auto space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProgress(book)}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-extrabold shadow-sm shadow-pink-500/25 hover:brightness-105 cursor-pointer"
                    >
                      <Bookmark size={13} /> Sayfa Gir
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFinish(book)}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm shadow-emerald-500/25 hover:brightness-105 cursor-pointer"
                    >
                      <CheckCircle2 size={13} /> Bitir
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onOpenEdit(book)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-bold hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 size={12} /> Sil
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Kitap &amp; Yazar</th>
                <th className="py-3 px-3 hidden md:table-cell">Başlama Tarihi</th>
                <th className="py-3 px-3 hidden sm:table-cell">İlerleme</th>
                <th className="py-3 px-3 hidden md:table-cell">Kalan</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
              {books.map((book) => {
                const colorObj = getBookColorObj(book.color);
                const total = Number(book.totalPages) || 0;
                const current = Number(book.currentPage) || 0;
                const progressPct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
                const remainingPages = Math.max(0, total - current);
                return (
                  <tr key={book.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {book.title}
                        </span>
                        <span
                          className="text-[11px] px-2 py-0.5 rounded-md font-extrabold"
                          style={{ background: colorObj.light, color: colorObj.bg }}
                        >
                          {book.category || 'Roman'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {book.author || 'Yazar belirtilmedi'}
                      </div>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {book.startDate || '—'}
                    </td>
                    <td className="py-3 px-3 hidden sm:table-cell min-w-[170px]">
                      <div className="flex items-center justify-between text-xs font-extrabold mb-1">
                        <span style={{ color: colorObj.bg }}>%{progressPct}</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {current}/{total} sf
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${progressPct}%`, background: colorObj.bg }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      {remainingPages} sf.
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProgress(book)}
                          className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Sayfa Gir
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenFinish(book)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Bitir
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

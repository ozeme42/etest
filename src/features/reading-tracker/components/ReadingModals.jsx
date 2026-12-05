import React from 'react';
import { X, Star, ArrowUpDown, GripVertical, ArrowUp, ArrowDown, Crown } from 'lucide-react';
import { READING_CATEGORIES, BOOK_COLORS } from '../../../context/ReadingContext';

export function ReorderQueueModal({
  isOpen,
  onClose,
  toReadBooks,
  draggedBookId,
  dragOverBookId,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveBookOrder,
  onSetBookOrderRank,
  onReorderToReadBooks,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-amber-500/25">
              <ArrowUpDown size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white m-0">
                Okuma Sırasını Düzenle
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                Sırayı butonlarla, açılır listeden veya sürükleyerek anında düzenle.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-white/10 bg-indigo-500/5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-300">
            ⚡ Otomatik Sırala:
          </span>
          <button
            type="button"
            onClick={() =>
              onReorderToReadBooks(
                [...toReadBooks].sort((a, b) => a.title.localeCompare(b.title, 'tr')).map((b) => b.id)
              )
            }
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            🔤 İsme Göre (A-Z)
          </button>
          <button
            type="button"
            onClick={() =>
              onReorderToReadBooks(
                [...toReadBooks]
                  .sort((a, b) => (Number(a.totalPages) || 0) - (Number(b.totalPages) || 0))
                  .map((b) => b.id)
              )
            }
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            📄 Sayfaya Göre (Azdan Çoğa)
          </button>
          <button
            type="button"
            onClick={() => onReorderToReadBooks([...toReadBooks].reverse().map((b) => b.id))}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            🔄 Ters Çevir
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          {toReadBooks.map((book, idx) => {
            const isFirst = idx === 0;
            const isDragOver = dragOverBookId === book.id && draggedBookId !== book.id;
            return (
              <div
                key={book.id}
                draggable
                onDragStart={(e) => onDragStart(e, book.id)}
                onDragOver={(e) => onDragOver(e, book.id)}
                onDrop={(e) => onDrop(e, book.id)}
                onDragEnd={onDragEnd}
                className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border cursor-grab transition ${
                  isDragOver
                    ? 'border-dashed border-indigo-500 bg-indigo-500/15'
                    : isFirst
                    ? 'border-amber-400/50 bg-amber-500/5'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <GripVertical size={16} className="text-slate-400 shrink-0" />
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                      isFirst
                        ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white'
                    }`}
                  >
                    {isFirst ? '👑 1' : idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {book.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {book.author ? `✍️ ${book.author} • ` : ''}
                      {book.totalPages} sf.
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={idx + 1}
                    onChange={(e) => onSetBookOrderRank(book.id, parseInt(e.target.value, 10))}
                    className="text-xs font-extrabold px-2 py-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {toReadBooks.map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        #{i + 1}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveBookOrder(book.id, -1)}
                    className="w-7 h-7 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === toReadBooks.length - 1}
                    onClick={() => onMoveBookOrder(book.id, 1)}
                    className="w-7 h-7 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                  {!isFirst && (
                    <button
                      type="button"
                      onClick={() => onSetBookOrderRank(book.id, 1)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[11px] font-black cursor-pointer"
                    >
                      <Crown size={11} /> 1. Yap
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Toplam {toReadBooks.length} kitap sıralandı
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-black shadow-sm cursor-pointer"
          >
            Tamamla &amp; Kapat
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddEditBookModal({ isOpen, onClose, selectedBook, formState, onSubmit }) {
  if (!isOpen) return null;
  const {
    formTitle,
    setFormTitle,
    formAuthor,
    setFormAuthor,
    formTotalPages,
    setFormTotalPages,
    formCurrentPage,
    setFormCurrentPage,
    formCategory,
    setFormCategory,
    formColor,
    setFormColor,
    formStatus,
    setFormStatus,
  } = formState;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[90vh] rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 dark:text-white m-0">
            {selectedBook ? 'Kitabı Düzenle' : 'Yeni Kitap Ekle'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 overflow-y-auto space-y-3.5">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Kitap Adı *
            </label>
            <input
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Örn: Şeker Portakalı, Nutuk, Çalıkuşu..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Yazar (İsteğe Bağlı)
            </label>
            <input
              value={formAuthor}
              onChange={(e) => setFormAuthor(e.target.value)}
              placeholder="Örn: José Mauro de Vasconcelos"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none focus:border-pink-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Toplam Sayfa *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formTotalPages}
                onChange={(e) => setFormTotalPages(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none focus:border-pink-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Şu Anki Sayfa
              </label>
              <input
                type="number"
                min="0"
                value={formCurrentPage}
                onChange={(e) => setFormCurrentPage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none focus:border-pink-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Kategori
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white outline-none cursor-pointer"
              >
                {READING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Renk Teması
              </label>
              <div className="flex items-center gap-1.5 flex-wrap pt-1.5">
                {BOOK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setFormColor(c.id)}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      formColor === c.id ? 'ring-2 ring-offset-2 ring-pink-500 scale-110' : ''
                    }`}
                    style={{ background: c.bg }}
                    title={c.id}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Başlangıç Durumu
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'to_read', label: '⏳ Okunacak' },
                { id: 'reading', label: '📖 Okunuyor' },
                { id: 'completed', label: '✅ Bitti' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFormStatus(s.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                    formStatus === s.id
                      ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-extrabold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black shadow-md shadow-pink-500/25 cursor-pointer"
            >
              {selectedBook ? 'Değişiklikleri Kaydet' : 'Kitabı Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProgressUpdateModal({ isOpen, onClose, selectedBook, formState, onSubmit }) {
  if (!isOpen || !selectedBook) return null;
  const { progressPage, setProgressPage, progressMinutes, setProgressMinutes } = formState;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white m-0">
              Okuma İlerlemesini Kaydet
            </h3>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 m-0">
              {selectedBook.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 space-y-4">
          <div className="rounded-2xl border border-pink-500/25 bg-pink-500/10 p-4 text-center">
            <span className="text-[11px] font-black uppercase text-pink-600 dark:text-pink-400">
              Şu Anda Kaldığın Sayfa
            </span>
            <div className="flex items-center justify-center gap-2 mt-2">
              <input
                type="number"
                min="0"
                max={selectedBook.totalPages}
                required
                value={progressPage}
                onChange={(e) => setProgressPage(e.target.value)}
                className="w-28 py-2 px-3 rounded-xl border-2 border-pink-500 bg-white dark:bg-slate-950 text-2xl font-black text-center text-slate-900 dark:text-white outline-none"
              />
              <span className="text-lg font-extrabold text-slate-500 dark:text-slate-400">
                / {selectedBook.totalPages}
              </span>
            </div>
            <div className="flex justify-center gap-1.5 mt-3">
              {[10, 20, 30, 50].map((add) => (
                <button
                  key={add}
                  type="button"
                  onClick={() =>
                    setProgressPage(
                      String(
                        Math.min(
                          selectedBook.totalPages,
                          (Number(progressPage) || selectedBook.currentPage || 0) + add
                        )
                      )
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-extrabold text-pink-600 dark:text-pink-300 cursor-pointer"
                >
                  +{add} sf
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Okuma Süresi (İsteğe Bağlı)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: '15 dk', mins: 15 },
                { label: '30 dk', mins: 30 },
                { label: '45 dk', mins: 45 },
                { label: '1 saat', mins: 60 },
              ].map((d) => (
                <button
                  key={d.mins}
                  type="button"
                  onClick={() => setProgressMinutes(String(d.mins))}
                  className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    Number(progressMinutes) === d.mins
                      ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-extrabold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black shadow-md shadow-pink-500/25 cursor-pointer"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FinishBookModal({ isOpen, onClose, selectedBook, formState, onSubmit }) {
  if (!isOpen || !selectedBook) return null;
  const { finishRating, setFinishRating, finishReview, setFinishReview } = formState;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="px-5 pt-6 pb-2 text-center">
          <div className="text-4xl mb-1">🎉</div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white m-0">
            Tebrikler, Bir Kitap Daha Bitti!
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
            "{selectedBook.title}" kitabını başarıyla tamamladın.
          </p>
        </div>

        <form onSubmit={onSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-extrabold uppercase text-center text-slate-500 dark:text-slate-400 mb-2">
              Kitabı Puanla
            </label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFinishRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    size={28}
                    fill={star <= finishRating ? '#f59e0b' : 'transparent'}
                    color={star <= finishRating ? '#f59e0b' : '#94a3b8'}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Kitap Hakkında Düşüncen / Kısa Özet (İsteğe Bağlı)
            </label>
            <textarea
              rows={3}
              value={finishReview}
              onChange={(e) => setFinishReview(e.target.value)}
              placeholder="Bu kitap sana ne kattı, en çok hangi karakteri veya bölümü sevdin?..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none resize-none focus:border-emerald-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-extrabold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="submit"
              className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-md shadow-emerald-500/25 cursor-pointer"
            >
              Bitenlere Ekle ✓
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickLogModal({ isOpen, onClose, readingBooks = [], formState, onSubmit }) {
  if (!isOpen) return null;
  const { quickPages, setQuickPages, quickTitle, setQuickTitle } = formState;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 dark:text-white m-0">
            ⚡ Hızlı Okuma Girişi
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Kitap Adı veya Seçim
            </label>
            {readingBooks.length > 0 ? (
              <select
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white outline-none"
              >
                <option value="">-- Okuduğun Kitaplardan Seç --</option>
                {readingBooks.map((b) => (
                  <option key={b.id} value={b.title}>
                    📖 {b.title}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Okuduğun kitabın adı..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Bugün Kaç Sayfa Okudun?
            </label>
            <input
              type="number"
              min="1"
              required
              value={quickPages}
              onChange={(e) => setQuickPages(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl border-2 border-pink-500 bg-white dark:bg-white/5 text-xl font-black text-center text-slate-900 dark:text-white outline-none"
            />
            <div className="flex justify-center gap-1.5 mt-2">
              {[10, 15, 20, 30, 50].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuickPages(String(cnt))}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer ${
                    Number(quickPages) === cnt
                      ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cnt} sf
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-extrabold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black shadow-md shadow-pink-500/25 cursor-pointer"
            >
              Günlüğe Ekle ✓
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

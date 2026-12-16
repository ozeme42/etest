import React, { useState } from 'react';
import { ListPlus, Plus } from 'lucide-react';

export default function SetupStep3Reading({
  readingBooks,
  readingFeedback,
  onAddSingleBook,
  onBulkAddBooks
}) {
  const [readTitle, setReadTitle] = useState('');
  const [readAuthor, setReadAuthor] = useState('');
  const [readPages, setReadPages] = useState(160);
  const [showBulkReading, setShowBulkReading] = useState(false);
  const [bulkReadingText, setBulkReadingText] = useState('');

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text)]">3. Okuma kitaplarını ekle</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            İstersen çalışma programına her gün otomatik 20 dakikalık okuma görevi eklenir
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowBulkReading((v) => !v)}
          aria-expanded={showBulkReading}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)]"
        >
          <ListPlus className="w-4 h-4" />
          Toplu okuma listesi yapıştır
        </button>
      </div>

      {readingFeedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {readingFeedback}
        </div>
      )}

      {showBulkReading && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-2">
          <p className="text-xs text-[var(--color-text-secondary)]">
            Her satıra <strong>Kitap Adı | Yazar | Sayfa Sayısı</strong> yaz:
          </p>
          <textarea
            rows={4}
            value={bulkReadingText}
            onChange={(e) => setBulkReadingText(e.target.value)}
            placeholder={'Küçük Prens | Antoine de Saint-Exupery | 112\nŞeker Portakalı | Jose Mauro de Vasconcelos | 200'}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-base sm:text-sm text-[var(--color-text)]"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                if (!bulkReadingText.trim()) return;
                await onBulkAddBooks(bulkReadingText);
                setBulkReadingText('');
                setShowBulkReading(false);
              }}
              className="min-h-[44px] rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Kitapları ekle
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!readTitle.trim()) return;
          await onAddSingleBook({ title: readTitle.trim(), author: readAuthor.trim(), totalPages: readPages });
          setReadTitle('');
          setReadAuthor('');
        }}
        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">Kitap adı</label>
          <input
            type="text"
            value={readTitle}
            onChange={(e) => setReadTitle(e.target.value)}
            placeholder="Örn: Küçük Prens"
            className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base sm:text-sm text-[var(--color-text)]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">Yazar</label>
          <input
            type="text"
            value={readAuthor}
            onChange={(e) => setReadAuthor(e.target.value)}
            placeholder="Yazar adı"
            className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base sm:text-sm text-[var(--color-text)]"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">Sayfa</label>
          <input
            type="number"
            min="10"
            value={readPages}
            onChange={(e) => setReadPages(Number(e.target.value))}
            className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2 text-center text-base sm:text-sm text-[var(--color-text)]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" />
            Ekle
          </button>
        </div>
      </form>

      <div>
        <h3 className="text-xs font-bold text-[var(--color-text-secondary)] mb-2">
          Okuma kitaplığın ({readingBooks.length})
        </h3>
        {readingBooks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
            Henüz okuma kitabı eklenmedi.
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40">
            {readingBooks.map((rb) => (
              <div key={rb.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--color-text)] truncate">{rb.title}</div>
                  <div className="text-xs text-[var(--color-text-muted)] truncate">
                    {rb.author} · {rb.totalPages || 0} sayfa
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 shrink-0">
                  {rb.status === 'reading' ? 'Şu an okunuyor' : rb.status === 'completed' ? 'Bitti' : 'Sırada'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
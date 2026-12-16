import React, { useState } from 'react';
import { ListPlus, Plus, Check, Layers, Camera } from 'lucide-react';

export default function SetupStep2Books({
  topicPoolDraft,
  displayedBooks,
  selectedBookSubjects,
  onToggleBookSubject,
  bookFeedback,
  onQuickCreateSelectedBooks,
  onBulkPasteBooks,
  onOpenAddBookModal,
  onOpenPhotoBookModal
}) {
  const [quickBookPublisher, setQuickBookPublisher] = useState('Kendi Kaynağım');
  const [quickTestsPerBook, setQuickTestsPerBook] = useState(20);
  const [quickQuestionsPerTest, setQuickQuestionsPerTest] = useState(12);
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [bulkBooksText, setBulkBooksText] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const availableSubjects =
    topicPoolDraft.length > 0
      ? topicPoolDraft.map((s) => s.name)
      : ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">2. Kendi soru bankalarını toplu ekle</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Derslerini işaretle, tüm seçili dersler için tek tıkla kendi soru bankalarını oluştur
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowBulkBox((v) => !v)}
              aria-expanded={showBulkBox}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              <ListPlus className="w-4 h-4" />
              Metinden toplu yapıştır
            </button>
            <button
              type="button"
              onClick={onOpenPhotoBookModal || onOpenAddBookModal}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <Camera className="w-4 h-4" />
              İçindekiler / Çözüm Fotosuyla Ekle
            </button>
            <button
              type="button"
              onClick={onOpenAddBookModal}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              <Plus className="w-4 h-4" />
              Özel çoklu dersli kitap ekle
            </button>
          </div>
        </div>

        {bookFeedback && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {bookFeedback}
          </div>
        )}

        {showBulkBox && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 space-y-2">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Her satıra <strong>Kitap Adı | Yayın | Dersler | Test Sayısı | Soru/Test</strong> yaz:
            </p>
            <textarea
              rows={4}
              value={bulkBooksText}
              onChange={(e) => setBulkBooksText(e.target.value)}
              placeholder={'5. Sınıf Bumerang Türkçe | Günay | Türkçe | 24 | 10\n5. Sınıf Fen Soru Bankası | Hiper | Fen Bilimleri | 20 | 12'}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-base sm:text-sm text-[var(--color-text)]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isCreating}
                onClick={async () => {
                  if (!bulkBooksText.trim() || isCreating) return;
                  setIsCreating(true);
                  try {
                    await onBulkPasteBooks(bulkBooksText);
                    setBulkBooksText('');
                    setShowBulkBox(false);
                  } finally {
                    setIsCreating(false);
                  }
                }}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Kitapları oluştur
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5 space-y-3">
          <div className="text-xs font-semibold text-[var(--color-text)]">
            Hızlı toplu oluştur (Seçtiğin her ders için 1 soru bankası oluşturur)
          </div>
          <div className="flex flex-wrap gap-2">
            {availableSubjects.map((name) => {
              const picked = selectedBookSubjects.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onToggleBookSubject(name)}
                  aria-pressed={picked}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    picked
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                  }`}
                >
                  {picked && <Check className="w-3.5 h-3.5" />}
                  {name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                Ortak yayın adı
              </label>
              <input
                type="text"
                value={quickBookPublisher}
                onChange={(e) => setQuickBookPublisher(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base sm:text-sm text-[var(--color-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                Kitap başı test
              </label>
              <input
                type="number"
                min="1"
                max="150"
                value={quickTestsPerBook}
                onChange={(e) => setQuickTestsPerBook(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base sm:text-sm text-[var(--color-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                Test başı soru
              </label>
              <input
                type="number"
                min="1"
                max="150"
                value={quickQuestionsPerTest}
                onChange={(e) => setQuickQuestionsPerTest(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base sm:text-sm text-[var(--color-text)]"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={selectedBookSubjects.length === 0 || isCreating}
            onClick={async () => {
              if (isCreating) return;
              setIsCreating(true);
              try {
                await onQuickCreateSelectedBooks({
                  publisher: quickBookPublisher,
                  testCount: quickTestsPerBook,
                  questionsPerTest: quickQuestionsPerTest
                });
              } finally {
                setIsCreating(false);
              }
            }}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
          >
            <Layers className="w-4 h-4" />
            {isCreating ? 'Kitaplar oluşturuluyor...' : `Seçili ${selectedBookSubjects.length} ders için soru bankası oluştur`}
          </button>
        </div>

        <div>
          <h3 className="text-xs font-bold text-[var(--color-text-secondary)] mb-2">
            Kitaplığındaki soru bankaları ({displayedBooks.length})
          </h3>
          {displayedBooks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
              Henüz soru bankan yok. Yukarıdan hızlıca oluşturabilir veya bu adımı şimdilik geçebilirsin.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40">
              {displayedBooks.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--color-text)] truncate">{b.title}</div>
                    <div className="text-xs text-[var(--color-text-muted)] truncate">
                      {b.publisher || 'Kendi Kaynağım'} · {b.totalTests || 0} test
                    </div>
                  </div>
                  <span className="rounded-full bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-300 shrink-0">
                    %{b.progressPct || 0}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Check,
  Layers,
  Lightbulb,
  ListPlus,
  Plus
} from 'lucide-react';

export default function SetupStep2Books({
  topicPoolDraft,
  displayedBooks,
  selectedBookSubjects,
  onToggleBookSubject,
  bookFeedback,
  onQuickCreateSelectedBooks,
  onBulkPasteBooks,
  onOpenAddBookModal,
  onOpenPhotoBookModal,
  onOpenBooksPage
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

  const openPhotoMode = onOpenPhotoBookModal || onOpenAddBookModal;

  return (
    <div className="ssu-section">
      <div className="ssu-intro">
        <span className="ssu-intro-ico is-sky" aria-hidden="true">
          <BookOpen size={20} />
        </span>
        <div className="ssu-intro-body">
          <span className="ssu-optional">İsteğe bağlı</span>
          <h2>Soru bankalarını en kolay sana uyan yolla ekleyebilirsin</h2>
          <p>
            İstersen kamerayla içindekiler sayfasını çekebilir, kitabı kendin tanımlayabilir, birden fazla
            kitabı metinden yapıştırabilir ya da derslerini seçip tek tıkla oluşturabilirsin. Hiçbirini
            yapmak zorunda değilsin.
          </p>
        </div>
      </div>

      {bookFeedback && (
        <div className="ssu-feedback" role="status">
          <Check size={15} aria-hidden="true" />
          <span>{bookFeedback}</span>
        </div>
      )}

      <div className="ssu-methods" role="group" aria-label="Kitap ekleme yöntemleri">
        <button
          type="button"
          onClick={openPhotoMode}
          className="ssu-method is-featured"
        >
          <span className="ssu-method-ico" aria-hidden="true">
            <Camera size={18} />
          </span>
          <span className="ssu-method-body">
            <strong>Fotoğrafla ekle</strong>
            <span>İçindekiler veya çözüm sayfasını çekebilirsin.</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAddBookModal}
          className="ssu-method is-sky"
        >
          <span className="ssu-method-ico" aria-hidden="true">
            <Plus size={18} />
          </span>
          <span className="ssu-method-body">
            <strong>Kendim ekleyeyim</strong>
            <span>Çok dersli kitabı adım adım tanımlayabilirsin.</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowBulkBox((v) => !v)}
          aria-expanded={showBulkBox}
          className={`ssu-method${showBulkBox ? ' is-open' : ''}`}
        >
          <span className="ssu-method-ico" aria-hidden="true">
            <ListPlus size={18} />
          </span>
          <span className="ssu-method-body">
            <strong>Metinden yapıştırayım</strong>
            <span>Birden fazla kitabı satır satır ekleyebilirsin.</span>
          </span>
        </button>
      </div>

      {showBulkBox && (
        <div className="ssu-bulk">
          <p className="ssu-bulk-title">
            <Lightbulb size={14} aria-hidden="true" />
            Her satıra şu sırayla yazabilirsin:{' '}
            <strong>Kitap Adı | Yayın | Dersler | Test Sayısı | Soru/Test</strong>
          </p>
          <div className="ssu-sample">
            {'5. Sınıf Bumerang Türkçe | Günay | Türkçe | 24 | 10\n5. Sınıf Fen Soru Bankası | Hiper | Fen Bilimleri | 20 | 12'}
          </div>
          <textarea
            rows={4}
            value={bulkBooksText}
            onChange={(e) => setBulkBooksText(e.target.value)}
            placeholder={'5. Sınıf Bumerang Türkçe | Günay | Türkçe | 24 | 10\n5. Sınıf Fen Soru Bankası | Hiper | Fen Bilimleri | 20 | 12'}
            aria-label="Toplu kitap listesi"
            className="ssu-textarea"
          />
          <div className="ssu-bulk-foot">
            <button
              type="button"
              onClick={() => setShowBulkBox(false)}
              className="ssu-btn is-ghost is-sm"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={isCreating || !bulkBooksText.trim()}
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
              className="ssu-btn is-indigo is-sm"
            >
              <Layers size={14} aria-hidden="true" />
              Kitapları oluştur
            </button>
          </div>
        </div>
      )}

      <section className="ssu-card" aria-label="Hızlı toplu oluştur">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <Layers size={16} aria-hidden="true" />
              Hızlıca toplu oluştur
            </h3>
            <p className="ssu-card-sub">
              Derslerini işaretle; her biri için otomatik bir soru bankası hazırlansın. İstersen yayın
              adını ve test sayısını da değiştirebilirsin.
            </p>
          </div>
        </div>

        <div className="ssu-quick-subjects">
          <div className="ssu-field-label">Hangi dersler için oluşturmak istersin?</div>
          <div className="ssu-quick-chips" role="group" aria-label="Ders seçimi">
            {availableSubjects.map((name) => {
              const picked = selectedBookSubjects.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onToggleBookSubject(name)}
                  aria-pressed={picked}
                  className={`ssu-chip${picked ? ' is-on' : ''}`}
                >
                  {picked && <Check size={13} aria-hidden="true" />}
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ssu-form-grid is-books">
          <div className="ssu-field">
            <label className="ssu-label" htmlFor="ssu-quick-publisher">Ortak yayın adı</label>
            <input
              id="ssu-quick-publisher"
              type="text"
              value={quickBookPublisher}
              onChange={(e) => setQuickBookPublisher(e.target.value)}
              className="ssu-input"
            />
            <span className="ssu-field-hint">İstersen kendi kaynağın olarak bırakabilirsin.</span>
          </div>
          <div className="ssu-field">
            <label className="ssu-label" htmlFor="ssu-quick-tests">Kitap başı test</label>
            <input
              id="ssu-quick-tests"
              type="number"
              min="1"
              max="150"
              value={quickTestsPerBook}
              onChange={(e) => setQuickTestsPerBook(Number(e.target.value))}
              className="ssu-input"
            />
          </div>
          <div className="ssu-field">
            <label className="ssu-label" htmlFor="ssu-quick-questions">Test başı soru</label>
            <input
              id="ssu-quick-questions"
              type="number"
              min="1"
              max="150"
              value={quickQuestionsPerTest}
              onChange={(e) => setQuickQuestionsPerTest(Number(e.target.value))}
              className="ssu-input"
            />
          </div>
        </div>

        <div className="ssu-quick-foot">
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
            className="ssu-btn is-sky is-block-mobile"
          >
            <Layers size={15} aria-hidden="true" />
            {isCreating
              ? 'Kitaplar oluşturuluyor...'
              : selectedBookSubjects.length > 0
                ? `Seçili ${selectedBookSubjects.length} ders için soru bankası oluştur`
                : 'Önce bir ders seçebilirsin'}
          </button>
          <span className="ssu-quick-hint">
            İstersen bu bölümü sonraya bırakıp kitaplarını daha sonra da ekleyebilirsin.
          </span>
        </div>
      </section>

      <section className="ssu-card" aria-label="Kitaplığındaki soru bankaları">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <BookOpen size={16} aria-hidden="true" />
              Kitaplığındaki soru bankaları ({displayedBooks.length})
            </h3>
            <p className="ssu-card-sub">
              Eklediğin kitaplar burada görünür; testlerini çözdükçe ilerlemen otomatik güncellenir.
            </p>
          </div>
          {onOpenBooksPage && (
            <button type="button" onClick={onOpenBooksPage} className="ssu-linkbtn">
              Kitaplarım
              <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {displayedBooks.length === 0 ? (
          <div className="ssu-empty">
            <div className="ssu-empty-title">Henüz soru bankası eklemedin</div>
            <p>
              Soru bankalarını ekledikçe burada görünür ve Kitaplarım sayfasından ilerlemeni kolayca
              takip edebilirsin. İstersen bu adımı sonraya bırakabilirsin.
            </p>
          </div>
        ) : (
          <div className="ssu-list">
            {displayedBooks.map((b) => {
              const pct = Math.min(100, Math.max(0, Number(b.progressPct) || 0));
              return (
                <div key={b.id} className="ssu-list-row">
                  <span className="ssu-row-ico is-sky" aria-hidden="true">
                    <BookOpen size={16} />
                  </span>
                  <div className="ssu-row-body">
                    <div className="ssu-row-title">{b.title}</div>
                    <div className="ssu-row-sub">
                      {b.publisher || 'Kendi Kaynağım'} · {b.totalTests || 0} test
                    </div>
                    <div className="ssu-progress-row">
                      <div className="ssu-bar is-sky" aria-hidden="true">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                      <span className="ssu-progress-pct">%{pct}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

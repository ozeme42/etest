import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookHeart,
  BookMarked,
  CheckCircle2,
  Lightbulb,
  ListPlus,
  Plus
} from 'lucide-react';

export default function SetupStep3Reading({
  readingBooks,
  readingFeedback,
  onAddSingleBook,
  onBulkAddBooks,
  onOpenReadingPage
}) {
  const [readTitle, setReadTitle] = useState('');
  const [readAuthor, setReadAuthor] = useState('');
  const [readPages, setReadPages] = useState(160);
  const [showBulkReading, setShowBulkReading] = useState(false);
  const [bulkReadingText, setBulkReadingText] = useState('');

  return (
    <div className="ssu-section">
      <div className="ssu-intro">
        <span className="ssu-intro-ico is-emerald" aria-hidden="true">
          <BookHeart size={20} />
        </span>
        <div className="ssu-intro-body">
          <span className="ssu-optional">İsteğe bağlı</span>
          <h2>Okuma kitaplarını ekleyip okumaya başlayabilirsin</h2>
          <p>
            İstersen okuduğun ya da okumak istediğin bir kitabı ekleyebilirsin. Okuma sayfasında
            kaldığın sayfayı kaydedebilir, günlük okuma planını oluşturup serini koruyabilirsin.
          </p>
        </div>
      </div>

      {readingFeedback && (
        <div className="ssu-feedback" role="status">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{readingFeedback}</span>
        </div>
      )}

      <section className="ssu-card" aria-label="Okuma kitabı ekle">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <Plus size={16} aria-hidden="true" />
              Bir kitap ekleyebilirsin
            </h3>
            <p className="ssu-card-sub">
              Kitabın adını, yazarını ve sayfa sayısını yazman yeterli; istersen birden fazla kitabı
              toplu da yapıştırabilirsin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBulkReading((v) => !v)}
            aria-expanded={showBulkReading}
            className={`ssu-btn is-sm${showBulkReading ? ' is-indigo' : ' is-ghost'}`}
          >
            <ListPlus size={14} aria-hidden="true" />
            Toplu yapıştır
          </button>
        </div>

        {showBulkReading && (
          <div className="ssu-bulk is-emerald">
            <p className="ssu-bulk-title">
              <Lightbulb size={14} aria-hidden="true" />
              Her satıra <strong>Kitap Adı | Yazar | Sayfa Sayısı</strong> yazabilirsin:
            </p>
            <div className="ssu-sample">
              {'Küçük Prens | Antoine de Saint-Exupery | 112\nŞeker Portakalı | Jose Mauro de Vasconcelos | 200'}
            </div>
            <textarea
              rows={4}
              value={bulkReadingText}
              onChange={(e) => setBulkReadingText(e.target.value)}
              placeholder={'Küçük Prens | Antoine de Saint-Exupery | 112\nŞeker Portakalı | Jose Mauro de Vasconcelos | 200'}
              aria-label="Toplu okuma kitabı listesi"
              className="ssu-textarea"
            />
            <div className="ssu-bulk-foot">
              <button
                type="button"
                onClick={() => setShowBulkReading(false)}
                className="ssu-btn is-ghost is-sm"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={!bulkReadingText.trim()}
                onClick={async () => {
                  if (!bulkReadingText.trim()) return;
                  await onBulkAddBooks(bulkReadingText);
                  setBulkReadingText('');
                  setShowBulkReading(false);
                }}
                className="ssu-btn is-emerald is-sm"
              >
                <ListPlus size={14} aria-hidden="true" />
                Kitapları ekle
              </button>
            </div>
          </div>
        )}

        <form
          className="ssu-read-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!readTitle.trim()) return;
            await onAddSingleBook({ title: readTitle.trim(), author: readAuthor.trim(), totalPages: readPages });
            setReadTitle('');
            setReadAuthor('');
          }}
        >
          <div className="ssu-read-grid">
            <div className="ssu-field">
              <label className="ssu-label" htmlFor="ssu-read-title">Kitap adı</label>
              <input
                id="ssu-read-title"
                type="text"
                value={readTitle}
                onChange={(e) => setReadTitle(e.target.value)}
                placeholder="Örn: Küçük Prens"
                className="ssu-input"
              />
            </div>
            <div className="ssu-field">
              <label className="ssu-label" htmlFor="ssu-read-author">Yazar</label>
              <input
                id="ssu-read-author"
                type="text"
                value={readAuthor}
                onChange={(e) => setReadAuthor(e.target.value)}
                placeholder="Yazar adı"
                className="ssu-input"
              />
            </div>
            <div className="ssu-field is-pages">
              <label className="ssu-label" htmlFor="ssu-read-pages">Sayfa</label>
              <input
                id="ssu-read-pages"
                type="number"
                min="10"
                value={readPages}
                onChange={(e) => setReadPages(Number(e.target.value))}
                className="ssu-input is-center"
              />
            </div>
          </div>
          <div className="ssu-read-actions">
            <button type="submit" className="ssu-btn is-emerald is-block-mobile">
              <Plus size={15} aria-hidden="true" />
              Kitabı ekle
            </button>
          </div>
        </form>

        <p className="ssu-helper-line">
          <Lightbulb size={14} aria-hidden="true" />
          <span>
            İlk eklediğin kitap otomatik olarak “Şu an okunuyor” durumuna geçer; sonra eklediklerin
            sıraya alınır.
          </span>
        </p>
      </section>

      <section className="ssu-card" aria-label="Okuma kitaplığı">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <BookMarked size={16} aria-hidden="true" />
              Okuma kitaplığın ({readingBooks.length})
            </h3>
            <p className="ssu-card-sub">
              Eklediğin kitapları burada görürsün; okuma sayfasında sayfa sayfa ilerleyebilirsin.
            </p>
          </div>
          {onOpenReadingPage && (
            <button type="button" onClick={onOpenReadingPage} className="ssu-linkbtn">
              Okuma sayfam
              <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {readingBooks.length === 0 ? (
          <div className="ssu-empty">
            <div className="ssu-empty-title">Okuma listen henüz boş</div>
            <p>
              İstersen yukarıdan bir kitap ekleyebilir veya bu işi sonraya bırakabilirsin. Kitaplarını
              eklediğinde burada görünür ve okuma sayfasından takip edebilirsin.
            </p>
          </div>
        ) : (
          <div className="ssu-list">
            {readingBooks.map((rb) => {
              const totalPages = Number(rb.totalPages) || 0;
              const currentPage = Number(rb.currentPage) || 0;
              const pct = rb.status === 'completed'
                ? 100
                : totalPages > 0
                  ? Math.min(100, Math.round((currentPage / totalPages) * 100))
                  : 0;
              const statusLabel = rb.status === 'reading'
                ? 'Şu an okunuyor'
                : rb.status === 'completed'
                  ? 'Bitti'
                  : 'Sırada';
              const statusClass = rb.status === 'reading'
                ? 'is-reading'
                : rb.status === 'completed'
                  ? 'is-done'
                  : 'is-todo';
              return (
                <div key={rb.id} className="ssu-list-row is-reading">
                  <span className="ssu-row-ico is-emerald" aria-hidden="true">
                    <BookMarked size={16} />
                  </span>
                  <div className="ssu-row-body">
                    <div className="ssu-row-title-line">
                      <div className="ssu-row-title">{rb.title}</div>
                      <span className={`ssu-pill ${statusClass}`}>{statusLabel}</span>
                    </div>
                    <div className="ssu-row-sub">
                      {rb.author || 'Bilinmeyen Yazar'} · {totalPages} sayfa
                      {rb.status === 'reading' ? ` · ${currentPage}. sayfada` : ''}
                    </div>
                    <div className="ssu-progress-row">
                      <div className="ssu-bar is-emerald" aria-hidden="true">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                      <span className="ssu-progress-pct is-emerald">%{pct}</span>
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

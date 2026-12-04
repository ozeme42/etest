import React, { useState } from 'react';
import { BookMarked, Plus, CheckCircle2, LayoutGrid, Sparkles, BookOpen, Play } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function SimpleReadingView({
  readingBooks = [],
  toReadBooks = [],
  completedBooks = [],
  stats = {},
  onAddBook,
  onStartReading,
  onUpdateProgress,
  onCompleteBook,
  onSwitchToDetailed,
  isDark = false,
  isMobile = false,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('160');
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? '' : c)), 2300);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddBook({
      title: title.trim(),
      author: author.trim(),
      totalPages: Math.max(10, Number(totalPages) || 120),
      currentPage: 0,
      category: 'Roman',
      color: 'indigo',
      status: 'reading',
    });
    setTitle('');
    setAuthor('');
    setTotalPages('160');
    setShowAddForm(false);
    notify('📖 Yeni kitap rafına eklendi!');
  };

  const handleStepPages = (book, step) => {
    const curr = Number(book.currentPage || 0);
    const total = Math.max(1, Number(book.totalPages || 100));
    const next = Math.min(total, curr + step);
    onUpdateProgress(book.id, next, Math.round(step * 1.5));
    if (next >= total) {
      onCompleteBook(book.id, { rating: 5, review: '' });
      try { confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } }); } catch {}
      notify(`🎉 Harika! "${book.title}" kitabını bitirdin!`);
    } else {
      notify(`✨ +${step} sayfa işlendi (${next}/${total})`);
    }
  };

  const bgPage = isDark ? '#0b0f19' : '#f4f6fb';
  const surface = isDark ? '#141927' : '#ffffff';
  const subSurface = isDark ? '#1c2336' : '#f8fafc';
  const border = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ minHeight: '100vh', background: bgPage, padding: isMobile ? '0.85rem 0.65rem 5rem' : '1.4rem clamp(1rem, 2.5vw, 2.5rem) 4rem', fontFamily: "'Outfit', system-ui, sans-serif", boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* Top Calm Header */}
        <div
          style={{
            background: surface,
            border: `1.5px solid ${border}`,
            borderRadius: 20,
            padding: isMobile ? '0.95rem' : '1.1rem 1.4rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookMarked size={21} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: isMobile ? '1.15rem' : '1.35rem', fontWeight: 900, color: textMain }}>
                📖 Kitap Okuma Köşem
              </h1>
              <div style={{ fontSize: '0.76rem', color: textMuted, fontWeight: 700 }}>
                Şu an {readingBooks.length} kitap okunuyor • {completedBooks.length} kitap bitirildi • Toplam {stats?.totalPagesRead || 0} sayfa
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              style={{
                padding: '0.48rem 0.9rem',
                borderRadius: 11,
                border: 'none',
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                color: 'white',
                fontWeight: 900,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Plus size={15} /> Yeni Kitap Ekle
            </button>

            <button
              type="button"
              onClick={onSwitchToDetailed}
              style={{
                padding: '0.48rem 0.85rem',
                borderRadius: 11,
                border: `1px dashed ${border}`,
                background: 'transparent',
                color: textMuted,
                fontWeight: 800,
                fontSize: '0.75rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <LayoutGrid size={14} /> Detaylı Okuma Merkezi
            </button>
          </div>
        </div>

        {toast && (
          <div style={{ padding: '0.55rem 0.95rem', borderRadius: 12, background: isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7', border: '1px solid #10b981', color: isDark ? '#6ee7b7' : '#047857', fontWeight: 900, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={15} /> {toast}
          </div>
        )}

        {/* Quick Add Form */}
        {showAddForm && (
          <form
            onSubmit={handleAdd}
            style={{
              background: surface,
              border: '1.5px solid #ec4899',
              borderRadius: 18,
              padding: '1rem',
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1.5fr 1fr 110px auto',
              gap: '0.65rem',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Kitap adı..."
              style={{ padding: '0.55rem 0.8rem', borderRadius: 10, border: `1.5px solid ${border}`, background: subSurface, color: textMain, fontSize: '0.84rem', fontWeight: 700 }}
            />
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Yazar (isteğe bağlı)"
              style={{ padding: '0.55rem 0.8rem', borderRadius: 10, border: `1.5px solid ${border}`, background: subSurface, color: textMain, fontSize: '0.84rem' }}
            />
            <input
              type="number"
              min="10"
              value={totalPages}
              onChange={(e) => setTotalPages(e.target.value)}
              placeholder="Sayfa"
              style={{ padding: '0.55rem 0.8rem', borderRadius: 10, border: `1.5px solid ${border}`, background: subSurface, color: textMain, fontSize: '0.84rem', fontWeight: 800 }}
            />
            <button
              type="submit"
              style={{ padding: '0.58rem 1.1rem', borderRadius: 10, border: 'none', background: '#ec4899', color: 'white', fontWeight: 900, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              Kaydet
            </button>
          </form>
        )}

        {/* Reading Now */}
        <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 900, color: textMain }}>
            🌟 Şu An Okuduğum Kitaplar ({readingBooks.length})
          </h2>

          {readingBooks.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: textMuted, fontWeight: 700, fontSize: '0.85rem' }}>
              Şu an okuduğun kitap yok. Yukarıdan &quot;Yeni Kitap Ekle&quot; diyerek başlayabilirsin! 📖
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(310px, 1fr))', gap: '0.85rem' }}>
              {readingBooks.map((book) => {
                const curr = Number(book.currentPage || 0);
                const total = Math.max(1, Number(book.totalPages || 100));
                const pct = Math.min(100, Math.round((curr / total) * 100));
                return (
                  <div
                    key={book.id}
                    style={{
                      background: subSurface,
                      border: `1.5px solid ${border}`,
                      borderRadius: 16,
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 900, fontSize: '0.96rem', color: textMain }}>{book.title}</div>
                      {book.author && <div style={{ fontSize: '0.74rem', color: textMuted, fontWeight: 700, marginTop: 2 }}>{book.author}</div>}
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 800, color: textMuted, marginBottom: 5 }}>
                        <span>{curr} / {total} Sayfa</span>
                        <span style={{ color: '#ec4899' }}>%{pct}</span>
                      </div>
                      <div style={{ height: 8, borderRadius: 99, background: surface, border: `1px solid ${border}`, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #ec4899, #8b5cf6)', borderRadius: 99 }} />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => handleStepPages(book, 10)}
                        style={{ padding: '0.45rem', borderRadius: 9, border: `1px solid ${border}`, background: surface, color: textMain, fontWeight: 900, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        +10 Sayfa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepPages(book, 20)}
                        style={{ padding: '0.45rem', borderRadius: 9, border: `1px solid ${border}`, background: surface, color: '#8b5cf6', fontWeight: 900, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        +20 Sayfa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepPages(book, total - curr)}
                        style={{ padding: '0.45rem', borderRadius: 9, border: 'none', background: '#10b981', color: 'white', fontWeight: 900, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        Bitirdim 🎉
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* To Read Queue & Completed */}
        {(toReadBooks.length > 0 || completedBooks.length > 0) && (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
            <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: '1rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 900, fontSize: '0.92rem', color: textMain, display: 'flex', alignItems: 'center', gap: 6 }}>
                <BookOpen size={16} color="#0ea5e9" /> Sıradaki Kitaplar ({toReadBooks.length})
              </div>
              {toReadBooks.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: textMuted }}>Sırada bekleyen kitap yok.</div>
              ) : (
                toReadBooks.slice(0, 6).map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.7rem', borderRadius: 11, background: subSurface, border: `1px solid ${border}`, fontSize: '0.8rem', fontWeight: 800, color: textMain }}>
                    <span>{b.title} ({b.totalPages || 100} sf)</span>
                    <button
                      type="button"
                      onClick={() => onStartReading(b.id)}
                      style={{ padding: '0.3rem 0.65rem', borderRadius: 8, border: 'none', background: '#0ea5e9', color: 'white', fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Play size={11} /> Başla
                    </button>
                  </div>
                ))
              )}
            </div>

            <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: '1rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 900, fontSize: '0.92rem', color: textMain, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="#10b981" /> Bitirdiğim Kitaplar ({completedBooks.length})
              </div>
              {completedBooks.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: textMuted }}>Henüz bitirdiğin kitap yok — ilkini bitirdiğinde burada parlayacak!</div>
              ) : (
                completedBooks.slice(0, 6).map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.7rem', borderRadius: 11, background: subSurface, border: `1px solid ${border}`, fontSize: '0.8rem', fontWeight: 800, color: textMain }}>
                    <span>🏆 {b.title}</span>
                    <span style={{ fontSize: '0.72rem', color: '#10b981' }}>{b.totalPages} sf</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

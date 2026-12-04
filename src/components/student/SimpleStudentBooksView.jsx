import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Search, PlayCircle, ArrowRight, LayoutGrid, CheckCircle2 } from 'lucide-react';

export default function SimpleStudentBooksView({
  assignedBooks = [],
  studentId,
  isDark = false,
  isMobile = false,
  onSwitchToDetailed,
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');

  const subjectsList = useMemo(() => {
    const set = new Set();
    assignedBooks.forEach((b) => {
      const subName = b?.subjects?.[0]?.name || b?.subject || '';
      if (subName) set.add(subName);
    });
    return ['all', ...Array.from(set)];
  }, [assignedBooks]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignedBooks.filter((b) => {
      const subName = b?.subjects?.[0]?.name || b?.subject || '';
      if (selectedSubject !== 'all' && subName !== selectedSubject) return false;
      if (q && !(b.title || '').toLowerCase().includes(q) && !(b.publisher || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [assignedBooks, selectedSubject, search]);

  const totals = useMemo(() => {
    let solved = 0;
    let total = 0;
    assignedBooks.forEach((b) => {
      solved += Number(b.totalSolvedTests || 0);
      total += Number(b.totalAssignedTests || 0);
    });
    return { solved, total };
  }, [assignedBooks]);

  const bgPage = isDark ? '#0b0f19' : '#f4f6fb';
  const surface = isDark ? '#141927' : '#ffffff';
  const subSurface = isDark ? '#1c2336' : '#f8fafc';
  const border = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ minHeight: '100vh', background: bgPage, padding: isMobile ? '0.85rem 0.65rem 5rem' : '1.4rem clamp(1rem, 2.5vw, 2.5rem) 4rem', fontFamily: "'Outfit', system-ui, sans-serif", boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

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
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #0ea5e9, #4f46e5)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookOpen size={21} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: isMobile ? '1.15rem' : '1.35rem', fontWeight: 900, color: textMain }}>
                📚 Soru Bankalarım ({assignedBooks.length})
              </h1>
              <div style={{ fontSize: '0.76rem', color: textMuted, fontWeight: 700 }}>
                Toplam {totals.solved}/{totals.total} test çözüldü • Bir kitap seçip hemen teste başla
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToDetailed}
            style={{
              padding: '0.45rem 0.85rem',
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
            <LayoutGrid size={14} /> Detaylı Kütüphane
          </button>
        </div>

        {/* Search & Subject Pills */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
            <Search size={15} color={textMuted} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kitap ara..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.85rem 0.55rem 2.1rem',
                borderRadius: 12,
                border: `1.5px solid ${border}`,
                background: surface,
                color: textMain,
                fontSize: '0.84rem',
                fontWeight: 700,
                outline: 'none',
              }}
            />
          </div>

          {subjectsList.length > 2 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {subjectsList.map((sub) => (
                <button
                  type="button"
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  style={{
                    padding: '0.42rem 0.8rem',
                    borderRadius: 99,
                    border: selectedSubject === sub ? 'none' : `1px solid ${border}`,
                    background: selectedSubject === sub ? '#4f46e5' : surface,
                    color: selectedSubject === sub ? 'white' : textMain,
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                  }}
                >
                  {sub === 'all' ? 'Tüm Dersler' : sub}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Clean Book Cards Grid */}
        {filteredBooks.length === 0 ? (
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: '3rem 1.5rem', textAlign: 'center', color: textMuted, fontWeight: 700 }}>
            Aramana uygun kitap bulunamadı.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.95rem' }}>
            {filteredBooks.map((book) => {
              const pct = Number(book.progressPct || 0);
              const nextTest = book.nextIncompleteTest;
              const subName = book?.subjects?.[0]?.name || '';
              return (
                <div
                  key={book.id}
                  style={{
                    background: surface,
                    border: `1.5px solid ${pct >= 100 ? '#10b981' : border}`,
                    borderRadius: 18,
                    padding: '1.1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.85rem',
                    boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.3)' : '0 4px 16px rgba(15,23,42,0.04)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ fontWeight: 900, fontSize: '0.96rem', color: textMain, lineHeight: 1.35 }}>
                        {book.title}
                      </div>
                      {pct >= 100 && <CheckCircle2 size={18} color="#10b981" style={{ flexShrink: 0 }} />}
                    </div>
                    <div style={{ fontSize: '0.73rem', fontWeight: 700, color: textMuted, marginTop: 4 }}>
                      {[subName, book.publisher].filter(Boolean).join(' • ') || 'Soru Bankası'}
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 800, color: textMuted, marginBottom: 5 }}>
                      <span>{book.totalSolvedTests || 0} / {book.totalAssignedTests || 0} Test</span>
                      <span style={{ color: pct >= 100 ? '#10b981' : '#6366f1' }}>%{pct}</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 99, background: subSurface, overflow: 'hidden', border: `1px solid ${border}` }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: 99,
                          background: pct >= 100 ? '#10b981' : 'linear-gradient(90deg, #0ea5e9, #6366f1)',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: nextTest ? '1.35fr 1fr' : '1fr', gap: 7 }}>
                    {nextTest && (
                      <button
                        type="button"
                        onClick={() => navigate(`/book-quiz/${nextTest.id}?studentId=${studentId}`)}
                        style={{
                          padding: '0.55rem 0.75rem',
                          borderRadius: 11,
                          border: 'none',
                          background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                          color: 'white',
                          fontWeight: 900,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                        }}
                      >
                        <PlayCircle size={15} /> Hemen Çöz
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/student/books/${book.id}`)}
                      style={{
                        padding: '0.55rem 0.75rem',
                        borderRadius: 11,
                        border: `1px solid ${border}`,
                        background: subSurface,
                        color: textMain,
                        fontWeight: 800,
                        fontSize: '0.77rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                      }}
                    >
                      Testler <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

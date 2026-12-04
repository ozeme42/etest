import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, BookOpen, BookMarked, Headphones, ShieldCheck, ClipboardCheck, Layers } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const PAGE_TITLES = [
  { prefix: '/coaching', label: '📋 Öğrenci Koçluk Dosyası' },
  { prefix: '/student-program', label: '📋 Öğrenci Programı' },
  { prefix: '/approvals', label: '🛡️ Onay & Ödül Merkezi' },
  { prefix: '/homeworks', label: '📝 Ödev Yönetimi' },
  { prefix: '/books', label: '📚 Kitap Takip Yönetimi' },
  { prefix: '/questions', label: '🧩 Soru Bankası' },
  { prefix: '/remedials', label: '🔄 Telafi Takip' },
  { prefix: '/evaluations', label: '✍️ Değerlendirmeler' },
  { prefix: '/summaries', label: '📄 Ders Özetleri' },
  { prefix: '/reading', label: '📖 Kitap Okuma' },
  { prefix: '/study-plans', label: '🗺️ Yol Haritası' },
  { prefix: '/scales', label: '📏 Ölçek & Takip' },
  { prefix: '/statistics', label: '📊 İstatistikler' },
  { prefix: '/physical-exam', label: '🏛️ Fiziki Deneme' },
  { prefix: '/student/books/', label: '📖 Kitap İçeriği' },
  { prefix: '/student/books', label: '📚 Kitaplarım' },
  { prefix: '/book-details/', label: '📖 Kitap İçeriği' },
  { prefix: '/student/reading', label: '📖 Kitap Okuma Köşem' },
  { prefix: '/student/homeworks', label: '📝 Ödevlerim' },
  { prefix: '/student-results', label: '📊 Sonuçlarım' },
  { prefix: '/student/results', label: '📊 Sonuçlarım' },
  { prefix: '/my-program', label: '📅 Çalışma Planım' },
  { prefix: '/student/program', label: '📅 Çalışma Planım' },
  { prefix: '/my-coaching', label: '🌟 Koçluk Dosyam' },
  { prefix: '/goals', label: '🎯 Hedeflerim' },
  { prefix: '/wrong-answers', label: '📕 Yanlış Defterim' },
  { prefix: '/student/exams', label: '🏛️ Denemelerim' },
  { prefix: '/student/roadmap', label: '🗺️ Yol Haritam' },
  { prefix: '/student/summaries', label: '📄 Ders Özetlerim' },
];

const HOME_PATHS = ['/teacher', '/student', '/admin', '/'];

export default function GlobalTopNavBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isDark } = useTheme();
  const isMobile = useMediaQuery('(max-width: 768px)');

  if (!currentUser) return null;

  const path = location.pathname;
  if (HOME_PATHS.includes(path)) return null;

  const isTeacherOrAdmin = currentUser.role === 'teacher' || currentUser.role === 'admin';
  const homePath = isTeacherOrAdmin ? '/teacher' : '/student';

  const matchedTitle = PAGE_TITLES.find((item) => path.startsWith(item.prefix))?.label || '';

  const quickLinks = isTeacherOrAdmin
    ? [
        { label: 'Koçluk Alanı', to: '/teacher', icon: Home },
        { label: 'Onaylar', to: '/approvals', icon: ShieldCheck },
        { label: 'Ödevler', to: '/homeworks', icon: ClipboardCheck },
        { label: 'Kitaplar', to: '/books', icon: Layers },
      ]
    : [
        { label: 'Bugünüm', to: '/student', icon: Home },
        { label: 'Kitaplarım', to: '/student/books', icon: BookOpen },
        { label: 'Okuma', to: '/student/reading', icon: BookMarked },
        { label: 'Odak Odası', to: '/study-room', icon: Headphones },
      ];

  const bg = isDark ? 'rgba(20, 25, 39, 0.94)' : 'rgba(255, 255, 255, 0.94)';
  const border = isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: bg,
        backdropFilter: 'blur(10px)',
        borderBottom: `1.5px solid ${border}`,
        padding: isMobile ? '0.55rem 0.75rem' : '0.62rem 1.4rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.65rem',
        flexWrap: 'wrap',
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <button
          type="button"
          onClick={() => navigate(homePath)}
          style={{
            padding: '0.4rem 0.8rem',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
            color: 'white',
            fontWeight: 900,
            fontSize: '0.76rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={14} /> {isTeacherOrAdmin ? 'Koçluk Alanı' : 'Bugünüm'}
        </button>

        {matchedTitle && (
          <span
            style={{
              fontWeight: 900,
              fontSize: isMobile ? '0.84rem' : '0.94rem',
              color: textMain,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {matchedTitle}
          </span>
        )}
      </div>

      {!isMobile && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {quickLinks.map((lnk) => {
            const Icon = lnk.icon;
            const active = path === lnk.to || (lnk.to !== '/teacher' && lnk.to !== '/student' && path.startsWith(lnk.to));
            return (
              <button
                type="button"
                key={lnk.to}
                onClick={() => navigate(lnk.to)}
                style={{
                  padding: '0.38rem 0.72rem',
                  borderRadius: 9,
                  border: active ? '1.5px solid #6366f1' : `1px solid ${border}`,
                  background: active ? (isDark ? 'rgba(99,102,241,0.2)' : '#eef2ff') : 'transparent',
                  color: active ? '#6366f1' : textMuted,
                  fontWeight: 800,
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Icon size={13} />
                <span>{lnk.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

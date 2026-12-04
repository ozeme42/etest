import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, BookOpen, BookMarked, Headphones, ShieldCheck, ClipboardList, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCoaching } from '../context/CoachingContext';
import { triggerHapticFeedback } from '../services/nativeMobileService';

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isDark } = useTheme();
  const { getCoachingProfileForStudent } = useCoaching();

  if (!currentUser) return null;

  const role = currentUser.role || 'student';
  const prof = role === 'student' && getCoachingProfileForStudent ? getCoachingProfileForStudent(currentUser.id) : null;
  const isSimpleKidsMode = prof ? prof.simpleKidsMode !== false : true;

  const studentSimpleTabs = [
    { label: 'Bugünüm', path: '/student', icon: Home },
    { label: 'Kitaplarım', path: '/student/books', icon: BookOpen },
    { label: 'Okuma', path: '/student/reading', icon: BookMarked },
    { label: 'Odak', path: '/study-room', icon: Headphones },
  ];

  const studentFullTabs = [
    { label: 'Ana Sayfa', path: '/student', icon: Home },
    { label: 'Ödevler', path: '/student/homeworks', icon: ClipboardList },
    { label: 'Kitaplarım', path: '/student/books', icon: BookOpen },
    { label: 'Okuma', path: '/student/reading', icon: BookMarked },
    { label: 'Odak', path: '/study-room', icon: Headphones },
  ];

  const teacherTabs = [
    { label: 'Koçluk', path: role === 'admin' ? '/admin' : '/teacher', icon: Home },
    { label: 'Onaylar', path: '/approvals', icon: ShieldCheck },
    { label: 'Ödevler', path: '/homeworks', icon: ClipboardList },
    { label: 'Kitaplar', path: '/books', icon: Layers },
  ];

  const tabs = role === 'student'
    ? (isSimpleKidsMode ? studentSimpleTabs : studentFullTabs)
    : teacherTabs;

  const isTabActive = (tabPath) => {
    const current = location.pathname;
    if (tabPath === '/student') return current === '/student' || current === '/';
    if (tabPath === '/admin') return current === '/admin';
    if (tabPath === '/teacher') return current === '/teacher';
    return current.startsWith(tabPath);
  };

  const handleTabClick = (path) => {
    if (isTabActive(path)) return;
    try { triggerHapticFeedback('light'); } catch {}
    navigate(path);
  };

  return (
    <nav
      className="mobile-bottom-nav sm:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around"
      style={{
        background: isDark ? 'rgb(15, 23, 42)' : 'rgb(255, 255, 255)',
        borderTop: isDark ? '1.5px solid rgba(51, 65, 85, 0.7)' : '1.5px solid rgba(226, 232, 240, 0.9)',
        boxShadow: isDark ? '0 -4px 16px rgba(0,0,0,0.4)' : '0 -2px 12px rgba(0,0,0,0.06)',
        paddingTop: '0.35rem',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.35rem)',
        paddingLeft: '0.5rem',
        paddingRight: '0.5rem',
      }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = isTabActive(tab.path);
        return (
          <button
            key={tab.path}
            onClick={() => handleTabClick(tab.path)}
            type="button"
            style={{
              background: 'transparent',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              padding: '0.1rem 0',
              cursor: 'pointer',
              position: 'relative',
              outline: 'none',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              transform: isActive ? 'translateY(-2px)' : 'none',
            }}
          >
            {isActive && (
              <div style={{ position: 'absolute', top: -6, width: 24, height: 3, borderRadius: 99, background: isDark ? '#818cf8' : '#6366f1' }} />
            )}
            <div style={{
              width: 36, height: 36, borderRadius: 11,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: isActive ? (isDark ? 'linear-gradient(135deg,#818cf8,#6366f1)' : 'linear-gradient(135deg,#6366f1,#4f46e5)') : 'transparent',
              boxShadow: isActive ? (isDark ? '0 4px 14px rgba(99,102,241,0.55)' : '0 3px 10px rgba(99,102,241,0.35)') : 'none',
            }}>
              <Icon size={19} strokeWidth={isActive ? 2.5 : 2} color={isActive ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b')} />
            </div>
            <span style={{
              fontSize: '0.64rem', fontWeight: isActive ? 900 : 700,
              marginTop: '0.15rem', letterSpacing: '0.02em',
              color: isActive ? (isDark ? '#a5b4fc' : '#4f46e5') : (isDark ? '#94a3b8' : '#64748b')
            }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

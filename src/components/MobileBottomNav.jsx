import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  BookOpen,
  BookMarked,
  Calendar,
  Target,
  Award,
  BarChart2,
  ClipboardCheck,
  Database,
  AlertTriangle,
  Headphones,
  Search,
  Sparkles,
  Sun,
  Moon,
  ShieldCheck,
  Scissors,
  Compass,
  LayoutGrid,
  FileText,
  ListTree,
  Settings,
  LogOut,
  X,
  Layers,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavBadges } from '../hooks/useNavBadges';
import { triggerHapticFeedback } from '../services/nativeMobileService';
import { isDeviceOnline } from '../services/offlineSyncService';

// Preload chunk as soon as finger touches the tab for near-instant transitions
const PAGE_PRELOADS = {
  '/student-v2': () => import('../features/student-home/StudentHomePage'),
  '/student': () => import('../pages/StudentDashboard'),
  '/student/homeworks': () => import('../pages/StudentHomeworksPage'),
  '/student/books': () => import('../pages/StudentBooksPage'),
  '/my-program': () => import('../pages/StudentProgramPage'),
  '/student-results': () => import('../pages/StudentResultsPage'),
  '/goals': () => import('../pages/GoalsAndSchedulePage'),
  '/study-room': () => import('../pages/StudyRoomPage'),
  '/student/summaries': () => import('../pages/StudentSummaryPage'),
  '/student/reading': () => import('../pages/ReadingTrackerPage'),
  '/student/exams': () => import('../pages/StudentExamsPage'),
  '/wrong-answers': () => import('../pages/StudentWrongAnswersPage'),
  '/student/roadmap': () => import('../pages/StudentStudyPlanView'),
  '/my-coaching': () => import('../pages/MyCoachingPage'),
  '/pdf-slicer': () => import('../pages/PdfQuestionSlicerPage'),
  '/teacher': () => import('../pages/TeacherDashboard'),
  '/teacher/workspace': () => import('../features/teacher-workspace/TeacherStudentWorkspace'),
  '/operations': () => import('../features/teacher-workspace/TeacherOperationsHub'),
  '/studio': () => import('../features/teacher-workspace/ContentStudioHub'),
  '/analytics-hub': () => import('../features/analytics-hub/AnalyticsHub'),
  '/admin': () => import('../pages/AdminDashboard'),
  '/approvals': () => import('../pages/ApprovalsPage'),
  '/homeworks': () => import('../pages/HomeworkManager'),
  '/remedials': () => import('../pages/RemedialTrackerPage'),
  '/evaluations': () => import('../pages/EvaluationManager'),
  '/questions': () => import('../pages/QuestionBank'),
  '/books': () => import('../pages/BookManager'),
  '/summaries': () => import('../pages/SummaryManagerPage'),
  '/reading': () => import('../pages/ReadingTrackerPage'),
  '/study-plans': () => import('../pages/StudyPlanManager'),
  '/scales': () => import('../pages/ScalePage'),
  '/statistics': () => import('../pages/StatisticsDashboard'),
  '/physical-exam': () => import('../pages/ExamManager'),
};

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent, assignedRoadmapCount, hasLegacyStudyPlan } = useNavBadges();

  const [isHubOpen, setIsHubOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => isDeviceOnline());

  useEffect(() => {
    setIsHubOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onNativeBack = (e) => {
      if (isHubOpen) {
        e.preventDefault();
        setIsHubOpen(false);
      }
    };
    const onOpenHub = () => setIsHubOpen(true);

    window.addEventListener('native_back_press', onNativeBack);
    window.addEventListener('open_mobile_hub', onOpenHub);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('native_back_press', onNativeBack);
      window.removeEventListener('open_mobile_hub', onOpenHub);
    };
  }, [isHubOpen]);

  const role = currentUser?.role || 'student';

  const studentTabs = useMemo(
    () => [
      { label: 'Ana Sayfa', path: '/student-v2', icon: Home },
      { label: 'Ödevler', path: '/student/homeworks', icon: BookMarked, badge: studentOverdueBadgeCount },
      { label: 'Kitaplar', path: '/student/books', icon: BookOpen },
      { label: 'Planım', path: '/my-program', icon: Calendar },
      { label: 'Tümü', path: '__hub__', icon: LayoutGrid },
    ],
    [studentOverdueBadgeCount]
  );

  const teacherTabs = useMemo(
    () => [
      { label: 'Panel', path: role === 'admin' ? '/admin' : '/teacher', icon: Home },
      { label: 'Çalışma', path: '/teacher/workspace', icon: Compass },
      { label: 'Operasyon', path: '/operations', icon: ShieldCheck, badge: pendingApprovalsCount },
      { label: 'Stüdyo', path: '/studio', icon: Database },
      { label: 'Tümü', path: '__hub__', icon: LayoutGrid },
    ],
    [role, pendingApprovalsCount]
  );

  const tabs = role === 'student' ? studentTabs : teacherTabs;

  const featureSections = useMemo(() => {
    if (role === 'student') {
      return [
        {
          title: 'Bugün & Odak',
          items: [
            { label: 'Ana Kokpitim', path: '/student-v2', icon: Sparkles, grad: 'from-violet-500 to-fuchsia-500', pill: 'v2' },
            { label: 'Çalışma Odası', path: '/study-room', icon: Headphones, grad: 'from-fuchsia-500 to-rose-500', pill: 'CANLI' },
            { label: 'PDF Kırpıcı', path: '/pdf-slicer', icon: Scissors, grad: 'from-cyan-500 to-sky-600' },
          ],
        },
        {
          title: 'Dersler & Plan',
          items: [
            { label: 'Çalışma Planım', path: '/my-program', icon: Calendar, grad: 'from-indigo-500 to-violet-600' },
            { label: 'Kitaplarım', path: '/student/books', icon: BookOpen, grad: 'from-sky-400 to-blue-600' },
            { label: 'Ödevlerim', path: '/student/homeworks', icon: BookMarked, grad: 'from-rose-500 to-pink-600', badge: studentOverdueBadgeCount },
            { label: 'Okul Takvimi (MEB)', path: '/student/meb-curriculum', icon: Calendar, grad: 'from-violet-500 to-indigo-600' },
            ...(assignedRoadmapCount > 0
              ? [{ label: 'Konu Yol Haritam', path: '/student/konu-takibi', icon: BookOpen, grad: 'from-emerald-500 to-teal-600', badge: assignedRoadmapCount }]
              : []),
            { label: 'Ders Özetleri', path: '/student/summaries', icon: FileText, grad: 'from-cyan-500 to-teal-600' },
            { label: 'Kitap Okuma', path: '/student/reading', icon: BookMarked, grad: 'from-amber-400 to-orange-500' },
            { label: 'Hedeflerim', path: '/goals', icon: Target, grad: 'from-emerald-400 to-teal-600' },
          ],
        },
        {
          title: 'Gelişim & Analiz',
          items: [
            { label: 'Sonuçlarım', path: '/student-results', icon: BarChart2, grad: 'from-emerald-500 to-green-600' },
            { label: 'Denemelerim', path: '/student/exams', icon: Award, grad: 'from-amber-500 to-orange-600' },
            { label: 'Hatalarım', path: '/wrong-answers', icon: AlertTriangle, grad: 'from-rose-500 to-red-600' },
            ...(hasLegacyStudyPlan
              ? [{ label: 'Adım Planım', path: '/student/roadmap', icon: Compass, grad: 'from-violet-500 to-purple-600' }]
              : []),
            ...(isCoachedStudent
              ? [{ label: 'Koçluk Dosyam', path: '/my-coaching', icon: Target, grad: 'from-teal-500 to-emerald-600' }]
              : []),
          ],
        },
      ];
    }

    return [
      {
        title: 'Birleşik Yönetim Merkezleri',
        items: [
          { label: 'Öğretmen Masası', path: '/teacher', icon: LayoutGrid, grad: 'from-indigo-500 to-blue-600' },
          { label: 'Öğrenci Çalışma Alanı', path: '/teacher/workspace', icon: Compass, grad: 'from-sky-500 to-indigo-600' },
          { label: 'Operasyon & Onay', path: '/operations', icon: ShieldCheck, grad: 'from-rose-500 to-pink-600', badge: pendingApprovalsCount },
          { label: 'İçerik Stüdyosu', path: '/studio', icon: Database, grad: 'from-cyan-500 to-blue-600' },
          { label: 'Analiz & Raporlar', path: '/analytics-hub', icon: BarChart2, grad: 'from-emerald-500 to-teal-600' },
          { label: 'Onay Merkezi', path: '/approvals', icon: ShieldCheck, grad: 'from-rose-500 to-pink-600', badge: pendingApprovalsCount },
          { label: 'Ödev Yönetimi', path: '/homeworks', icon: BookMarked, grad: 'from-sky-400 to-blue-600' },
          { label: 'Telafi & Ustalık', path: '/remedials', icon: Scissors, grad: 'from-amber-400 to-orange-500' },
          { label: 'Değerlendirmeler', path: '/evaluations', icon: ClipboardCheck, grad: 'from-emerald-400 to-teal-600' },
          { label: 'Fiziki Deneme', path: '/physical-exam', icon: Award, grad: 'from-violet-500 to-purple-600' },
        ],
      },
      {
        title: 'İçerik & Havuz',
        items: [
          { label: 'Soru Bankası', path: '/questions', icon: Database, grad: 'from-cyan-500 to-blue-600' },
          { label: 'Kitap Takip', path: '/books', icon: BookOpen, grad: 'from-sky-500 to-indigo-600' },
          { label: 'Okul Takvimi (MEB)', path: '/meb-curriculum', icon: Compass, grad: 'from-indigo-500 to-violet-600' },
          { label: 'Konu Yol Haritaları', path: '/konu-takibi', icon: BookOpen, grad: 'from-emerald-500 to-teal-600' },
          { label: 'Ders Özetleri', path: '/summaries', icon: FileText, grad: 'from-fuchsia-500 to-pink-600' },
          { label: 'Kitap Okuma', path: '/reading', icon: BookMarked, grad: 'from-amber-500 to-orange-600' },
          { label: 'Adım Zinciri Planları', path: '/study-plans', icon: Compass, grad: 'from-violet-500 to-indigo-600' },
          { label: 'Ölçek & Takip', path: '/scales', icon: ListTree, grad: 'from-emerald-500 to-teal-600' },
          { label: 'PDF Kırpıcı', path: '/pdf-slicer', icon: Layers, grad: 'from-teal-500 to-cyan-600' },
        ],
      },
      {
        title: 'Analiz & Sistem',
        items: [
          { label: 'Tüm Sonuçlar', path: '/student-results', icon: Award, grad: 'from-emerald-500 to-green-600' },
          { label: 'İstatistik', path: '/statistics', icon: BarChart2, grad: 'from-indigo-500 to-violet-600' },
          { label: 'Öğrenci Kokpiti', path: '/student-v2', icon: Sparkles, grad: 'from-purple-500 to-fuchsia-600' },
          ...(role === 'admin'
            ? [{ label: 'Admin Kontrolü', path: '/admin', icon: Settings, grad: 'from-rose-500 to-red-600' }]
            : []),
        ],
      },
    ];
  }, [role, studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent, assignedRoadmapCount, hasLegacyStudyPlan]);

  if (!currentUser) return null;

  const isTabActive = (tabPath) => {
    if (tabPath === '__hub__') return isHubOpen;
    const current = location.pathname;
    if (tabPath === '/student-v2') return current === '/student-v2' || current === '/student' || current === '/';
    if (tabPath === '/admin') return current === '/admin';
    if (tabPath === '/teacher') return current === '/teacher';
    if (tabPath === '/my-program') return current === '/my-program' || current === '/student/program';
    if (tabPath === '/student-results') return current === '/student-results' || current === '/results' || current === '/student/results';
    return current === tabPath || current.startsWith(`${tabPath}/`);
  };

  const preloadRoute = (path) => {
    const loader = PAGE_PRELOADS[path];
    if (loader) {
      try {
        loader();
      } catch {
        // Ignore preload error
      }
    }
  };

  const handleTabClick = (path) => {
    triggerHapticFeedback('light');
    if (path === '__hub__') {
      setIsHubOpen((prev) => !prev);
      return;
    }
    setIsHubOpen(false);
    if (!isTabActive(path)) {
      navigate(path);
    }
  };

  const handleHubNavigate = (path) => {
    triggerHapticFeedback('light');
    setIsHubOpen(false);
    navigate(path);
  };

  const handleOpenSearch = () => {
    triggerHapticFeedback('light');
    setIsHubOpen(false);
    setTimeout(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    }, 80);
  };

  const handleLogout = async () => {
    triggerHapticFeedback('medium');
    setIsHubOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <>
      {/* ── ALL-FEATURES MOBILE HUB BOTTOM SHEET ── */}
      {isHubOpen && (
        <div
          className="mobile-hub-backdrop fixed inset-0 z-[9998] flex flex-col justify-end bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setIsHubOpen(false)}
        >
          <div
            className="mobile-hub-sheet relative max-h-[84dvh] w-full overflow-hidden rounded-t-[28px] border-t border-white/20 shadow-2xl"
            style={{
              background: isDark ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.97)',
              backdropFilter: 'blur(28px) saturate(180%)',
              WebkitBackdropFilter: 'blur(28px) saturate(180%)',
              paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 5.25rem)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="h-1.5 w-11 rounded-full bg-slate-400/40" />
            </div>

            {/* Profile + Quick Utilities Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 pb-3 pt-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-sm font-black text-white shadow-md shadow-indigo-500/30">
                  {currentUser.name?.charAt(0).toUpperCase() || 'E'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-black text-[var(--color-text)]">
                      {currentUser.name}
                    </span>
                    {!isOnline && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-500">
                        <WifiOff size={10} /> Çevrimdışı
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {role === 'student' ? 'Öğrenci Hesabı' : role === 'teacher' ? 'Öğretmen Portalı' : 'Yönetici Paneli'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenSearch}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] transition active:scale-95"
                  title="Hızlı Ara"
                >
                  <Search size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback('light');
                    toggleTheme();
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] transition active:scale-95"
                  title={isDark ? 'Açık Tema' : 'Koyu Tema'}
                >
                  {isDark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-indigo-500" />}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-500 transition active:scale-95"
                  title="Oturumu Kapat"
                >
                  <LogOut size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsHubOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] transition active:scale-95"
                  aria-label="Kapat"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Scrollable Feature Grid */}
            <div className="max-h-[60dvh] overflow-y-auto px-4 py-3 space-y-4">
              {featureSections.map((section) => (
                <div key={section.title}>
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[var(--color-text-muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-pink-500" />
                    {section.title}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.path;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onPointerDown={() => preloadRoute(item.path)}
                          onClick={() => handleHubNavigate(item.path)}
                          className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-2.5 text-center transition active:scale-95 ${
                            active
                              ? 'border-indigo-500/60 bg-indigo-500/12 shadow-sm'
                              : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/40'
                          }`}
                        >
                          {item.badge > 0 && (
                            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-1 text-[9px] font-black text-white shadow">
                              {item.badge}
                            </span>
                          )}
                          {item.pill && (
                            <span className="absolute top-1.5 right-1.5 rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[8px] font-black text-indigo-500 dark:text-indigo-300">
                              {item.pill}
                            </span>
                          )}
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${item.grad}`}>
                            <Icon size={18} strokeWidth={2.2} />
                          </div>
                          <span className="line-clamp-1 text-[11px] font-extrabold text-[var(--color-text)]">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── FLOATING GLASSMORPHIC MOBILE DOCK ── */}
      <nav
        className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-[9999] flex items-center justify-around"
        style={{
          background: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.90)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          borderTop: isDark ? '1px solid rgba(148, 163, 184, 0.16)' : '1px solid rgba(226, 232, 240, 0.9)',
          boxShadow: isDark ? '0 -8px 28px rgba(0, 0, 0, 0.48)' : '0 -6px 24px rgba(15, 23, 42, 0.08)',
          paddingTop: '0.4rem',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.4rem)',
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
              type="button"
              onPointerDown={() => tab.path !== '__hub__' && preloadRoute(tab.path)}
              onClick={() => handleTabClick(tab.path)}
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
                transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    top: -6,
                    width: 24,
                    height: 3,
                    borderRadius: 99,
                    background: 'linear-gradient(90deg, #6366f1, #ec4899)',
                  }}
                />
              )}
              <div
                style={{
                  position: 'relative',
                  width: 38,
                  height: 34,
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isActive
                    ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 60%, #ec4899 100%)'
                    : 'transparent',
                  boxShadow: isActive
                    ? isDark
                      ? '0 4px 14px rgba(99, 102, 241, 0.55)'
                      : '0 4px 12px rgba(99, 102, 241, 0.32)'
                    : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.4 : 2}
                  color={isActive ? '#ffffff' : isDark ? '#94a3b8' : '#64748b'}
                />
                {tab.badge > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -4,
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 99,
                      background: 'linear-gradient(135deg, #f43f5e, #f97316)',
                      color: '#fff',
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(244,63,94,0.45)',
                    }}
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: isActive ? 900 : 700,
                  marginTop: '0.18rem',
                  letterSpacing: '0.01em',
                  color: isActive ? (isDark ? '#c4b5fd' : '#4f46e5') : isDark ? '#94a3b8' : '#64748b',
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

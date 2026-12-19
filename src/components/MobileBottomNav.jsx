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
  Wand2,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavBadges } from '../hooks/useNavBadges';
import { triggerHapticFeedback } from '../services/nativeMobileService';
import { isDeviceOnline } from '../services/offlineSyncService';
import './MobileBottomNav.css';

// Preload chunk as soon as finger touches the tab for near-instant transitions
const PAGE_PRELOADS = {
  '/student-v2': () => import('../features/student-home/StudentHomePage'),
  '/student/setup': () => import('../pages/StudentSetupWizardPage'),
  '/student/dersler': () => import('../features/student-hubs/StudentSubjectsHub'),
  '/student/gelisim': () => import('../features/student-hubs/StudentProgressHub'),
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
  const { studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent, assignedRoadmapCount } = useNavBadges();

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
      { label: 'Hedefler', path: '/goals', icon: Target },
      { label: 'Tümü', path: '__hub__', icon: LayoutGrid },
      { label: 'Kitaplar', path: '/student/books', icon: BookOpen },
      { label: 'Planım', path: '/my-program', icon: Calendar },
    ],
    []
  );

  const teacherTabs = useMemo(
    () => [
      { label: 'Panel', path: role === 'admin' ? '/admin' : '/teacher', icon: Home },
      { label: 'Çalışma', path: '/teacher/workspace', icon: Compass },
      { label: 'Tümü', path: '__hub__', icon: LayoutGrid },
      { label: 'Operasyon', path: '/operations', icon: ShieldCheck, badge: pendingApprovalsCount },
      { label: 'Stüdyo', path: '/studio', icon: Database },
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
            { label: 'Ana Sayfa', path: '/student-v2', icon: Sparkles, grad: 'from-violet-500 to-fuchsia-500' },
            { label: 'Çalışma Planım', path: '/my-program', icon: Calendar, grad: 'from-indigo-500 to-violet-600' },
            { label: 'Hedeflerim', path: '/goals', icon: Target, grad: 'from-emerald-400 to-teal-600' },
            { label: 'Çalışma Odası', path: '/study-room', icon: Headphones, grad: 'from-fuchsia-500 to-rose-500' },
          ],
        },
        {
          title: 'Dersler & Kitaplar',
          items: [
            ...(assignedRoadmapCount > 0
              ? [{ label: 'Konu Yol Haritam', path: '/student/konu-takibi', icon: GraduationCap, grad: 'from-emerald-500 to-teal-600', badge: assignedRoadmapCount }]
              : []),
            { label: 'MEB Konu Takibi', path: '/student/meb-curriculum', icon: Calendar, grad: 'from-violet-500 to-indigo-600' },
            { label: 'Dersler & Özetler', path: '/student/dersler', icon: BookOpen, grad: 'from-indigo-500 to-sky-600' },
            { label: 'Kitaplarım', path: '/student/books', icon: BookOpen, grad: 'from-sky-400 to-blue-600' },
            ...(isCoachedStudent
              ? [{ label: 'Ödevlerim', path: '/student/homeworks', icon: BookMarked, grad: 'from-rose-500 to-pink-600', badge: studentOverdueBadgeCount }]
              : []),
            { label: 'PDF Kırpıcı', path: '/pdf-slicer', icon: Scissors, grad: 'from-cyan-500 to-sky-600' },
          ],
        },
        {
          title: 'Gelişim & Ayarlar',
          items: [
            { label: 'Gelişimim', path: '/student/gelisim', icon: BarChart2, grad: 'from-emerald-500 to-green-600' },
            { label: 'Kurulum & Ayarlar', path: '/student/setup', icon: Wand2, grad: 'from-violet-500 to-purple-600' },
            ...(isCoachedStudent
              ? [{ label: 'Koçluk Dosyam', path: '/my-coaching', icon: ShieldCheck, grad: 'from-teal-500 to-emerald-600' }]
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
  }, [role, studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent, assignedRoadmapCount]);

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

      {/* ── FLOATING GLASS MOBILE DOCK ── */}
      <nav
        className="mobile-bottom-nav mbn-dock"
        aria-label="Mobil ana menü"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isHub = tab.path === '__hub__';
          const isActive = isTabActive(tab.path);
          return (
            <button
              key={tab.path}
              type="button"
              onPointerDown={() => !isHub && preloadRoute(tab.path)}
              onClick={() => handleTabClick(tab.path)}
              className={`mbn-item ${isHub ? 'is-hub' : ''} ${isActive ? 'is-active' : ''}`}
              aria-label={tab.label}
              aria-current={isActive && !isHub ? 'page' : undefined}
              aria-expanded={isHub ? isHubOpen : undefined}
            >
              {isActive && !isHub && (
                <span className="mbn-active-halo" aria-hidden="true" />
              )}
              <span className="mbn-icon-shell" aria-hidden="true">
                <Icon
                  size={isHub ? 21 : 19}
                  strokeWidth={isActive ? 2.5 : 2.1}
                />
                {tab.badge > 0 && (
                  <span className="mbn-badge">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </span>
              <span className="mbn-label">{tab.label}</span>
              {isActive && !isHub && (
                <span className="mbn-active-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}

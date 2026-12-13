import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Routes, Route, NavLink, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { initNativeApp } from './services/nativeMobileService';
import MobileBottomNav from './components/MobileBottomNav';
import ErrorBoundary from './components/ErrorBoundary';
import { 
  GraduationCap, Users, Settings, Menu, X, BookOpen, 
  Target, BarChart2, ClipboardCheck, Database, BookMarked, Map, AlertCircle, LogIn, LogOut, ListTree, Award, AlertTriangle, Calendar,
  PanelLeftClose, PanelLeftOpen, Headphones, Search, Sparkles, Sun, Moon, Clock3, ShieldCheck, Scissors,
  Compass, Rocket, Flame, ChevronRight, LayoutGrid, ChevronDown, FileText, WifiOff
} from 'lucide-react';
import ToastContainer from './components/ui/Toast';
import CommandPalette from './components/CommandPalette';
import { useTheme } from './context/ThemeContext';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useNavBadges } from './hooks/useNavBadges';
import { isDeviceOnline } from './services/offlineSyncService';
import { detectStudentGradeLevel } from './utils/dersligPoolHelpers';

import Landing from './pages/Landing';

// Code-split lazy loaded pages
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const StudentHomePage = lazy(() => import('./features/student-home/StudentHomePage'));
const StudentBooksPage = lazy(() => import('./pages/StudentBooksPage'));
const ReadingTrackerPage = lazy(() => import('./pages/ReadingTrackerPage'));
const GoalsAndSchedulePage = lazy(() => import('./pages/GoalsAndSchedulePage'));
const StudentProgramPage = lazy(() => import('./pages/StudentProgramPage'));
const StudentResultsPage = lazy(() => import('./pages/StudentResultsPage'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

// Secondary / Heavy Lazy Loaded Pages
const StudentBookDetailsPage = lazy(() => import('./pages/StudentBookDetailsPage'));
const HomeworkManager = lazy(() => import('./pages/HomeworkManager'));
const RemedialTrackerPage = lazy(() => import('./pages/RemedialTrackerPage'));
const EvaluationManager = lazy(() => import('./pages/EvaluationManager'));
const ApprovalsPage = lazy(() => import('./pages/ApprovalsPage'));
const QuestionBank = lazy(() => import('./pages/QuestionBank'));
const ModularQuizPage = lazy(() => import('./pages/ModularQuizPage'));
const ModularQuizReviewPage = lazy(() => import('./pages/ModularQuizReviewPage'));
const BookManager = lazy(() => import('./pages/BookManager'));
const BookContentManager = lazy(() => import('./pages/BookContentManager'));
const StudyPlanManager = lazy(() => import('./pages/StudyPlanManager'));
const StudyPlanDetail = lazy(() => import('./pages/StudyPlanDetail'));
const StatisticsDashboard = lazy(() => import('./pages/StatisticsDashboard'));
const StudentExamsPage = lazy(() => import('./pages/StudentExamsPage'));
const StudentWrongAnswersPage = lazy(() => import('./pages/StudentWrongAnswersPage'));
const StudentStudyPlanView = lazy(() => import("./pages/StudentStudyPlanView"));
const StudentCoachingPage = lazy(() => import('./pages/StudentCoachingPage'));
const MyCoachingPage = lazy(() => import('./pages/MyCoachingPage'));
const ExamManager = lazy(() => import('./pages/ExamManager'));
const ExamAnalysisPage = lazy(() => import('./pages/ExamAnalysisPage'));
const PhysicalExamRunner = lazy(() => import('./pages/PhysicalExamRunner'));
const TrackedBookQuizRunner = lazy(() => import('./pages/TrackedBookQuizRunner'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ScalePage = lazy(() => import('./pages/ScalePage'));
const SummaryManagerPage = lazy(() => import('./pages/SummaryManagerPage'));
const StudentSummaryPage = lazy(() => import('./pages/StudentSummaryPage'));
const StudentDersligPage = lazy(() => import('./pages/StudentDersligPage'));
const MebWeeklyCurriculumPage = lazy(() => import('./pages/MebWeeklyCurriculumPage'));
const StudentHomeworksPage = lazy(() => import('./pages/StudentHomeworksPage'));
const StudyRoomPage = lazy(() => import('./pages/StudyRoomPage'));
const PdfQuestionSlicerPage = lazy(() => import('./pages/PdfQuestionSlicerPage'));

// One-time automatic cache bust for clean database sync
const APP_CACHE_VERSION = 'v2026_08_30_clean_hw_v3';
try {
  if (localStorage.getItem('eTestAppCacheVersion') !== APP_CACHE_VERSION) {
    localStorage.removeItem('eTestTrackedBooks');
    localStorage.removeItem('eTestTrackedBookTests');
    localStorage.removeItem('eTestHomeworks');
    localStorage.removeItem('eTestDeletedHomeworks');
    localStorage.removeItem('eTestSubmissions');
    localStorage.removeItem('eTestDeletedSubmissions');
    localStorage.setItem('eTestAppCacheVersion', APP_CACHE_VERSION);
  }
} catch {}

function PageLoader() {
  return (
    <div style={{
      minHeight: '65vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1rem',
      color: 'var(--color-primary, #818cf8)',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    }}>
      <div style={{
        width: 42,
        height: 42,
        border: '3.5px solid rgba(129, 140, 248, 0.2)',
        borderTopColor: '#818cf8',
        borderRadius: '50%',
        animation: 'spin 0.75s linear infinite'
      }} />
      <span style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--color-text-muted, rgba(255,255,255,0.75))', letterSpacing: '0.04em' }}>
        Yükleniyor…
      </span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

import { useAuth } from './context/AuthContext';
import './App.css';

const MOBILE_ROUTE_LABELS = [
  ['/student-v2', 'Ana Sayfa'],
  ['/student/homeworks', 'Ödevlerim'],
  ['/student/books/', 'Kitap Detayı'],
  ['/student/books', 'Kitaplarım'],
  ['/student/program', 'Çalışma Planım'],
  ['/my-program', 'Çalışma Planım'],
  ['/student/summaries', 'Ders Özetleri'],
  ['/student/konu-takibi', 'Konu & Soru Takibi'],
  ['/konu-takibi', 'Konu & Soru Takibi'],
  ['/student/meb-curriculum', 'MEB Konu Takip'],
  ['/student/reading', 'Kitap Okuma'],
  ['/student/exams', 'Denemelerim'],
  ['/student-results', 'Sonuçlarım'],
  ['/student/results', 'Sonuçlarım'],
  ['/results', 'Sonuçlarım'],
  ['/wrong-answers', 'Hatalarım & Boşlarım'],
  ['/student/wrong-answers', 'Hatalarım & Boşlarım'],
  ['/student/roadmap', 'Yol Haritası'],
  ['/student/study-plan', 'Yol Haritası'],
  ['/my-coaching', 'Koçluk Dosyam'],
  ['/goals', 'Hedefler & Takvim'],
  ['/student/goals', 'Hedefler & Takvim'],
  ['/study-room', 'Çalışma Odası'],
  ['/student/study-room', 'Çalışma Odası'],
  ['/student', 'Öğrenci Paneli'],
  ['/teacher', 'Öğretmen Paneli'],
  ['/admin', 'Admin Kontrolü'],
  ['/approvals', 'Onay Merkezi'],
  ['/homeworks', 'Ödev Yönetimi'],
  ['/remedials', 'Telafi & Ustalık'],
  ['/evaluations', 'Değerlendirmeler'],
  ['/physical-exam', 'Fiziki Deneme & Optik'],
  ['/questions', 'Soru Bankası'],
  ['/books', 'Kitap Takip'],
  ['/summaries', 'Ders Özetleri'],
  ['/reading', 'Kitap Okuma'],
  ['/study-plans', 'Yol Haritası'],
  ['/meb-curriculum', 'MEB Konu Takip'],
  ['/scales', 'Ölçek & Takip'],
  ['/statistics', 'İstatistik & Analiz'],
  ['/coaching/', 'Öğrenci Koçluğu'],
  ['/exam-analysis', 'Deneme Analizi'],
  ['/pdf-slicer', 'PDF Soru Kırpıcı'],
];

function getMobilePageSubtitle(pathname, role) {
  const found = MOBILE_ROUTE_LABELS.find(([prefix]) => pathname.startsWith(prefix));
  if (found) return found[1];
  if (role === 'teacher') return 'Öğretmen Portalı';
  if (role === 'admin') return 'Yönetim Paneli';
  return '5. Sınıf Maarif Modeli';
}

// Defer role preloading until browser is truly idle so initial render never competes with Recharts/PDF chunks
const preloadRolePages = (role) => {
  const run = () => {
    if (role === 'teacher') {
      try { import('./pages/TeacherDashboard'); } catch {}
    } else if (role === 'admin') {
      try { import('./pages/AdminDashboard'); } catch {}
    } else {
      try { import('./pages/StudentBooksPage'); } catch {}
      try { import('./pages/StudentHomeworksPage'); } catch {}
      try { import('./pages/StudentDersligPage'); } catch {}
      try { import('./pages/MebWeeklyCurriculumPage'); } catch {}
    }
  };
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 3500 });
  } else {
    setTimeout(run, 2500);
  }
};

// Route guards: redirects to '/' if user is not logged in or doesn't have the required role
function RequireAuth({ children }) {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function RequireRole({ roles, children }) {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/" replace />;
  }
  if (!roles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

const Sidebar = React.memo(function Sidebar({ isCollapsed, setIsCollapsed }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => isDeviceOnline());
  const { currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent } = useNavBadges();
  const studentGradeLevel = detectStudentGradeLevel(currentUser);
  const location = useLocation();
  const navigate = useNavigate();

  const toggleSidebar = () => setIsOpen(prev => !prev);
  const closeSidebar = () => setIsOpen(false);

  // Close sidebar on page change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Close drawer on Android hardware back button & track network status
  useEffect(() => {
    const onNativeBack = (e) => {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('native_back_press', onNativeBack);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('native_back_press', onNativeBack);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [isOpen]);

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try { 
        if (currentUser?.role) {
          localStorage.setItem(`sidebar_collapsed_${currentUser.role}`, JSON.stringify(next));
        }
        localStorage.setItem('sidebar_collapsed', JSON.stringify(next)); 
      } catch {}
      return next;
    });
  };

  const isMobile = useMediaQuery('(max-width: 1024px)');

  const openSearch = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  };

  const mobileSubtitle = getMobilePageSubtitle(location.pathname, currentUser?.role);

  return (
    <>
      <div className="mobile-header">
        <Link to="/" className="tready-brand-link" onClick={closeSidebar}>
          <div className="tready-brand-logo" style={{ width: 36, height: 36, borderRadius: 11 }}>
            <Rocket size={18} color="#ffffff" />
          </div>
          <div className="tready-brand-info">
            <span className="tready-brand-title" style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              E-Test
              {!isOnline && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.62rem', fontWeight: 800, padding: '1px 6px', borderRadius: 99, background: 'rgba(245, 158, 11, 0.16)', color: '#f59e0b' }}>
                  <WifiOff size={10} /> Çevrimdışı
                </span>
              )}
            </span>
            <span className="tready-brand-sub" style={{ fontSize: '0.72rem' }}>{mobileSubtitle}</span>
          </div>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={openSearch}
            style={{
              background: 'var(--sidebar-card-bg)',
              border: '1px solid var(--sidebar-card-border)',
              color: 'var(--sidebar-nav-color)',
              borderRadius: '0.65rem',
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            title="Hızlı Ara"
            aria-label="Hızlı Ara"
          >
            <Search size={17} />
          </button>
          <button 
            type="button"
            onClick={toggleTheme}
            style={{
              background: 'var(--sidebar-card-bg)',
              border: '1px solid var(--sidebar-card-border)',
              color: isDark ? '#fbbf24' : '#6366f1',
              borderRadius: '0.65rem',
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
            aria-label={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="mobile-menu-btn" onClick={toggleSidebar} aria-label="Menü">
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={closeSidebar}></div>

      <nav className={`sidebar ${isOpen ? 'open' : ''} ${!isMobile && isCollapsed ? 'collapsed' : ''}`}>
        {/* TOP BRAND & SEARCH */}
        {!isMobile && isCollapsed ? (
          // RAIL HEADER (Left in image)
          <div className="tready-rail-header">
            <button 
              type="button" 
              onClick={toggleCollapse} 
              className="tready-brand-logo" 
              title="Menüyü Genişlet"
            >
              <Rocket size={22} color="#ffffff" />
            </button>
            <button 
              type="button"
              onClick={openSearch}
              className="tready-rail-search-btn"
              data-tooltip="Arama (Ctrl K)"
              title="Arama (Ctrl K)"
            >
              <Search size={18} />
            </button>
            <div className="tready-rail-dot" />
          </div>
        ) : (
          // EXPANDED HEADER (Right in image)
          <>
            <div className="tready-sidebar-header">
              <Link to="/" className="tready-brand-link" onClick={closeSidebar}>
                <div className="tready-brand-logo">
                  <GraduationCap size={22} color="#ffffff" />
                </div>
                <div className="tready-brand-info">
                  <div className="tready-brand-title">E-Test</div>
                  <div className="tready-brand-sub">
                    {currentUser?.role === 'student' ? 'Daha fazlasını öğren!' : currentUser?.role === 'teacher' ? 'Öğretmen Portalı' : 'Yönetim Paneli'}
                  </div>
                </div>
              </Link>
              <button 
                type="button"
                onClick={isMobile ? closeSidebar : toggleCollapse}
                className="tready-header-toggle-btn"
                title={isMobile ? "Menüyü Kapat" : "Menüyü Daralt"}
              >
                {isMobile ? <X size={18} /> : <ChevronDown size={18} />}
              </button>
            </div>

            {/* SEARCH BAR (Matching image: Search input + ⌘ F badge) */}
            <div 
              className="tready-search-bar"
              onClick={openSearch}
              title="Arama (Ctrl K)"
            >
              <div className="tready-search-inner">
                <Search size={15} className="tready-search-icon" />
                <span className="tready-search-placeholder">Ara...</span>
              </div>
              <kbd className="tready-search-kbd">Ctrl K</kbd>
            </div>
          </>
        )}

        {/* NAVIGATION ITEMS */}
        <div className="tready-nav-container custom-scrollbar">
          {currentUser?.role === 'student' && (
            <>
              <div className="tready-section-title">BUGÜN &amp; ODAK</div>
              <NavLink 
                to="/student-v2" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Yeni Ana Sayfa (v2)"
                data-tone="violet"
              >
                <div className="tready-nav-icon"><Sparkles size={17} /></div>
                <span className="tready-nav-label">Yeni Ana Sayfa</span>
                <span className="tready-nav-badge">v2</span>
              </NavLink>

              <NavLink 
                to="/student" 
                end 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Klasik Ana Sayfa"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><LayoutGrid size={17} /></div>
                <span className="tready-nav-label">Klasik Ana Sayfa</span>
              </NavLink>

              <NavLink 
                to="/study-room" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Çalışma Odası"
                data-tone="fuchsia"
              >
                <div className="tready-nav-icon"><Headphones size={17} /></div>
                <span className="tready-nav-label">Çalışma Odası</span>
                <span className="tready-nav-badge">CANLI</span>
              </NavLink>

              <div className="tready-section-title">DERSLER &amp; PLAN</div>

              <NavLink 
                to="/my-program" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Çalışma Planım"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><Calendar size={17} /></div>
                <span className="tready-nav-label">Çalışma Planım</span>
              </NavLink>

              <NavLink 
                to="/student/books" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Kitaplarım"
                data-tone="sky"
              >
                <div className="tready-nav-icon"><BookOpen size={17} /></div>
                <span className="tready-nav-label">Kitaplarım</span>
              </NavLink>

              <NavLink 
                to="/student/homeworks" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ödevlerim"
                data-tone="rose"
              >
                <div className="tready-nav-icon"><BookMarked size={17} /></div>
                <span className="tready-nav-label">Ödevlerim</span>
                {studentOverdueBadgeCount > 0 && (
                  <span className="tready-nav-badge">🔥 {studentOverdueBadgeCount}</span>
                )}
              </NavLink>

              <NavLink 
                to="/student/summaries" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ders Özetleri"
                data-tone="cyan"
              >
                <div className="tready-nav-icon"><FileText size={17} /></div>
                <span className="tready-nav-label">Ders Özetleri</span>
              </NavLink>

              <NavLink 
                to="/student/meb-curriculum" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip={`MEB Konu Takip (${studentGradeLevel}. Sınıf)`}
                data-tone="violet"
              >
                <div className="tready-nav-icon"><Calendar size={17} /></div>
                <span className="tready-nav-label">MEB Konu Takip ({studentGradeLevel}. Sınıf)</span>
              </NavLink>

              <NavLink 
                to="/student/konu-takibi" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip={`Konu & Soru Takibi (${studentGradeLevel}. Sınıf)`}
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><GraduationCap size={17} /></div>
                <span className="tready-nav-label">Konu &amp; Soru Takibi ({studentGradeLevel}. Sınıf)</span>
              </NavLink>

              <NavLink 
                to="/student/reading" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Kitap Okuma"
                data-tone="amber"
              >
                <div className="tready-nav-icon"><BookMarked size={17} /></div>
                <span className="tready-nav-label">Kitap Okuma</span>
              </NavLink>

              <div className="tready-section-title">GELİŞİMİM</div>

              <NavLink 
                to="/student-results" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Sonuçlarım"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><BarChart2 size={17} /></div>
                <span className="tready-nav-label">Sonuçlarım</span>
              </NavLink>

              <NavLink 
                to="/student/exams" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Denemelerim"
                data-tone="amber"
              >
                <div className="tready-nav-icon"><Award size={17} /></div>
                <span className="tready-nav-label">Denemelerim</span>
              </NavLink>

              <NavLink 
                to="/wrong-answers" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Hatalarım &amp; Boşlarım"
                data-tone="rose"
              >
                <div className="tready-nav-icon"><AlertTriangle size={17} /></div>
                <span className="tready-nav-label">Hatalarım &amp; Boşlarım</span>
              </NavLink>

              <NavLink 
                to="/student/roadmap" 
                className={({ isActive }) => `tready-nav-link ${(isActive || location.pathname.startsWith('/student/study-plan')) ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Yol Haritası"
                data-tone="violet"
              >
                <div className="tready-nav-icon"><Compass size={17} /></div>
                <span className="tready-nav-label">Yol Haritası</span>
              </NavLink>

              {isCoachedStudent && (
                <NavLink 
                  to="/my-coaching" 
                  className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeSidebar}
                  data-tooltip="Koçluk Dosyam"
                  data-tone="emerald"
                >
                  <div className="tready-nav-icon"><Target size={17} /></div>
                  <span className="tready-nav-label">Koçluk Dosyam</span>
                </NavLink>
              )}
            </>
          )}

          {/* TEACHER / ADMIN */}
          {(currentUser?.role === 'teacher' || currentUser?.role === 'admin') && (
            <>
              <div className="tready-section-title">MAIN MENU</div>
              <NavLink 
                to="/teacher" 
                end 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ana Sayfa"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><LayoutGrid size={17} /></div>
                <span className="tready-nav-label">Ana Sayfa</span>
              </NavLink>

              <NavLink 
                to="/approvals" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Onay Merkezi"
                data-tone="rose"
              >
                <div className="tready-nav-icon"><ShieldCheck size={17} /></div>
                <span className="tready-nav-label">Onay Merkezi</span>
                {pendingApprovalsCount > 0 && (
                  <span className="tready-nav-badge">
                    {pendingApprovalsCount}
                  </span>
                )}
              </NavLink>

              <NavLink 
                to="/homeworks" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ödev Yönetimi"
                data-tone="sky"
              >
                <div className="tready-nav-icon"><BookMarked size={17} /></div>
                <span className="tready-nav-label">Ödev Yönetimi</span>
              </NavLink>

              <NavLink 
                to="/remedials" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Telafi &amp; Ustalık"
                data-tone="amber"
              >
                <div className="tready-nav-icon"><Scissors size={17} /></div>
                <span className="tready-nav-label">Telafi &amp; Ustalık</span>
              </NavLink>

              <NavLink 
                to="/evaluations" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Değerlendirmeler"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><ClipboardCheck size={17} /></div>
                <span className="tready-nav-label">Değerlendirmeler</span>
              </NavLink>

              <NavLink 
                to="/physical-exam" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Fiziki Deneme &amp; Optik"
                data-tone="violet"
              >
                <div className="tready-nav-icon"><ClipboardCheck size={17} /></div>
                <span className="tready-nav-label">Fiziki Deneme &amp; Optik</span>
              </NavLink>

              <div className="tready-section-title">İÇERİK &amp; HAVUZ</div>

              <NavLink 
                to="/questions" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Soru Bankası"
                data-tone="cyan"
              >
                <div className="tready-nav-icon"><Database size={17} /></div>
                <span className="tready-nav-label">Soru Bankası</span>
              </NavLink>

              <NavLink 
                to="/books" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Kitap Takip"
                data-tone="sky"
              >
                <div className="tready-nav-icon"><BookOpen size={17} /></div>
                <span className="tready-nav-label">Kitap Takip</span>
              </NavLink>

              <NavLink 
                to="/summaries" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ders Özetleri Editörü"
                data-tone="fuchsia"
              >
                <div className="tready-nav-icon"><FileText size={17} /></div>
                <span className="tready-nav-label">Ders Özetleri</span>
              </NavLink>

              <NavLink 
                to="/reading" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Kitap Okuma"
                data-tone="amber"
              >
                <div className="tready-nav-icon"><BookMarked size={17} /></div>
                <span className="tready-nav-label">Kitap Okuma</span>
              </NavLink>

              <NavLink 
                to="/study-plans" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Yol Haritası"
                data-tone="violet"
              >
                <div className="tready-nav-icon"><Map size={17} /></div>
                <span className="tready-nav-label">Yol Haritası</span>
              </NavLink>

              <NavLink 
                to="/meb-curriculum" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="MEB Konu Takip"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><Calendar size={17} /></div>
                <span className="tready-nav-label">MEB Konu Takip</span>
              </NavLink>

              <NavLink 
                to="/konu-takibi" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Konu & Soru Takibi"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><GraduationCap size={17} /></div>
                <span className="tready-nav-label">Konu &amp; Soru Takibi</span>
              </NavLink>

              <NavLink 
                to="/scales" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Ölçek &amp; Takip"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><ListTree size={17} /></div>
                <span className="tready-nav-label">Ölçek &amp; Takip</span>
              </NavLink>

              <div className="tready-section-title">ANALİZ &amp; SİSTEM</div>

              <NavLink 
                to="/student-results" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Tüm Sonuçlar &amp; Karne"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><Award size={17} /></div>
                <span className="tready-nav-label">Tüm Sonuçlar</span>
              </NavLink>

              <NavLink 
                to="/statistics" 
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="İstatistik &amp; Analiz"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><BarChart2 size={17} /></div>
                <span className="tready-nav-label">İstatistik</span>
              </NavLink>

              {currentUser?.role === 'admin' && (
                <NavLink 
                  to="/admin" 
                  className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeSidebar}
                  data-tooltip="Admin Kontrolü"
                  data-tone="rose"
                >
                  <div className="tready-nav-icon"><Settings size={17} /></div>
                  <span className="tready-nav-label">Admin Kontrolü</span>
                </NavLink>
              )}
            </>
          )}
        </div>

        {/* BOTTOM USER / PROFILE & CONTROLS */}
        {!isMobile && isCollapsed ? (
          // RAIL FOOTER
          <div className="tready-sidebar-footer">
            <button 
              type="button"
              onClick={toggleTheme}
              className="tready-rail-btn"
              data-tooltip={isDark ? 'Açık Tema' : 'Koyu Tema'}
              title={isDark ? 'Açık Tema' : 'Koyu Tema'}
            >
              {isDark ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} color="#6366f1" />}
            </button>
            <button 
              type="button"
              onClick={toggleCollapse}
              className="tready-rail-btn"
              data-tooltip="Menüyü Genişlet"
              title="Menüyü Genişlet"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        ) : (
          // EXPANDED FOOTER
          <div className="tready-sidebar-footer">
            {currentUser?.role === 'student' && (
              <div 
                style={{
                  margin: '0 2px 4px',
                  padding: '9px 12px',
                  background: isDark 
                    ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.18), rgba(236, 72, 153, 0.14))' 
                    : 'linear-gradient(135deg, rgba(99, 102, 241, 0.10), rgba(236, 72, 153, 0.08))',
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  border: isDark ? '1px solid rgba(129, 140, 248, 0.28)' : '1px solid rgba(99, 102, 241, 0.18)'
                }}
              >
                <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>🏆</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isDark ? '#e0e7ff' : '#312e81', lineHeight: 1.25 }}>
                  Hedefine odaklan, başaracaksın!
                </span>
              </div>
            )}

            {currentUser ? (
              <div className="tready-user-card">
                <div className="tready-user-avatar">
                  {currentUser.name?.charAt(0).toUpperCase()}
                </div>
                <div className="tready-user-meta">
                  <div className="tready-user-name">{currentUser.name}</div>
                  <div className="tready-user-role">
                    {currentUser.role === 'student' ? 'Öğrenci' : currentUser.role === 'teacher' ? 'Öğretmen' : 'Yönetici'}
                  </div>
                </div>
                <div className="tready-footer-actions">
                  <button 
                    type="button"
                    onClick={toggleTheme}
                    className="tready-footer-btn"
                    title={isDark ? 'Açık Tema' : 'Koyu Tema'}
                  >
                    {isDark ? <Sun size={15} color="#fbbf24" /> : <Moon size={15} color="#6366f1" />}
                  </button>
                  <button 
                    type="button"
                    onClick={async () => {
                      closeSidebar();
                      await logout();
                      navigate('/', { replace: true });
                    }}
                    className="tready-footer-btn logout"
                    title="Oturumu Kapat"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" onClick={closeSidebar} style={{ textDecoration: 'none' }}>
                <button style={{ width: '100%', padding: '0.65rem', borderRadius: '14px', background: 'linear-gradient(135deg, #ff1493, #db0074)', color: 'white', fontWeight: 700, fontSize: '0.84rem', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', boxShadow: '0 4px 16px rgba(240,24,138,0.4)' }}>
                  <LogIn size={15} /> Giriş Yap
                </button>
              </Link>
            )}
          </div>
        )}
      </nav>
    </>
  );
});

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved !== null) return JSON.parse(saved);
      // Öğrenci için masaüstünde de varsayılan olarak gizli (collapsed) gelsin
      return true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!currentUser) return;
    try {
      const roleKey = `sidebar_collapsed_${currentUser.role}`;
      const savedRolePref = localStorage.getItem(roleKey);
      if (savedRolePref !== null) {
        setIsSidebarCollapsed(JSON.parse(savedRolePref));
      } else {
        // Öğrenci için varsayılan gizli (collapsed), öğretmen/yönetici için varsayılan açık
        if (currentUser.role === 'student') {
          setIsSidebarCollapsed(true);
        } else {
          setIsSidebarCollapsed(false);
        }
      }
    } catch {}
  }, [currentUser?.role, currentUser?.id]);

  const hideSidebarRoutes = ['/quiz/', '/book-quiz/', '/review/', '/quiz-review/', '/login', '/physical-exam/', '/study-room', '/pdf-slicer', '/slicer', '/student/pdf-slicer'];
  const isLandingPage = location.pathname === '/' && !currentUser;
  const isLoginPage = location.pathname === '/login' || location.pathname === '/landing';
  const isQuizRoute = hideSidebarRoutes.some(route => location.pathname.startsWith(route));
  const shouldHideSidebar = !currentUser || isLandingPage || isLoginPage || isQuizRoute;
  const shouldShowBottomNav = Boolean(currentUser && !isLoginPage && !isLandingPage && !isQuizRoute);

  useEffect(() => {
    initNativeApp(navigate);
    // Kullanıcı giriş yaptıysa rolüne özel sayfaları arka planda yükle
    if (currentUser?.role) preloadRolePages(currentUser.role);

    const handleWidgetNavigate = (e) => {
      const targetUrl = e?.detail?.url;
      if (targetUrl) {
        navigate(targetUrl);
      }
    };
    window.addEventListener('widget_navigate', handleWidgetNavigate);

    // Auto-scroll inputs/textareas into view above mobile virtual keyboard
    const handleFocusIn = (e) => {
      const target = e.target;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
        setTimeout(() => {
          try {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch (ignored) {}
        }, 320);
      }
    };
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      window.removeEventListener('widget_navigate', handleWidgetNavigate);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [navigate]);

  return (
    <div className={`app-container ${shouldHideSidebar ? 'no-sidebar' : ''} ${shouldShowBottomNav ? 'has-bottom-nav' : 'no-bottom-nav'} ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {!shouldHideSidebar && (
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          setIsCollapsed={setIsSidebarCollapsed} 
        />
      )}

      <main className="main-content">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={
                currentUser ? (
                  currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
                  currentUser.role === 'teacher' ? <Navigate to="/teacher" replace /> :
                  <Navigate to="/student-v2" replace />
                ) : <Landing />
              } />
              <Route path="/landing" element={<Landing />} />
              <Route path="/admin" element={<RequireRole roles={['admin']}><AdminDashboard /></RequireRole>} />
              <Route path="/teacher" element={<RequireRole roles={['teacher', 'admin']}><TeacherDashboard /></RequireRole>} />
              <Route path="/student" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentDashboard /></RequireRole>} />
              <Route path="/student-v2" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentHomePage /></RequireRole>} />
              <Route path="/student/homeworks" element={<RequireAuth><StudentHomeworksPage /></RequireAuth>} />
              <Route path="/study-room" element={<RequireAuth><StudyRoomPage /></RequireAuth>} />
              <Route path="/student/study-room" element={<RequireAuth><StudyRoomPage /></RequireAuth>} />
              <Route path="/student/summaries" element={<RequireAuth><StudentSummaryPage /></RequireAuth>} />
              <Route path="/student/konu-takibi" element={<RequireAuth><StudentDersligPage /></RequireAuth>} />
              <Route path="/konu-takibi" element={<RequireAuth><StudentDersligPage /></RequireAuth>} />
              <Route path="/student/derslig" element={<Navigate to="/student/konu-takibi" replace />} />
              <Route path="/student/meb-curriculum" element={<RequireAuth><MebWeeklyCurriculumPage /></RequireAuth>} />
              <Route path="/summaries" element={<RequireRole roles={['teacher', 'admin']}><SummaryManagerPage /></RequireRole>} />
              <Route path="/student/reading" element={<RequireAuth><ReadingTrackerPage /></RequireAuth>} />
              <Route path="/reading" element={<RequireAuth><ReadingTrackerPage /></RequireAuth>} />
              <Route path="/student/books" element={<RequireAuth><StudentBooksPage /></RequireAuth>} />
              <Route path="/student/books/:bookId" element={<RequireAuth><StudentBookDetailsPage /></RequireAuth>} />
              <Route path="/student-book-details/:bookId" element={<RequireAuth><StudentBookDetailsPage /></RequireAuth>} />
              <Route path="/book-details/:bookId" element={<RequireAuth><StudentBookDetailsPage /></RequireAuth>} />
              <Route path="/student/exams" element={<RequireAuth><StudentExamsPage /></RequireAuth>} />
              <Route path="/student/exams/:bookId" element={<RequireAuth><StudentBookDetailsPage /></RequireAuth>} />
              <Route path="/homeworks" element={<RequireRole roles={['teacher', 'admin']}><HomeworkManager /></RequireRole>} />
              <Route path="/remedials" element={<RequireRole roles={['teacher', 'admin']}><RemedialTrackerPage /></RequireRole>} />
              <Route path="/telafi-takip" element={<Navigate to="/remedials" replace />} />
              <Route path="/approvals" element={<RequireRole roles={['teacher', 'admin']}><ApprovalsPage /></RequireRole>} />
              <Route path="/onaylar" element={<Navigate to="/approvals" replace />} />
              <Route path="/evaluations" element={<RequireRole roles={['teacher', 'admin']}><EvaluationManager /></RequireRole>} />
              <Route path="/evaluation" element={<Navigate to="/evaluations" replace />} />
              <Route path="/questions" element={<RequireRole roles={['teacher', 'admin']}><QuestionBank /></RequireRole>} />
              <Route path="/quiz/:testId" element={<RequireAuth><ModularQuizPage /></RequireAuth>} />
              <Route path="/book-quiz/:testId" element={<RequireAuth><TrackedBookQuizRunner /></RequireAuth>} />
              <Route path="/quiz-tracked/:testId" element={<RequireAuth><TrackedBookQuizRunner /></RequireAuth>} />
              <Route path="/quiz-review/:testId" element={<RequireAuth><ModularQuizReviewPage /></RequireAuth>} />
              <Route path="/review/:submissionId" element={<RequireAuth><ModularQuizReviewPage /></RequireAuth>} />
              <Route path="/books" element={<RequireRole roles={['teacher', 'admin']}><BookManager /></RequireRole>} />
              <Route path="/books/:id" element={<RequireRole roles={['teacher', 'admin']}><BookContentManager /></RequireRole>} />
              <Route path="/study-plans" element={<RequireRole roles={['teacher', 'admin']}><StudyPlanManager /></RequireRole>} />
              <Route path="/study-plans/:id" element={<RequireRole roles={['teacher', 'admin']}><StudyPlanDetail /></RequireRole>} />
              <Route path="/meb-curriculum" element={<RequireAuth><MebWeeklyCurriculumPage /></RequireAuth>} />
              <Route path="/student/roadmap" element={<RequireAuth><StudentStudyPlanView /></RequireAuth>} />
              <Route path="/student/study-plan/:assignmentId" element={<RequireAuth><StudentStudyPlanView /></RequireAuth>} />
              <Route path="/student/study-plans" element={<Navigate to="/student/roadmap" replace />} />
              <Route path="/roadmap" element={<Navigate to="/student/roadmap" replace />} />
              <Route path="/statistics" element={<RequireRole roles={['teacher', 'admin']}><StatisticsDashboard /></RequireRole>} />
              <Route path="/goals" element={<RequireAuth><GoalsAndSchedulePage /></RequireAuth>} />
              <Route path="/student/goals" element={<RequireAuth><GoalsAndSchedulePage /></RequireAuth>} />
              <Route path="/student/results" element={<RequireAuth><StudentResultsPage /></RequireAuth>} />
              <Route path="/student-results" element={<RequireAuth><StudentResultsPage /></RequireAuth>} />
              <Route path="/results" element={<RequireAuth><StudentResultsPage /></RequireAuth>} />
              <Route path="/wrong-answers" element={<RequireAuth><StudentWrongAnswersPage /></RequireAuth>} />
              <Route path="/student/wrong-answers" element={<RequireAuth><StudentWrongAnswersPage /></RequireAuth>} />
              <Route path="/my-program" element={<RequireAuth><StudentProgramPage /></RequireAuth>} />
              <Route path="/student/program" element={<RequireAuth><StudentProgramPage /></RequireAuth>} />
              <Route path="/coaching/:studentId" element={<RequireRole roles={['teacher', 'admin']}><StudentCoachingPage /></RequireRole>} />
              <Route path="/student-program/:studentId" element={<RequireRole roles={['teacher', 'admin']}><StudentCoachingPage /></RequireRole>} />
              <Route path="/my-coaching" element={<RequireAuth><MyCoachingPage /></RequireAuth>} />
              <Route path="/physical-exam" element={<RequireRole roles={['teacher', 'admin']}><ExamManager /></RequireRole>} />
              <Route path="/scales" element={<RequireRole roles={['teacher', 'admin']}><ScalePage /></RequireRole>} />
              <Route path="/exam-analysis" element={<RequireRole roles={['teacher', 'admin']}><ExamAnalysisPage /></RequireRole>} />
              <Route path="/exam-analysis/:examId" element={<RequireRole roles={['teacher', 'admin']}><ExamAnalysisPage /></RequireRole>} />
              <Route path="/physical-exam/:hwId" element={<RequireAuth><PhysicalExamRunner /></RequireAuth>} />
              <Route path="/pdf-slicer" element={<RequireAuth><PdfQuestionSlicerPage /></RequireAuth>} />
              <Route path="/slicer" element={<RequireAuth><PdfQuestionSlicerPage /></RequireAuth>} />
              <Route path="/student/pdf-slicer" element={<RequireAuth><PdfQuestionSlicerPage /></RequireAuth>} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      
      {shouldShowBottomNav && <MobileBottomNav />}
      <ToastContainer />
      <CommandPalette />
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
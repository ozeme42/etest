import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Routes, Route, NavLink, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { initNativeApp } from './services/nativeMobileService';
import MobileBottomNav from './components/MobileBottomNav';
import ErrorBoundary from './components/ErrorBoundary';
import {
  GraduationCap, Settings, Menu, X,
  BarChart2, Database, LogIn, LogOut, Award,
  PanelLeftClose, PanelLeftOpen, Search, Sparkles, Sun, Moon, ShieldCheck, Scissors,
  Compass, Rocket, ChevronRight, LayoutGrid, ChevronDown, WifiOff
} from 'lucide-react';
import ToastContainer from './components/ui/Toast';
import StudyReminderWatcher from './components/StudyReminderWatcher';
import CommandPalette from './components/CommandPalette';
import { useTheme } from './context/ThemeContext';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useNavBadges } from './hooks/useNavBadges';
import { useRoadmaps } from './context/RoadmapContext';
import { isDeviceOnline } from './services/offlineSyncService';
import { detectStudentGradeLevel } from './utils/dersligPoolHelpers';
import { STUDENT_MAIN_NAV, STUDENT_MAIN_NAV_EXTRAS, getStudentSecondaryNav, getStudentSettingsNav } from './config/studentNav';

import Landing from './pages/Landing';

// Code-split lazy loaded pages
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const StudentHomePage = lazy(() => import('./features/student-home/StudentHomePage'));
const StudentSetupWizardPage = lazy(() => import('./pages/StudentSetupWizardPage'));
const StudentSubjectsHub = lazy(() => import('./features/student-hubs/StudentSubjectsHub'));
const StudentProgressHub = lazy(() => import('./features/student-hubs/StudentProgressHub'));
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
const TopicMatrixPage = lazy(() => import('./pages/TopicMatrixPage'));
const StudentAdventurePage = lazy(() => import('./pages/StudentAdventurePage'));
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
const CoachManagementPage = lazy(() => import('./pages/CoachManagementPage'));
const PdfQuestionSlicerPage = lazy(() => import('./pages/PdfQuestionSlicerPage'));
const TeacherStudentWorkspace = lazy(() => import('./features/teacher-workspace/TeacherStudentWorkspace'));
const TeacherOperationsHub = lazy(() => import('./features/teacher-workspace/TeacherOperationsHub'));
const ContentStudioHub = lazy(() => import('./features/teacher-workspace/ContentStudioHub'));
const AnalyticsHub = lazy(() => import('./features/analytics-hub/AnalyticsHub'));

// Sürüm değişiminde öğrenci verisi silinmeden güvenli geçiş ve yedekleme
import { runSafeAppCacheMigration } from './utils/appCacheMigration';
runSafeAppCacheMigration();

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
  ['/student/setup', 'Ayarlar'],
  ['/student/dersler', 'Derslerim'],
  ['/student/gelisim', 'Gelişimim'],
  ['/student/homeworks', 'Ödevlerim'],
  ['/student/books/', 'Kitap Detayı'],
  ['/student/books', 'Kitaplarım'],
  ['/student/program', 'Planım'],
  ['/my-program', 'Planım'],
  ['/student/summaries', 'Ders Özetleri'],
  ['/student/macera', 'Macera Haritası'],
  ['/student/koc', 'Koç Yönetimi'],
  ['/student/konu-takibi', 'Konu Takibim'],
  ['/konu-takibi', 'Konu Takibi'],
  ['/student/meb-curriculum', 'Okul Konularım'],
  ['/student/reading', 'Kitap Okuma'],
  ['/student/exams', 'Denemelerim'],
  ['/student-results', 'Sonuçlarım'],
  ['/student/results', 'Sonuçlarım'],
  ['/results', 'Sonuçlarım'],
  ['/wrong-answers', 'Yanlışlarım'],
  ['/student/wrong-answers', 'Yanlışlarım'],
  ['/student/roadmap', 'Konu Planım'],
  ['/student/study-plan', 'Konu Planım'],
  ['/my-coaching', 'Koçluk Dosyam'],
  ['/goals', 'Hedeflerim'],
  ['/student/goals', 'Hedeflerim'],
  ['/study-room', 'Çalışma Odası'],
  ['/student/study-room', 'Çalışma Odası'],
  ['/student', 'Öğrenci Paneli'],
  ['/teacher/workspace', 'Öğrenci Çalışma Alanı'],
  ['/operations', 'Operasyon & Onay'],
  ['/studio', 'İçerik Stüdyosu'],
  ['/analytics-hub', 'Analiz & Raporlar'],
  ['/teacher', 'Öğretmen Paneli'],
  ['/admin', 'Admin Kontrolü'],
  ['/approvals', 'Onay Merkezi'],
  ['/homeworks', 'Ödev Yönetimi'],
  ['/remedials', 'Telafi & Ustalık'],
  ['/topic-matrix', 'Tema Takip Matrisi'],
  ['/evaluations', 'Değerlendirmeler'],
  ['/physical-exam', 'Fiziki Deneme & Optik'],
  ['/questions', 'Soru Bankası'],
  ['/books', 'Kitap Takip'],
  ['/summaries', 'Ders Özetleri'],
  ['/reading', 'Kitap Okuma'],
  ['/study-plans', 'Adım Zinciri Planları'],
  ['/meb-curriculum', 'Okul Konularım'],
  ['/scales', 'Ölçek & Takip'],
  ['/statistics', 'İstatistik & Analiz'],
  ['/coaching/', 'Öğrenci Koçluğu'],
  ['/exam-analysis', 'Deneme Analizi'],
  ['/pdf-slicer', 'PDF Soru Kırpıcı'],
];

function getMobilePageSubtitle(pathname, role, gradeLevel = 5) {
  const found = MOBILE_ROUTE_LABELS.find(([prefix]) => pathname.startsWith(prefix));
  if (found) return found[1];
  if (role === 'teacher') return 'Öğretmen Portalı';
  if (role === 'admin') return 'Yönetim Paneli';
  return `${gradeLevel || 5}. Sınıf Maarif Modeli`;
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
  const { isDark, toggleTheme, cycleFontScale, isLargeText } = useTheme();
  const { studentOverdueBadgeCount, pendingApprovalsCount, isCoachedStudent } = useNavBadges();
  const studentGradeLevel = detectStudentGradeLevel(currentUser);
  const { getRoadmapsForStudent } = useRoadmaps();
  const studentRoadmapCount = currentUser?.role === 'student' ? getRoadmapsForStudent(currentUser).length : 0;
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

  const mobileSubtitle = getMobilePageSubtitle(location.pathname, currentUser?.role, studentGradeLevel);

  return (
    <>
      <div className="mobile-header">
        <Link to="/" className="tready-brand-link" onClick={closeSidebar}>
          <div className="tready-brand-logo" style={{ width: 38, height: 38, borderRadius: 11 }}>
            <Rocket size={18} color="#ffffff" aria-hidden="true" />
          </div>
          <div className="tready-brand-info">
            <span className="tready-brand-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              E-Test
              {!isOnline && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.68rem', fontWeight: 600, padding: '1px 6px', borderRadius: 99, background: 'rgba(245, 158, 11, 0.16)', color: '#d97706' }}>
                  <WifiOff size={10} aria-hidden="true" /> Çevrimdışı
                </span>
              )}
            </span>
            <span className="tready-brand-sub">{mobileSubtitle}</span>
          </div>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={openSearch}
            className="tready-header-toggle-btn"
            style={{ width: 44, height: 44 }}
            title="Hızlı arama"
            aria-label="Hızlı arama"
          >
            <Search size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={cycleFontScale}
            className="tready-header-toggle-btn"
            style={{
              width: 44,
              height: 44,
              color: isLargeText ? '#10b981' : undefined,
              fontWeight: 800,
              fontSize: isLargeText ? '0.9rem' : '0.78rem'
            }}
            title={isLargeText ? 'Yazı boyutunu normale çevir' : 'Yazıyı büyüt'}
            aria-label={isLargeText ? 'Yazı boyutunu normale çevir' : 'Yazıyı büyüt'}
            aria-pressed={isLargeText}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="tready-header-toggle-btn"
            style={{ width: 44, height: 44, color: isDark ? '#fbbf24' : '#4f46e5' }}
            title={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ minWidth: 44, minHeight: 44 }}
            onClick={toggleSidebar}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          >
            {isOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={closeSidebar}></div>

      <nav
        aria-label="Ana menü"
        className={`sidebar ${isOpen ? 'open' : ''} ${!isMobile && isCollapsed ? 'collapsed' : ''}`}
      >
        {!isMobile && isCollapsed ? (
          <div className="tready-rail-header">
            <button
              type="button"
              onClick={toggleCollapse}
              className="tready-brand-logo"
              title="Menüyü genişlet"
              aria-label="Menüyü genişlet"
              aria-expanded={false}
            >
              <PanelLeftOpen size={20} color="#ffffff" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openSearch}
              className="tready-rail-search-btn"
              data-tooltip="Arama (Ctrl K)"
              title="Arama (Ctrl K)"
              aria-label="Hızlı arama (Ctrl K)"
            >
              <Search size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="tready-sidebar-header">
              <Link to="/" className="tready-brand-link" onClick={closeSidebar}>
                <div className="tready-brand-logo">
                  <GraduationCap size={20} color="#ffffff" aria-hidden="true" />
                </div>
                <div className="tready-brand-info">
                  <div className="tready-brand-title">E-Test</div>
                  <div className="tready-brand-sub">
                    {currentUser?.role === 'student'
                      ? 'Öğrenci çalışma alanı'
                      : currentUser?.role === 'teacher'
                      ? 'Öğretmen portalı'
                      : 'Yönetim paneli'}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={isMobile ? closeSidebar : toggleCollapse}
                className="tready-header-toggle-btn"
                title={isMobile ? 'Menüyü kapat' : 'Menüyü daralt'}
                aria-label={isMobile ? 'Menüyü kapat' : 'Menüyü daralt'}
                aria-expanded={isMobile ? isOpen : !isCollapsed}
              >
                {isMobile ? <X size={18} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
              </button>
            </div>

            <div className="tready-search-wrap">
              <button
                type="button"
                className="tready-search-bar"
                onClick={openSearch}
                title="Arama (Ctrl K)"
                aria-label="Hızlı arama aç (Ctrl K)"
              >
                <div className="tready-search-inner">
                  <Search size={15} className="tready-search-icon" aria-hidden="true" />
                  <span className="tready-search-placeholder">Ara...</span>
                </div>
                <kbd className="tready-search-kbd">Ctrl K</kbd>
              </button>
            </div>
          </>
        )}

        <div className="tready-nav-container custom-scrollbar">
          {currentUser?.role === 'student' && (() => {
            const secondaryNav = getStudentSecondaryNav({
              assignedRoadmapCount: studentRoadmapCount,
              isCoachedStudent
            });
            const settingsNav = getStudentSettingsNav();
            const renderStudentLink = (item, badgeOverride = null) => {
              const Icon = item.icon;
              const badge =
                badgeOverride != null
                  ? badgeOverride
                  : item.badgeKey === 'overdue'
                    ? studentOverdueBadgeCount
                    : item.badge || 0;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeSidebar}
                  data-tooltip={item.label}
                  data-tone={item.tone}
                >
                  <div className="tready-nav-icon"><Icon size={16} aria-hidden="true" /></div>
                  <span className="tready-nav-label">{item.label}</span>
                  {badge > 0 && (
                    <span
                      className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        item.badgeKey === 'overdue'
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </NavLink>
              );
            };
            return (
              <>
                <div className="tready-section-title">Ana alanlar</div>
                {STUDENT_MAIN_NAV.map((item) => renderStudentLink(item))}
                {STUDENT_MAIN_NAV_EXTRAS.map((item) => renderStudentLink(item))}

                {isMobile || !isCollapsed ? (
                  <>
                    <details className="tready-more">
                      <summary className="tready-section-title tready-more-summary">
                        <span>Diğer araçlar</span>
                        <ChevronDown size={14} aria-hidden="true" />
                      </summary>
                      <div className="tready-more-list">
                        {secondaryNav.map((item) => renderStudentLink(item))}
                      </div>
                    </details>
                    <div className="tready-section-title" style={{ marginTop: '0.75rem' }}>Ayarlar</div>
                    {settingsNav.map((item) => renderStudentLink(item))}
                  </>
                ) : (
                  <>
                    {secondaryNav.map((item) => renderStudentLink(item))}
                    <div className="tready-section-title">Ayarlar</div>
                    {settingsNav.map((item) => renderStudentLink(item))}
                  </>
                )}
              </>
            );
          })()}

          {(currentUser?.role === 'teacher' || currentUser?.role === 'admin') && (
            <>
              <div className="tready-section-title">Yönetim merkezleri</div>
              <NavLink
                to="/teacher"
                end
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Öğretmen masası"
                data-tone="indigo"
              >
                <div className="tready-nav-icon"><LayoutGrid size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">Öğretmen masası</span>
              </NavLink>

              <NavLink
                to="/teacher/workspace"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Öğrenci çalışma alanı"
                data-tone="sky"
              >
                <div className="tready-nav-icon"><Compass size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">Çalışma alanı</span>
              </NavLink>

              <NavLink
                to="/operations"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Operasyon ve onay"
                data-tone="rose"
              >
                <div className="tready-nav-icon"><ShieldCheck size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">Operasyon ve onay</span>
                {pendingApprovalsCount > 0 && (
                  <span className="tready-nav-badge">{pendingApprovalsCount}</span>
                )}
              </NavLink>

              {currentUser?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeSidebar}
                  data-tooltip="Admin konsolu"
                  data-tone="rose"
                >
                  <div className="tready-nav-icon"><Settings size={16} aria-hidden="true" /></div>
                  <span className="tready-nav-label">Admin konsolu</span>
                </NavLink>
              )}

              <div className="tready-section-title">Stüdyo ve analiz</div>

              <NavLink
                to="/studio"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="İçerik stüdyosu"
                data-tone="cyan"
              >
                <div className="tready-nav-icon"><Database size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">İçerik stüdyosu</span>
              </NavLink>

              <NavLink
                to="/analytics-hub"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Analiz ve raporlar"
                data-tone="emerald"
              >
                <div className="tready-nav-icon"><BarChart2 size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">Analiz ve raporlar</span>
              </NavLink>

              <div className="tready-section-title">Önizleme ve araçlar</div>

              <NavLink
                to="/pdf-slicer"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="PDF soru kırpıcı"
                data-tone="amber"
              >
                <div className="tready-nav-icon"><Scissors size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">PDF soru kırpıcı</span>
              </NavLink>

              <NavLink
                to="/student-v2"
                className={({ isActive }) => `tready-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
                data-tooltip="Öğrenci ekranını önizle"
                data-tone="fuchsia"
              >
                <div className="tready-nav-icon"><Sparkles size={16} aria-hidden="true" /></div>
                <span className="tready-nav-label">Öğrenci ekranı</span>
              </NavLink>
            </>
          )}
        </div>

        {!isMobile && isCollapsed ? (
          <div className="tready-sidebar-footer">
            <button
              type="button"
              onClick={cycleFontScale}
              className="tready-rail-btn"
              data-tooltip={isLargeText ? 'Normal yazı boyutu' : 'Büyük yazı boyutu'}
              title={isLargeText ? 'Normal yazı boyutu' : 'Büyük yazı boyutu'}
              aria-label={isLargeText ? 'Yazı boyutunu normale çevir' : 'Yazıyı büyüt'}
              aria-pressed={isLargeText}
              style={{ fontWeight: 800, fontSize: isLargeText ? '0.95rem' : '0.8rem', color: isLargeText ? '#34d399' : undefined }}
            >
              Aa
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="tready-rail-btn"
              data-tooltip={isDark ? 'Açık tema' : 'Koyu tema'}
              title={isDark ? 'Açık tema' : 'Koyu tema'}
              aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            >
              {isDark ? <Sun size={17} color="#fbbf24" aria-hidden="true" /> : <Moon size={17} color="#4f46e5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={toggleCollapse}
              className="tready-rail-btn"
              data-tooltip="Menüyü genişlet"
              title="Menüyü genişlet"
              aria-label="Menüyü genişlet"
              aria-expanded={false}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="tready-sidebar-footer">
            {currentUser?.role === 'student' && (
              <div className="tready-focus-banner">
                <Award size={16} color="#6366f1" style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>Hedefine odaklan, başaracaksın!</span>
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
                    onClick={cycleFontScale}
                    className="tready-footer-btn"
                    title={isLargeText ? 'Yazı boyutunu normale çevir' : 'Yazıyı büyüt'}
                    aria-label={isLargeText ? 'Yazı boyutunu normale çevir' : 'Yazıyı büyüt'}
                    aria-pressed={isLargeText}
                    style={{ fontWeight: 800, fontSize: isLargeText ? '0.85rem' : '0.72rem', color: isLargeText ? '#10b981' : undefined }}
                  >
                    Aa
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="tready-footer-btn"
                    title={isDark ? 'Açık tema' : 'Koyu tema'}
                    aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
                  >
                    {isDark ? <Sun size={15} color="#fbbf24" aria-hidden="true" /> : <Moon size={15} color="#4f46e5" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      closeSidebar();
                      await logout();
                      navigate('/', { replace: true });
                    }}
                    className="tready-footer-btn logout"
                    title="Oturumu kapat"
                    aria-label="Oturumu kapat"
                  >
                    <LogOut size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" onClick={closeSidebar} style={{ textDecoration: 'none' }}>
                <button
                  type="button"
                  style={{
                    width: '100%',
                    minHeight: 44,
                    padding: '0.65rem',
                    borderRadius: 12,
                    background: '#4f46e5',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <LogIn size={16} aria-hidden="true" /> Giriş yap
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
      // İlk açılışta menü isimleri net görünsün (kullanıcı dilerse daraltabilir)
      return false;
    } catch {
      return false;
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
        setIsSidebarCollapsed(false);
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
              <Route path="/teacher/workspace" element={<RequireRole roles={['teacher', 'admin']}><TeacherStudentWorkspace /></RequireRole>} />
              <Route path="/teacher/workspace/:studentId" element={<RequireRole roles={['teacher', 'admin']}><TeacherStudentWorkspace /></RequireRole>} />
              <Route path="/operations" element={<RequireRole roles={['teacher', 'admin']}><TeacherOperationsHub /></RequireRole>} />
              <Route path="/studio" element={<RequireRole roles={['teacher', 'admin']}><ContentStudioHub /></RequireRole>} />
              <Route path="/analytics-hub" element={<RequireRole roles={['teacher', 'admin']}><AnalyticsHub /></RequireRole>} />
              <Route path="/student" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentDashboard /></RequireRole>} />
              <Route path="/student-v2" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentHomePage /></RequireRole>} />
              <Route path="/student/setup" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentSetupWizardPage /></RequireRole>} />
              <Route path="/student/dersler" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentSubjectsHub /></RequireRole>} />
              <Route path="/student/gelisim" element={<RequireRole roles={['student', 'admin', 'teacher']}><StudentProgressHub /></RequireRole>} />
              <Route path="/student/homeworks" element={<RequireAuth><StudentHomeworksPage /></RequireAuth>} />
              <Route path="/study-room" element={<RequireAuth><StudyRoomPage /></RequireAuth>} />
              <Route path="/student/study-room" element={<RequireAuth><StudyRoomPage /></RequireAuth>} />
              <Route path="/student/summaries" element={<RequireAuth><StudentSummaryPage /></RequireAuth>} />
              <Route path="/student/macera" element={<RequireAuth><StudentAdventurePage /></RequireAuth>} />
              <Route path="/student/koc" element={<RequireAuth><CoachManagementPage /></RequireAuth>} />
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
              <Route path="/topic-matrix" element={<RequireRole roles={['teacher', 'admin']}><TopicMatrixPage /></RequireRole>} />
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
      {currentUser?.role === 'student' && <StudyReminderWatcher studentId={currentUser?.id} />}
      <CommandPalette />
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
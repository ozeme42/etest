import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Brain,
  LayoutGrid,
  Clock,
  Plus,
  ArrowLeft,
  CheckCircle2,
  X,
  FileText,
  ChevronRight,
  SlidersHorizontal,
  Coffee,
  Zap,
  BookOpen,
  Columns2,
  Wrench,
} from 'lucide-react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import {
  STUDY_ENVIRONMENTS,
  AMBIENT_SOUNDS,
  STUDY_PANEL_THEME,
} from '../features/study-room/constants/studyRoomConstants';
import { useStudyRoom, ambientAudio } from '../features/study-room/hooks/useStudyRoom';
import StudyOpticalPanel from '../features/study-room/components/StudyOpticalPanel';
import StudySpeedAnalytics from '../features/study-room/components/StudySpeedAnalytics';
import StudyForestBadges from '../features/study-room/components/StudyForestBadges';
import StudyAmbientNotes from '../features/study-room/components/StudyAmbientNotes';
import StudyHomeworkPickerModal from '../features/study-room/components/StudyHomeworkPickerModal';
import StudyResultModal from '../features/study-room/components/StudyResultModal';
import StudySettingsDrawer from '../features/study-room/components/StudySettingsDrawer';
import DailyGoalCard from '../features/study-room/components/DailyGoalCard';
import StudyRestCard from '../features/study-room/components/StudyRestCard';
import StudyConfirmModal from '../features/study-room/components/StudyConfirmModal';
import StudySessionSummaryModal from '../features/study-room/components/StudySessionSummaryModal';
import './StudyRoomPage.css';

const PdfViewerPanel = lazy(() => import('../components/PdfViewerPanel'));

export default function StudyRoomPage() {
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const sr = useStudyRoom();
  const {
    activePdfUrl,
    selectedTask,
    activeDrawerView,
    setActiveDrawerView,
    showHomeworkPickerModal,
    setShowHomeworkPickerModal,
    showSettingsDrawer,
    setShowSettingsDrawer,
  } = sr;
  const [opticalWorkspaceView, setOpticalWorkspaceView] = useState('split'); // 'split' | 'pdf' | 'optical'
  const [settingsTab, setSettingsTab] = useState('duration'); // 'duration' | 'ambient' | 'appearance'
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [goalEditing, setGoalEditing] = useState(false);
  const [confirmStart, setConfirmStart] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const toolsMenuRef = useRef(null);
  const settingsTriggerRef = useRef(null);
  const settingsReturnFocusRef = useRef(null);
  const drawerTriggersRef = useRef({ dashboard: null, optical: null, notes: null });
  const prevDrawerViewRef = useRef(null);
  const prevSettingsOpenRef = useRef(false);
  // Oda kabuğu her zaman koyu: açık "sistem" temasında iç paneller koyu cam temaya düşer
  const panelTheme = sr.themeObj?.isDark ? sr.themeObj : STUDY_PANEL_THEME;

  const openSettings = (tab = 'duration', triggerEl = null) => {
    settingsReturnFocusRef.current = triggerEl || settingsTriggerRef.current;
    if (tab) setSettingsTab(tab);
    setShowSettingsDrawer(true);
  };
  const closeSettings = useCallback(() => setShowSettingsDrawer(false), [setShowSettingsDrawer]);

  useEffect(() => {
    if (!toolsMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target)) {
        setToolsMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsMenuOpen]);

  const requestExit = () => {
    setToolsMenuOpen(false);
    const hasActiveWork =
      sr.sessionElapsedSeconds > 0 || sr.isRunning || sr.answeredOpticalCount > 0;
    if (!sr.isDailyGoalComplete && hasActiveWork) {
      setConfirmExit(true);
      return;
    }
    navigate('/student-v2');
  };

  const handlePlayClick = () => {
    if (!sr.isRunning && sr.sessionElapsedSeconds === 0) {
      setConfirmStart(true);
      return;
    }
    sr.handleToggleTimer();
  };

  const openToolView = (view) => {
    setToolsMenuOpen(false);
    if (sr.focusSegment === 'break') sr.handleSelectFocusSegment('focus');
    sr.setActiveDrawerView((v) => (v === view ? null : view));
  };

  const activeSoundName =
    AMBIENT_SOUNDS.find((s) => s.id === sr.activeSoundId)?.name || 'Ortam sesi';

  useEffect(() => {
    if (activePdfUrl) {
      setOpticalWorkspaceView('split');
    } else {
      setOpticalWorkspaceView('optical');
    }
  }, [activePdfUrl, selectedTask?.id]);

  // Escape: açık çekmeceyi kapat, odağı tetikleyici kontrole geri ver
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showHomeworkPickerModal || showSettingsDrawer) return;
      if (activeDrawerView) {
        setActiveDrawerView(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawerView, showHomeworkPickerModal, showSettingsDrawer, setActiveDrawerView]);

  // Çekmece kapanınca odak DOM'dan kalkan kapat butonunda kalmasın; tetikleyiciye dön
  useEffect(() => {
    const prev = prevDrawerViewRef.current;
    prevDrawerViewRef.current = activeDrawerView;
    if (prev && prev !== activeDrawerView) {
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected) {
          drawerTriggersRef.current[prev]?.focus();
        }
      });
    }
  }, [activeDrawerView]);

  // Ayarlar çekmecesi kapanınca odağı açan kontrole (süre çipi / üst bar butonu) döndür
  useEffect(() => {
    const wasOpen = prevSettingsOpenRef.current;
    prevSettingsOpenRef.current = Boolean(showSettingsDrawer);
    if (wasOpen && !showSettingsDrawer) {
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected) {
          const target = settingsReturnFocusRef.current || settingsTriggerRef.current;
          target?.focus();
        }
        settingsReturnFocusRef.current = null;
      });
    }
  }, [showSettingsDrawer]);

  // Handle Android hardware back button cleanly inside Study Room
  useEffect(() => {
    const onNativeBack = (e) => {
      if (toolsMenuOpen) {
        e.preventDefault();
        setToolsMenuOpen(false);
      } else if (showHomeworkPickerModal) {
        e.preventDefault();
        setShowHomeworkPickerModal(false);
      } else if (showSettingsDrawer) {
        e.preventDefault();
        setShowSettingsDrawer(false);
      } else if (activeDrawerView) {
        e.preventDefault();
        setActiveDrawerView(null);
      }
    };
    window.addEventListener('native_back_press', onNativeBack);
    return () => window.removeEventListener('native_back_press', onNativeBack);
  }, [
    toolsMenuOpen,
    showHomeworkPickerModal,
    showSettingsDrawer,
    activeDrawerView,
    setShowHomeworkPickerModal,
    setShowSettingsDrawer,
    setActiveDrawerView,
  ]);

  const statusText =
    sr.focusSegment === 'break'
      ? sr.timeLeft <= 0
        ? 'MOLA BİTTİ'
        : 'DİNLENİYOR'
      : sr.isRunning
      ? 'ODAKLANILIYOR'
      : sr.sessionElapsedSeconds > 0
      ? 'DURAKLATILDI'
      : 'HAZIR';

  return (
    <div className={`focus-room-container ${sr.activeDrawerView === 'optical' && !sr.activePdfUrl ? 'has-optical-open' : ''}`}>
      {/* Arka Plan Ortam Görseli ve Işık Katmanı */}
      <div
        className="focus-room-backdrop"
        style={{
          backgroundImage: `url(${sr.activeEnv.image})`,
          backgroundPosition: 'center',
          backgroundColor: sr.activeEnv.accent ? `${sr.activeEnv.accent}15` : '#0b0c16',
        }}
      />
      <div className="focus-room-overlay" style={{ background: sr.activeEnv.overlay }} />

      {sr.activeEnv.id === 'lofi_bedroom' && (
        <div
          className="focus-room-lamp-glow"
          style={{
            background: `radial-gradient(circle, ${
              sr.activeEnv.glowColor || 'rgba(251, 146, 60, 0.28)'
            } 0%, transparent 70%)`,
          }}
        />
      )}

      {/* Sade Üst Çubuk: başlık + ses + araçlar + ayarlar + çıkış */}
      <header className="focus-top-pill-bar">
        <button
          type="button"
          className="focus-brand"
          onClick={requestExit}
          title="Ana Sayfaya Dön"
        >
          <span className="focus-brand-logo">
            <Brain size={19} />
          </span>
          <span className="focus-brand-title">Çalışma Odası</span>
        </button>

        <div className="focus-top-right">
          <button
            type="button"
            className="focus-corner-btn"
            onClick={() => sr.setIsSoundMuted((m) => !m)}
            title={sr.isSoundMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            aria-label={sr.isSoundMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {sr.isSoundMuted ? <VolumeX size={17} color="#ef4444" /> : <Volume2 size={17} />}
          </button>

          <div className="focus-tools-wrap" ref={toolsMenuRef}>
            <button
              type="button"
              className={`focus-corner-btn ${
                toolsMenuOpen ||
                ['dashboard', 'optical', 'notes'].includes(sr.activeDrawerView)
                  ? 'is-active'
                  : ''
              }`}
              onClick={() => setToolsMenuOpen((v) => !v)}
              title="Araçlar"
              aria-label="Araçlar"
              aria-haspopup="menu"
              aria-expanded={toolsMenuOpen}
            >
              <Wrench size={17} />
            </button>

            {toolsMenuOpen && (
              <div className="focus-tools-menu" role="menu" aria-label="Araçlar">
                <button
                  type="button"
                  role="menuitem"
                  ref={(el) => {
                    drawerTriggersRef.current.dashboard = el;
                  }}
                  className={`focus-tools-item ${
                    sr.activeDrawerView === 'dashboard' ? 'is-active' : ''
                  }`}
                  onClick={() => openToolView('dashboard')}
                >
                  <LayoutGrid size={15} />
                  <span>Karne</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  ref={(el) => {
                    drawerTriggersRef.current.optical = el;
                  }}
                  className={`focus-tools-item ${
                    sr.activeDrawerView === 'optical' ? 'is-active' : ''
                  }`}
                  onClick={() => openToolView('optical')}
                >
                  <BookOpen size={15} />
                  <span>Optik Form</span>
                  {sr.answeredOpticalCount > 0 && (
                    <span className="focus-tab-badge">{sr.answeredOpticalCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  ref={(el) => {
                    drawerTriggersRef.current.notes = el;
                  }}
                  className={`focus-tools-item ${
                    sr.activeDrawerView === 'notes' ? 'is-active' : ''
                  }`}
                  onClick={() => openToolView('notes')}
                >
                  <FileText size={15} />
                  <span>Notlar</span>
                </button>
                <span className="focus-tools-sep" aria-hidden="true" />
                <button
                  type="button"
                  role="menuitem"
                  className="focus-tools-item"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    sr.toggleFullscreen();
                  }}
                >
                  {sr.isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  <span>{sr.isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            ref={settingsTriggerRef}
            className={`focus-corner-btn ${sr.showSettingsDrawer ? 'is-active' : ''}`}
            onClick={(e) => openSettings('duration', e.currentTarget)}
            title="Ayarlar"
            aria-label="Ayarlar"
            aria-pressed={sr.showSettingsDrawer}
          >
            <SlidersHorizontal size={17} />
          </button>

          <button
            type="button"
            className="focus-exit-btn"
            onClick={requestExit}
            title="Ana Sayfaya Dön"
            aria-label="Ana Sayfaya Dön"
          >
            <ArrowLeft size={16} />
          </button>
        </div>
      </header>

      {/* Merkez Zen Sayaç Sahnesi */}
      <main className="focus-center-stage">
        <div className="focus-center-inner">
          {sr.focusSegment === 'focus' && (
            <DailyGoalCard
              goal={sr.dailyGoal}
              progress={sr.dailyGoalProgress}
              streak={sr.goalStreak}
              isComplete={sr.isDailyGoalComplete}
              editing={goalEditing}
              suggestedGoal={sr.suggestedDailyGoal}
              onEditingChange={setGoalEditing}
              onSaveGoal={(nextGoal) => {
                sr.handleSaveDailyGoal(nextGoal);
                setGoalEditing(false);
              }}
            />
          )}

          <div
            className={`focus-mode-switcher ${sr.focusSegment === 'break' ? 'is-break' : ''}`}
            role="group"
            aria-label="Seans dilimi"
          >
            <button
              type="button"
              aria-pressed={sr.focusSegment === 'focus'}
              className={`focus-mode-btn ${sr.focusSegment === 'focus' ? 'active' : ''}`}
              onClick={() => sr.handleSelectFocusSegment('focus')}
            >
              <Zap size={14} />
              <span>Odaklanma</span>
            </button>
            <button
              type="button"
              aria-pressed={sr.focusSegment === 'break'}
              className={`focus-mode-btn ${sr.focusSegment === 'break' ? 'active' : ''}`}
              onClick={() => sr.handleSelectFocusSegment('break')}
            >
              <Coffee size={14} />
              <span>Mola</span>
            </button>
          </div>

          <div className="focus-circle-wrapper">
            <svg className="focus-svg-ring" viewBox="0 0 300 300">
              <circle
                cx="150"
                cy="150"
                r="135"
                fill="none"
                stroke="rgba(255, 255, 255, 0.18)"
                strokeWidth="4"
              />
              <circle
                cx="150"
                cy="150"
                r="135"
                fill="none"
                stroke="url(#focusTimerGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 135}
                strokeDashoffset={
                  ((100 - Math.min(100, Math.max(0, sr.progressPercentage))) / 100) *
                  (2 * Math.PI * 135)
                }
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
              <defs>
                <linearGradient id="focusTimerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  {sr.focusSegment === 'break' ? (
                    <>
                      <stop offset="0%" stopColor="#6ee7b7" />
                      <stop offset="50%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#0d9488" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor="#c084fc" />
                      <stop offset="50%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </>
                  )}
                </linearGradient>
              </defs>
            </svg>

            <div className="focus-timer-content">
              <div className="focus-timer-digits">{sr.displayTimerText}</div>
              <div className="focus-timer-sub">{statusText}</div>
            </div>
          </div>

          {sr.focusSegment === 'break' ? (
            <>
              <StudyRestCard
                breakDone={!sr.isRunning && sr.timeLeft <= 0}
                isSoundPlaying={sr.isSoundPlaying}
                isSoundMuted={sr.isSoundMuted}
                activeSoundName={activeSoundName}
                onToggleSound={sr.toggleSoundPower}
                onReturnToFocus={() => sr.handleSelectFocusSegment('focus')}
              />

              <div className="focus-controls-row">
                <button
                  type="button"
                  className="focus-reset-btn"
                  onClick={sr.handleResetTimer}
                  title="Molayı Sıfırla"
                  aria-label="Molayı Sıfırla"
                >
                  <RotateCcw size={18} />
                </button>

                <button
                  type="button"
                  className="focus-play-btn is-rest"
                  onClick={sr.handleToggleTimer}
                  title={sr.isRunning ? 'Duraklat' : 'Başlat'}
                  aria-label={sr.isRunning ? 'Duraklat' : 'Başlat'}
                >
                  {sr.isRunning ? (
                    <Pause size={28} />
                  ) : (
                    <Play size={28} style={{ marginLeft: 3 }} />
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Süre Özeti & Hızlı Ayar Girişi */}
              <button
                type="button"
                className="focus-duration-pill"
                onClick={(e) => openSettings('duration', e.currentTarget)}
                title="Süre ayarlarını aç"
                aria-label={`Süre ayarlarını aç. ${
                  sr.activeStudyMode === 'stopwatch'
                    ? 'Kronometre'
                    : `Odak ${sr.focusBudgetMinutes} dakika`
                }, mola ${sr.breakMinutes} dakika`}
              >
                <Clock size={14} aria-hidden="true" />
                <span className="focus-duration-pill-main">
                  {sr.activeStudyMode === 'stopwatch'
                    ? 'Kronometre'
                    : `Odak ${sr.focusBudgetMinutes} dk`}
                </span>
                <span className="focus-duration-pill-dot" aria-hidden="true">•</span>
                <span>Mola {sr.breakMinutes} dk</span>
                <SlidersHorizontal
                  size={13}
                  className="focus-duration-pill-edit"
                  aria-hidden="true"
                />
              </button>

              {/* Görev Seçim Rozeti */}
              <div className="focus-task-row">
                <button
                  type="button"
                  className="focus-task-pill"
                  onClick={() => sr.setShowHomeworkPickerModal(true)}
                  title="Görevi Değiştir"
                >
                  <span className="focus-task-emoji">
                    {sr.selectedTaskIsReading ? '📖' : '🎯'}
                  </span>
                  <span className="focus-task-title">
                    {sr.selectedTask
                      ? sr.selectedTask.title || sr.selectedTask.name
                      : `${sr.selectedSubject} Odak Seansı`}
                  </span>
                  {!sr.selectedTaskIsReading && (
                    <span className="focus-task-count">
                      • {sr.currentProgressCount} / {sr.targetGoalCount} Soru
                    </span>
                  )}
                  <ChevronRight size={14} style={{ opacity: 0.6, flexShrink: 0 }} />
                </button>

                {!sr.selectedTaskIsReading && (
                  <button
                    type="button"
                    className="focus-fast-add-btn"
                    onClick={() => {
                      sr.handleIncrementProgress();
                      try {
                        confetti({ particleCount: 30, spread: 55, origin: { y: 0.6 } });
                      } catch {
                        // Ignore
                      }
                    }}
                    title="Bir soru tamamla (+1)"
                  >
                    <Plus size={14} />
                    <span>Soru Ekle</span>
                  </button>
                )}
              </div>

              {/* Kontroller */}
              <div className="focus-controls-row">
                <button
                  type="button"
                  className="focus-reset-btn"
                  onClick={sr.handleResetTimer}
                  title="Sıfırla"
                  aria-label="Sayacı Sıfırla"
                >
                  <RotateCcw size={18} />
                </button>

                <button
                  type="button"
                  className="focus-play-btn"
                  onClick={handlePlayClick}
                  title={sr.isRunning ? 'Duraklat' : 'Başlat'}
                  aria-label={sr.isRunning ? 'Duraklat' : 'Başlat'}
                >
                  {sr.isRunning ? (
                    <Pause size={28} />
                  ) : (
                    <Play size={28} style={{ marginLeft: 3 }} />
                  )}
                </button>

                <button
                  type="button"
                  className="focus-reset-btn focus-finish-btn"
                  onClick={sr.handleCompleteSession}
                  title="Seansı Bitir"
                  aria-label="Seansı Bitir"
                >
                  <CheckCircle2 size={19} />
                </button>
              </div>

              {sr.pauseLimitMax !== null && (
                <p className={`focus-pause-meta${sr.pauseBlocked ? ' is-blocked' : ''}`}>
                  {sr.pauseBlocked
                    ? 'Duraklatma hakkın bitti — devam et 💪'
                    : `Duraklatma hakkı: ${sr.pauseRemaining}/${sr.pauseLimitMax}`}
                </p>
              )}

              {sr.selectedTask && !sr.selectedTaskIsReading && (
                <button
                  type="button"
                  className={`focus-center-optical-pill ${
                    sr.activeDrawerView === 'optical' ? 'active-pill' : ''
                  }`}
                  onClick={() => sr.setActiveDrawerView((v) => (v === 'optical' ? null : 'optical'))}
                  title={
                    sr.activeDrawerView === 'optical'
                      ? 'Optik Formu Gizle'
                      : 'Optik Formu Aç & Cevapları İşaretle'
                  }
                >
                  <BookOpen size={15} />
                  <span>
                    {sr.activeDrawerView === 'optical'
                      ? `Optik Form Açık (${sr.answeredOpticalCount}/${sr.targetGoalCount || 12})`
                      : `Optik Formu Aç (${sr.answeredOpticalCount}/${sr.targetGoalCount || 12})`}
                  </span>
                  <ChevronRight
                    size={14}
                    style={{
                      transform: sr.activeDrawerView === 'optical' ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.25s ease',
                      opacity: 0.8,
                      flexShrink: 0,
                    }}
                  />
                </button>
              )}
            </>
          )}
        </div>
      </main>


      {/* Çekmeceler */}
      {sr.activeDrawerView === 'optical' && sr.activePdfUrl && (
        <div className="focus-workspace-overlay">
          <div className="focus-workspace-bar">
            <div className="focus-workspace-title-group">
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  background: 'linear-gradient(135deg, #a855f7, #6366f1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  flexShrink: 0,
                }}
              >
                <BookOpen size={15} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="focus-workspace-title">
                  {sr.selectedTask?.title || sr.selectedTask?.name || `${sr.selectedSubject} Testi`}
                </div>
                <div className="focus-workspace-sub">
                  {sr.answeredOpticalCount} / {sr.targetGoalCount || 12} Soru • {statusText}
                </div>
              </div>
            </div>

            <div className="focus-workspace-tabs">
              <button
                type="button"
                className={`focus-ws-tab ${opticalWorkspaceView === 'split' ? 'active' : ''}`}
                onClick={() => setOpticalWorkspaceView('split')}
              >
                <Columns2 size={13} />
                <span>Bölünmüş</span>
              </button>
              <button
                type="button"
                className={`focus-ws-tab ${opticalWorkspaceView === 'pdf' ? 'active' : ''}`}
                onClick={() => setOpticalWorkspaceView('pdf')}
              >
                <FileText size={13} />
                <span>Sorular</span>
              </button>
              <button
                type="button"
                className={`focus-ws-tab ${opticalWorkspaceView === 'optical' ? 'active' : ''}`}
                onClick={() => setOpticalWorkspaceView('optical')}
              >
                <BookOpen size={13} />
                <span>Optik</span>
              </button>
            </div>

            <div className="focus-workspace-actions">
              <button
                type="button"
                onClick={sr.handleToggleTimer}
                className={`focus-mini-timer-btn ${sr.isRunning ? 'running' : ''}`}
                title={sr.isRunning ? 'Sayacı Duraklat' : 'Sayacı Başlat'}
              >
                {sr.isRunning ? <Pause size={13} /> : <Play size={13} />}
                <span>{sr.displayTimerText}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sr.setHwSourceTab('books');
                  sr.setShowHomeworkPickerModal(true);
                }}
                className="focus-ws-pick-btn"
                title="Kütüphane kitaplarından test seç veya değiştir"
              >
                <BookOpen size={13} />
                {!isMobile && <span>Değiştir</span>}
              </button>

              <button
                type="button"
                onClick={() => sr.setActiveDrawerView(null)}
                className="focus-ws-close-btn"
                title="Odak Sayacına Dön"
                aria-label="Optik Formu Kapat"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div
            className={`focus-workspace-body ${
              opticalWorkspaceView === 'split'
                ? isMobile
                  ? 'is-split-mobile'
                  : 'is-split-desktop'
                : 'is-single'
            }`}
          >
            {(opticalWorkspaceView === 'split' || opticalWorkspaceView === 'pdf') && (
              <div className="focus-workspace-pdf-pane">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center text-xs font-bold text-slate-300">
                      PDF / E-Kitap Yükleniyor...
                    </div>
                  }
                >
                  <PdfViewerPanel
                    pdfUrl={sr.activePdfUrl}
                    title={sr.selectedTask?.bookTitle || sr.selectedTask?.title || 'Kitap PDF'}
                    testName={sr.selectedTask?.testName || sr.selectedTask?.name || ''}
                    maxPage={sr.activeMaxPage}
                    hideAnswerKey={sr.activeHideAnswerKey}
                    defaultOpen={true}
                    className="h-full"
                  />
                </Suspense>
              </div>
            )}

            {(opticalWorkspaceView === 'split' || opticalWorkspaceView === 'optical') && (
              <div className="focus-workspace-optical-pane">
                <StudyOpticalPanel
                  themeObj={panelTheme}
                  isMobile={isMobile}
                  targetGoalCount={sr.targetGoalCount}
                  opticalAnswers={sr.opticalAnswers}
                  handleSelectOpticalOption={sr.handleSelectOpticalOption}
                  handleSetOpticalTextAnswer={sr.handleSetOpticalTextAnswer}
                  handleClearOpticalAnswers={sr.handleClearOpticalAnswers}
                  handleFinishOpticalQuiz={sr.handleFinishOpticalQuiz}
                  isSubmittingOptical={sr.isSubmittingOptical}
                  isSelectedTaskOpenEnded={sr.isSelectedTaskOpenEnded}
                  rawAnswerKey={sr.rawAnswerKey}
                  resolvedAnswerKey={sr.resolvedAnswerKey}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {sr.activeDrawerView === 'optical' && !sr.activePdfUrl && (
        <>
          <div
            className="focus-drawer-overlay optical-overlay"
            onClick={() => sr.setActiveDrawerView(null)}
          />
          <div
            className="focus-drawer-panel focus-optical-panel-glass"
            role="dialog"
            aria-modal="true"
            aria-label="Optik Cevap Formu"
          >
            <div className="focus-drawer-header">
              <div className="focus-drawer-heading">
                <span className="focus-drawer-icon focus-drawer-icon--violet">
                  <BookOpen size={18} />
                </span>
                <div className="focus-drawer-heading-text">
                  <div className="focus-drawer-title">Optik Cevap Formu</div>
                  <div className="focus-drawer-subtitle">
                    {sr.selectedTask
                      ? sr.selectedTask.title || sr.selectedTask.name
                      : `${sr.selectedSubject} Testi`}
                  </div>
                </div>
              </div>

              <div className="focus-drawer-actions">
                <button
                  type="button"
                  onClick={sr.handleToggleTimer}
                  className={`focus-mini-timer-btn ${sr.isRunning ? 'running' : ''}`}
                  title={sr.isRunning ? 'Sayacı Duraklat' : 'Sayacı Başlat'}
                  aria-label={sr.isRunning ? 'Sayacı Duraklat' : 'Sayacı Başlat'}
                >
                  {sr.isRunning ? <Pause size={12} /> : <Play size={12} />}
                  <span>{sr.displayTimerText}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sr.setHwSourceTab('books');
                    sr.setShowHomeworkPickerModal(true);
                  }}
                  className="focus-drawer-soft-btn"
                  title="Kütüphane kitaplarından test seç veya değiştir"
                >
                  <BookOpen size={13} />
                  <span>Değiştir</span>
                </button>

                <button
                  type="button"
                  onClick={() => sr.setActiveDrawerView(null)}
                  className="focus-drawer-close"
                  title="Optik Formu Kapat / Sayaca Dön"
                  aria-label="Optik Formu Kapat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Live Focus Strip visible inside optical view so timer & controls stay accessible */}
            <div className="focus-optical-live-strip">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span className="focus-live-dot" style={{ background: sr.isRunning ? '#34d399' : '#fbbf24' }} />
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#e2e8f0' }}>
                  {statusText} • {sr.answeredOpticalCount}/{sr.targetGoalCount || 12} Soru
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => sr.setActiveDrawerView(null)}
                  style={{
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    color: '#e2e8f0',
                    borderRadius: 8,
                    padding: '4px 9px',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⏱️ Sayacı Göster
                </button>
                {sr.selectedTask?.bookId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/student/books/${sr.selectedTask.bookId}`)}
                    style={{
                      background: 'rgba(99,102,241,0.2)',
                      border: '1px solid rgba(99,102,241,0.4)',
                      color: '#c7d2fe',
                      borderRadius: 8,
                      padding: '4px 9px',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    📖 Kitaba Git
                  </button>
                )}
              </div>
            </div>

            <div className="focus-drawer-body">
              <StudyOpticalPanel
                themeObj={panelTheme}
                isMobile={isMobile}
                targetGoalCount={sr.targetGoalCount}
                opticalAnswers={sr.opticalAnswers}
                handleSelectOpticalOption={sr.handleSelectOpticalOption}
                handleSetOpticalTextAnswer={sr.handleSetOpticalTextAnswer}
                handleClearOpticalAnswers={sr.handleClearOpticalAnswers}
                handleFinishOpticalQuiz={sr.handleFinishOpticalQuiz}
                isSubmittingOptical={sr.isSubmittingOptical}
                isSelectedTaskOpenEnded={sr.isSelectedTaskOpenEnded}
                rawAnswerKey={sr.rawAnswerKey}
                resolvedAnswerKey={sr.resolvedAnswerKey}
              />
            </div>
          </div>
        </>
      )}

      {sr.activeDrawerView === 'dashboard' && (
        <>
          <div className="focus-drawer-overlay" onClick={() => sr.setActiveDrawerView(null)} />
          <div
            className="focus-drawer-panel focus-dashboard-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Çalışma Karnesi ve Fidanlık"
          >
            <div className="focus-drawer-header">
              <div className="focus-drawer-heading">
                <span className="focus-drawer-icon focus-drawer-icon--cyan">
                  <LayoutGrid size={18} />
                </span>
                <div className="focus-drawer-heading-text">
                  <div className="focus-drawer-title">Çalışma Karnesi &amp; Fidanlık</div>
                  <div className="focus-drawer-subtitle">
                    Hız analizi, dikilen ağaçlar ve çalışma geçmişi
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => sr.setActiveDrawerView(null)}
                className="focus-drawer-close"
                title="Çalışma Karnesini Kapat"
                aria-label="Çalışma Karnesini Kapat"
              >
                <X size={18} />
              </button>
            </div>

            <div className="focus-drawer-body">
              <StudySpeedAnalytics
                themeObj={panelTheme}
                isMobile={isMobile}
                overallAvgSecPerQ={sr.overallAvgSecPerQ}
                totalTrackedQuestions={sr.trackedSubjectsList.reduce(
                  (acc, s) => acc + (s.totalQuestions || 0),
                  0
                )}
                fastestSubject={sr.fastestSubject}
                slowestSubject={sr.slowestSubject}
                trackedSubjectsList={sr.trackedSubjectsList}
                activeTrackedCount={sr.activeTrackedCount}
                selectedSubject={sr.selectedSubject}
                handleSelectSubject={sr.handleSelectSubject}
                handleSwitchMasterMode={(m) => sr.handleChangeStudyMode(m)}
                clearSubjectStats={() => {
                  sr.setSubjectStats({});
                  localStorage.removeItem('study_subject_stats');
                }}
                loadDemoSubjectStats={() => {
                  const demo = {
                    Matematik: { totalQuestions: 40, totalSeconds: 4800, sessionCount: 4 },
                    Türkçe: { totalQuestions: 35, totalSeconds: 2450, sessionCount: 3 },
                    'Fen Bilimleri': { totalQuestions: 25, totalSeconds: 2250, sessionCount: 2 },
                  };
                  sr.setSubjectStats(demo);
                  localStorage.setItem('study_subject_stats', JSON.stringify(demo));
                }}
              />

              <div style={{ marginTop: 12 }}>
                <StudyForestBadges
                  themeObj={panelTheme}
                  isMobile={isMobile}
                  plantedForest={sr.plantedForest}
                  dailyStats={sr.dailyStats}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {sr.activeDrawerView === 'notes' && (
        <>
          <div className="focus-drawer-overlay" onClick={() => sr.setActiveDrawerView(null)} />
          <div
            className="focus-drawer-panel focus-notes-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Çalışma Notları ve Hedefler"
          >
            <div className="focus-drawer-header">
              <div className="focus-drawer-heading">
                <span className="focus-drawer-icon focus-drawer-icon--green">
                  <FileText size={18} />
                </span>
                <div className="focus-drawer-heading-text">
                  <div className="focus-drawer-title">Çalışma Notları &amp; Hedefler</div>
                  <div className="focus-drawer-subtitle">
                    Anlık karalama ve yapılacaklar listesi
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => sr.setActiveDrawerView(null)}
                className="focus-drawer-close"
                title="Not Defterini Kapat"
                aria-label="Not Defterini Kapat"
              >
                <X size={18} />
              </button>
            </div>

            <div className="focus-drawer-body">
              <StudyAmbientNotes
                themeObj={panelTheme}
                isMobile={isMobile}
                soundVolumes={sr.soundVolumes}
                handleVolumeChange={(id, vol) => {
                  sr.setSoundVolumes((v) => ({ ...v, [id]: vol }));
                  try {
                    if (vol > 0) ambientAudio.playSound(id, vol / 100);
                    else ambientAudio.stopSound(id);
                  } catch {
                    // Ignore
                  }
                }}
                ambientAudio={ambientAudio}
                todoList={sr.todoList}
                newTodoText={sr.newTodoText}
                setNewTodoText={sr.setNewTodoText}
                handleAddTodo={() => {
                  if (!sr.newTodoText.trim()) return;
                  const newItem = {
                    id: Date.now(),
                    text: sr.newTodoText.trim(),
                    completed: false,
                  };
                  const nextList = [...sr.todoList, newItem];
                  sr.setTodoList(nextList);
                  localStorage.setItem('study_todo_list', JSON.stringify(nextList));
                  sr.setNewTodoText('');
                }}
                handleToggleTodo={(id) => {
                  const nextList = sr.todoList.map((t) =>
                    t.id === id ? { ...t, completed: !t.completed } : t
                  );
                  sr.setTodoList(nextList);
                  localStorage.setItem('study_todo_list', JSON.stringify(nextList));
                }}
                handleDeleteTodo={(id) => {
                  const nextList = sr.todoList.filter((t) => t.id !== id);
                  sr.setTodoList(nextList);
                  localStorage.setItem('study_todo_list', JSON.stringify(nextList));
                }}
                scratchNotes={sr.scratchNotes}
                setScratchNotes={(text) => {
                  sr.setScratchNotes(text);
                  localStorage.setItem('study_scratch_notes', text);
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* Modallar */}
      {sr.showHomeworkPickerModal && (
        <StudyHomeworkPickerModal
          show={sr.showHomeworkPickerModal}
          onClose={() => sr.setShowHomeworkPickerModal(false)}
          themeObj={panelTheme}
          isMobile={isMobile}
          hwSourceTab={sr.hwSourceTab}
          setHwSourceTab={sr.setHwSourceTab}
          hwFilterSubject={sr.hwFilterSubject}
          setHwFilterSubject={sr.setHwFilterSubject}
          hwSearchQuery={sr.hwSearchQuery}
          setHwSearchQuery={sr.setHwSearchQuery}
          hideCompletedTasks={sr.hideCompletedTasks}
          setHideCompletedTasks={sr.setHideCompletedTasks}
          selectedProgramDay={sr.selectedProgramDay}
          setSelectedProgramDay={sr.setSelectedProgramDay}
          weeklyProgramGrouped={sr.weeklyProgramGrouped}
          allAssignedTasks={sr.allAssignedTasks}
          books={sr.books}
          bookTests={sr.bookTests}
          submissions={sr.submissions}
          homeworks={sr.homeworks}
          studyAssignments={sr.studyAssignments}
          currentUserId={sr.currentUser?.id}
          onSelectTask={sr.handleSelectTask}
        />
      )}

      {sr.completedQuizResult && (
        <StudyResultModal
          result={sr.completedQuizResult}
          onClose={() => {
            sr.setCompletedQuizResult(null);
            sr.handleClearTask();
          }}
          onViewResults={() => {
            sr.setCompletedQuizResult(null);
            sr.handleClearTask();
            navigate('/student/results');
          }}
          themeObj={panelTheme}
          isMobile={isMobile}
        />
      )}

      {sr.sessionSummary && !sr.completedQuizResult && !sr.showTimeUpPrompt && (
        <StudySessionSummaryModal
          summary={sr.sessionSummary}
          onNewGoal={() => {
            sr.handleStartNewSession();
            setGoalEditing(true);
          }}
          onExit={() => navigate('/student-v2')}
        />
      )}

      <StudyConfirmModal
        open={confirmStart}
        title="Başlamaya hazır mısın?"
        message={
          sr.focusSegment === 'break'
            ? `${sr.breakMinutes} dakikalık mola başlasın mı? Bu sürede ekrandan uzaklaş.`
            : `Bugünün hedefi ${sr.dailyGoal.minutes} dk • ${sr.dailyGoal.questions} soru. Sayaç başlayınca odaklanmaya başla.`
        }
        confirmLabel="Başla"
        cancelLabel="Vazgeç"
        onConfirm={() => {
          setConfirmStart(false);
          sr.handleToggleTimer();
        }}
        onCancel={() => setConfirmStart(false)}
      />

      <StudyConfirmModal
        open={confirmExit}
        title="Hedefin bitmedi, emin misin?"
        message="Bugünkü hedefini tamamlamadın. Yine de çıkmak istiyor musun?"
        confirmLabel="Çık yine de"
        cancelLabel="Devam et"
        tone="danger"
        onConfirm={() => {
          setConfirmExit(false);
          navigate('/student-v2');
        }}
        onCancel={() => setConfirmExit(false)}
      />

      <StudyConfirmModal
        open={sr.showTimeUpPrompt}
        title="Süre doldu"
        message="Test süren bitti. 5 dakika daha ekleyebilir ya da testi bitirebilirsin."
        confirmLabel="5 dk ek süre"
        cancelLabel="Testi bitir"
        dismissible={false}
        onConfirm={sr.handleAddExtraTime}
        onCancel={sr.handleFinishTestEarly}
      />

      {sr.showSettingsDrawer && (
        <StudySettingsDrawer
          show={sr.showSettingsDrawer}
          onClose={closeSettings}
          activeTab={settingsTab}
          onTabChange={setSettingsTab}
          themes={sr.themes}
          activeTheme={sr.activeTheme}
          setActiveTheme={(t) => {
            sr.setActiveTheme(t);
            localStorage.setItem('study_theme', t);
          }}
          isFullscreen={sr.isFullscreen}
          toggleFullscreen={sr.toggleFullscreen}
          wakeLockActive={sr.wakeLockActive}
          questionChimeEnabled={sr.questionChimeEnabled}
          setQuestionChimeEnabled={sr.setQuestionChimeEnabled}
          pauseLimitMode={sr.pauseLimitMode}
          setPauseLimitMode={sr.setPauseLimitMode}
          activeStudyMode={sr.activeStudyMode}
          onChangeStudyMode={sr.handleChangeStudyMode}
          focusMinutes={sr.focusMinutes}
          breakMinutes={sr.breakMinutes}
          onChangeFocusMinutes={sr.updateFocusMinutes}
          onChangeBreakMinutes={sr.updateBreakMinutes}
          targetGoalCount={sr.targetGoalCount}
          minutesPerQuestion={sr.minutesPerQuestion}
          onChangeTargetGoal={sr.handleChangeTargetGoal}
          onChangeMinutesPerQuestion={sr.handleChangeMinutesPerQuestion}
          focusBudgetMinutes={sr.focusBudgetMinutes}
          activeBudgetMinutes={sr.activeBudgetMinutes}
          focusSegment={sr.focusSegment}
          isTimerRunning={sr.isRunning}
          onResetDurations={sr.handleResetDurations}
          environments={STUDY_ENVIRONMENTS}
          sounds={AMBIENT_SOUNDS}
          activeEnvId={sr.activeEnvId}
          onSelectEnv={sr.handleSelectEnv}
          activeSoundId={sr.activeSoundId}
          onSelectSound={(sound) => {
            sr.setActiveSoundId(sound.id);
            localStorage.setItem('study_sound_id', sound.id);
            if (!sr.isSoundPlaying) sr.setIsSoundPlaying(true);
            if (sr.isSoundMuted) sr.setIsSoundMuted(false);
          }}
          isSoundPlaying={sr.isSoundPlaying}
          isSoundMuted={sr.isSoundMuted}
          onToggleSoundPower={sr.toggleSoundPower}
          soundVolume={sr.soundVolume}
          onVolumeChange={sr.handleVolumeChange}
        />
      )}
    </div>
  );
}

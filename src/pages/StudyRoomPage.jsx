import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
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
  Check,
  ChevronRight,
  ChevronDown,
  Sliders,
  Coffee,
  Zap,
  BookOpen,
  Music,
  Columns2,
} from 'lucide-react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import {
  STUDY_ENVIRONMENTS,
  AMBIENT_SOUNDS,
} from '../features/study-room/constants/studyRoomConstants';
import { useStudyRoom, ambientAudio } from '../features/study-room/hooks/useStudyRoom';
import StudyOpticalPanel from '../features/study-room/components/StudyOpticalPanel';
import StudySpeedAnalytics from '../features/study-room/components/StudySpeedAnalytics';
import StudyForestBadges from '../features/study-room/components/StudyForestBadges';
import StudyAmbientNotes from '../features/study-room/components/StudyAmbientNotes';
import StudyHomeworkPickerModal from '../features/study-room/components/StudyHomeworkPickerModal';
import StudyResultModal from '../features/study-room/components/StudyResultModal';
import StudySettingsDrawer from '../features/study-room/components/StudySettingsDrawer';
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
    showSoundPicker,
    setShowSoundPicker,
    showHomeworkPickerModal,
    setShowHomeworkPickerModal,
    showSettingsDrawer,
    setShowSettingsDrawer,
  } = sr;
  const [opticalWorkspaceView, setOpticalWorkspaceView] = useState('split'); // 'split' | 'pdf' | 'optical'
  const soundTitleRef = useRef(null);
  const drawerTriggersRef = useRef({ dashboard: null, optical: null, notes: null });
  const prevDrawerViewRef = useRef(null);

  useEffect(() => {
    if (activePdfUrl) {
      setOpticalWorkspaceView('split');
    } else {
      setOpticalWorkspaceView('optical');
    }
  }, [activePdfUrl, selectedTask?.id]);

  // Escape: açık ses menüsünü veya çekmeceyi kapat, odağı tetikleyici kontrole geri ver
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showHomeworkPickerModal || showSettingsDrawer) return;
      if (showSoundPicker) {
        setShowSoundPicker(false);
        requestAnimationFrame(() => soundTitleRef.current?.focus());
      } else if (activeDrawerView) {
        setActiveDrawerView(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showSoundPicker,
    activeDrawerView,
    showHomeworkPickerModal,
    showSettingsDrawer,
    setShowSoundPicker,
    setActiveDrawerView,
  ]);

  // Ses menüsünün dışına tıklanınca kapat (odak çalınmaz)
  useEffect(() => {
    if (!showSoundPicker) return undefined;
    const onPointerDown = (e) => {
      const target = e.target;
      if (
        target instanceof Element &&
        (target.closest('.focus-sound-picker') || target.closest('.focus-dock-title-btn'))
      ) {
        return;
      }
      setShowSoundPicker(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [showSoundPicker, setShowSoundPicker]);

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

  // Handle Android hardware back button cleanly inside Study Room
  useEffect(() => {
    const onNativeBack = (e) => {
      if (showHomeworkPickerModal) {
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
    showHomeworkPickerModal,
    showSettingsDrawer,
    activeDrawerView,
    setShowHomeworkPickerModal,
    setShowSettingsDrawer,
    setActiveDrawerView,
  ]);

  const statusText =
    sr.focusSegment === 'break'
      ? 'MOLA'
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

      {/* Üst Yüzen Kontrol Çubuğu */}
      <header className="focus-top-pill-bar">
        <button
          type="button"
          className="focus-brand"
          onClick={() => navigate('/student-v2')}
          title="Ana Sayfaya Dön"
        >
          <span className="focus-brand-logo">
            <Brain size={19} />
          </span>
          <span className="focus-brand-title">Çalışma Odası</span>
        </button>

        <div className="focus-tabs-segment" role="tablist" aria-label="Çalışma odası görünümleri">
          <button
            type="button"
            ref={(el) => {
              drawerTriggersRef.current.dashboard = el;
            }}
            role="tab"
            aria-selected={sr.activeDrawerView === 'dashboard'}
            aria-label="Karne"
            className={`focus-tab-btn ${sr.activeDrawerView === 'dashboard' ? 'active' : ''}`}
            onClick={() => sr.setActiveDrawerView((v) => (v === 'dashboard' ? null : 'dashboard'))}
            title="Çalışma Karnesi & Fidanlık"
          >
            <LayoutGrid size={15} />
            <span className="focus-tab-label">Karne</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!sr.activeDrawerView}
            aria-label="Odak Sayacı"
            className={`focus-tab-btn ${!sr.activeDrawerView ? 'active' : ''}`}
            onClick={() => sr.setActiveDrawerView(null)}
            title="Bireysel Odak Sayacı"
          >
            <Zap size={15} />
            <span className="focus-tab-label">Odak Sayacı</span>
          </button>

          <button
            type="button"
            ref={(el) => {
              drawerTriggersRef.current.optical = el;
            }}
            role="tab"
            aria-selected={sr.activeDrawerView === 'optical'}
            aria-label="Optik Form"
            className={`focus-tab-btn ${sr.activeDrawerView === 'optical' ? 'active' : ''}`}
            onClick={() => sr.setActiveDrawerView((v) => (v === 'optical' ? null : 'optical'))}
            title="Optik Cevap Formu & Görevler"
          >
            <BookOpen size={15} />
            <span className="focus-tab-label">Optik Form</span>
            {sr.answeredOpticalCount > 0 && (
              <span className="focus-tab-badge">{sr.answeredOpticalCount}</span>
            )}
          </button>
        </div>

        <div className="focus-top-right">
          <div
            className="focus-level-badge"
            title={`${sr.currentXP} XP • Seviye ${sr.currentLevel}`}
          >
            <span>SVY {sr.currentLevel}</span>
            <div className="focus-level-bar">
              <div className="focus-level-fill" style={{ width: `${sr.levelProgressPct}%` }} />
            </div>
          </div>

          <button
            type="button"
            className="focus-avatar-btn"
            onClick={() => navigate('/student-v2')}
            title={sr.currentUser?.name || 'Profil'}
            aria-label={sr.currentUser?.name || 'Profil'}
          >
            <span style={{ fontSize: '0.76rem', fontWeight: 800 }}>
              {(sr.currentUser?.name || 'Ö')[0]?.toUpperCase()}
            </span>
          </button>

          <span className="focus-top-divider" aria-hidden="true" />

          <button
            type="button"
            className="focus-corner-btn"
            onClick={() => sr.setIsSoundMuted((m) => !m)}
            title={sr.isSoundMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            aria-label={sr.isSoundMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {sr.isSoundMuted ? <VolumeX size={17} color="#ef4444" /> : <Volume2 size={17} />}
          </button>

          <button
            type="button"
            className="focus-corner-btn"
            onClick={sr.toggleFullscreen}
            title={sr.isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Yap'}
            aria-label={sr.isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Yap'}
          >
            {sr.isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>

          <button
            type="button"
            ref={(el) => {
              drawerTriggersRef.current.notes = el;
            }}
            className={`focus-corner-btn ${sr.activeDrawerView === 'notes' ? 'is-active' : ''}`}
            onClick={() => sr.setActiveDrawerView((v) => (v === 'notes' ? null : 'notes'))}
            title="Not Defteri"
            aria-label="Not Defteri"
            aria-pressed={sr.activeDrawerView === 'notes'}
          >
            <FileText size={17} />
          </button>

          <button
            type="button"
            className="focus-exit-btn"
            onClick={() => navigate('/student-v2')}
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
        <div className="focus-mode-switcher" role="tablist" aria-label="Seans modu">
          <button
            type="button"
            className={`focus-mode-btn ${sr.focusSegment === 'focus' ? 'active' : ''}`}
            onClick={() => sr.handleSelectFocusSegment('focus')}
          >
            <Zap size={14} />
            <span>Odaklanma</span>
          </button>
          <button
            type="button"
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
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
          </svg>

          <div className="focus-timer-content">
            <div className="focus-timer-digits">{sr.displayTimerText}</div>
            <div className="focus-timer-sub">{statusText}</div>
          </div>
        </div>

        {/* Görev Seçim Rozeti */}
        <div className="focus-task-row">
          <button
            type="button"
            className="focus-task-pill"
            onClick={() => sr.setShowHomeworkPickerModal(true)}
            title="Görevi Değiştir"
          >
            <span className="focus-task-emoji">{sr.selectedTaskIsReading ? '📖' : '🎯'}</span>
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
            onClick={sr.handleToggleTimer}
            title={sr.isRunning ? 'Duraklat' : 'Başlat'}
            aria-label={sr.isRunning ? 'Duraklat' : 'Başlat'}
          >
            {sr.isRunning ? <Pause size={28} /> : <Play size={28} style={{ marginLeft: 3 }} />}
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
        </div>
      </main>

      {/* Alt Yüzen Medya & Ortam Çubuğu */}
      <footer className="focus-bottom-dock">
        <div className="focus-dock-col focus-dock-col-sound">
          <div className="focus-dock-title">
            <button
              type="button"
              ref={soundTitleRef}
              className="focus-dock-title-btn"
              onClick={() => sr.setShowSoundPicker((s) => !s)}
              title="Sesi Değiştir"
              aria-expanded={sr.showSoundPicker}
              aria-haspopup="listbox"
            >
              <span>
                {AMBIENT_SOUNDS.find((s) => s.id === sr.activeSoundId)?.name || 'Ortam Sesi'}
              </span>
              <ChevronDown
                size={12}
                style={{
                  transform: sr.showSoundPicker ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>
            <span
              style={{
                fontSize: '0.68rem',
                color: sr.isSoundPlaying && !sr.isSoundMuted ? '#34d399' : '#64748b',
              }}
            >
              {sr.isSoundPlaying && !sr.isSoundMuted ? 'Açık' : 'Kapalı'}
            </span>
          </div>

          <div className="focus-sound-row">
            <button
              type="button"
              className="focus-sound-icon-btn"
              onClick={sr.toggleSoundPower}
              title={sr.isSoundPlaying ? 'Sesi Kapat' : 'Sesi Aç'}
              aria-label={sr.isSoundPlaying ? 'Sesi Kapat' : 'Sesi Aç'}
              style={{ color: sr.isSoundPlaying && !sr.isSoundMuted ? '#a855f7' : '#64748b' }}
            >
              <Music size={16} />
            </button>

            <input
              type="range"
              min="0"
              max="100"
              value={sr.isSoundPlaying && !sr.isSoundMuted ? sr.soundVolume : 0}
              onChange={sr.handleVolumeChange}
              className="focus-slider-track"
              style={{ accentColor: '#a855f7' }}
              aria-label="Ortam sesi seviyesi"
            />

            <span className="focus-sound-label">
              {sr.isSoundPlaying && !sr.isSoundMuted ? `${sr.soundVolume}%` : 'Kapalı'}
            </span>
          </div>

          {sr.showSoundPicker && (
            <div className="focus-sound-picker" role="listbox" aria-label="Ortam sesleri">
              <div className="focus-sound-picker-title">ORTAM SESLERİ</div>
              {AMBIENT_SOUNDS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={sr.activeSoundId === s.id}
                  className={`focus-sound-option ${sr.activeSoundId === s.id ? 'is-active' : ''}`}
                  onClick={() => {
                    sr.setActiveSoundId(s.id);
                    localStorage.setItem('study_sound_id', s.id);
                    sr.setShowSoundPicker(false);
                    if (!sr.isSoundPlaying) sr.setIsSoundPlaying(true);
                    requestAnimationFrame(() => soundTitleRef.current?.focus());
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span>{s.icon}</span>
                    <span>{s.name}</span>
                  </span>
                  {sr.activeSoundId === s.id && <Check size={14} color="#a855f7" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="focus-dock-col">
          <div className="focus-dock-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <LayoutGrid size={13} />
              <span>Ortam</span>
            </span>
            <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>{sr.activeEnv.name}</span>
          </div>

          <div className="focus-env-grid">
            {STUDY_ENVIRONMENTS.map((env) => (
              <button
                key={env.id}
                type="button"
                className={`focus-env-card ${sr.activeEnvId === env.id ? 'active' : ''}`}
                onClick={() => sr.handleSelectEnv(env)}
                style={{
                  backgroundImage: `url(${env.image})`,
                  backgroundColor: env.accent ? `${env.accent}20` : '#1e1b4b',
                }}
                title={env.name}
                aria-label={env.name}
                aria-pressed={sr.activeEnvId === env.id}
              >
                <span className="focus-env-name">{env.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="focus-dock-col">
          <div className="focus-dock-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} />
              <span>Sayaç</span>
            </span>
          </div>

          <div className="focus-timer-summary">
            <span>Odak: {sr.calculatedBudgetMinutes} dk</span>
            <span>Mola: 5 dk</span>
          </div>

          <button
            type="button"
            className="focus-customize-btn"
            onClick={() => sr.setShowSettingsDrawer(true)}
            title="Süre ve Ders Ayarları"
          >
            <Sliders size={13} />
            <span>Özelleştir</span>
          </button>
        </div>
      </footer>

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
                  themeObj={sr.themeObj}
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
          <div className="focus-drawer-panel focus-optical-panel-glass">
            <div className="focus-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #a855f7, #6366f1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    flexShrink: 0,
                  }}
                >
                  <BookOpen size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.96rem',
                      fontWeight: 800,
                      fontFamily: "'Outfit', sans-serif",
                      color: '#ffffff',
                    }}
                  >
                    Optik Cevap Formu
                  </div>
                  <div
                    style={{
                      fontSize: '0.72rem',
                      color: '#94a3b8',
                      maxWidth: 210,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {sr.selectedTask
                      ? sr.selectedTask.title || sr.selectedTask.name
                      : `${sr.selectedSubject} Testi`}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={sr.handleToggleTimer}
                  className={`focus-mini-timer-btn ${sr.isRunning ? 'running' : ''}`}
                  title={sr.isRunning ? 'Sayacı Duraklat' : 'Sayacı Başlat'}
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
                  style={{
                    background: 'rgba(168, 85, 247, 0.2)',
                    border: '1px solid rgba(168, 85, 247, 0.4)',
                    color: '#e9d5ff',
                    borderRadius: 8,
                    padding: '5px 10px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                  title="Kütüphane kitaplarından test seç veya değiştir"
                >
                  <BookOpen size={13} />
                  <span>Değiştir</span>
                </button>

                <button
                  type="button"
                  onClick={() => sr.setActiveDrawerView(null)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.08)',
                    border: 'none',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  className="hover:bg-white/15"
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
                themeObj={sr.themeObj}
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
          <div className="focus-drawer-panel" style={{ width: 560 }}>
            <div className="focus-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  <LayoutGrid size={18} />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 800,
                      fontFamily: "'Outfit', sans-serif",
                      color: '#ffffff',
                    }}
                  >
                    Çalışma Karnesi &amp; Fidanlık
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    Hız analizi, dikilen ağaçlar ve çalışma geçmişi
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => sr.setActiveDrawerView(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.08)',
                  border: 'none',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                className="hover:bg-white/15"
                title="Çalışma Karnesini Kapat"
                aria-label="Çalışma Karnesini Kapat"
              >
                <X size={18} />
              </button>
            </div>

            <div className="focus-drawer-body">
              <StudySpeedAnalytics
                themeObj={sr.themeObj}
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
                handleSwitchMasterMode={(m) => sr.setActiveStudyMode(m)}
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
                  themeObj={sr.themeObj}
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
          <div className="focus-drawer-panel">
            <div className="focus-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  <FileText size={18} />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 800,
                      fontFamily: "'Outfit', sans-serif",
                      color: '#ffffff',
                    }}
                  >
                    Çalışma Notları &amp; Hedefler
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    Anlık karalama ve yapılacaklar listesi
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => sr.setActiveDrawerView(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.08)',
                  border: 'none',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                className="hover:bg-white/15"
                title="Not Defterini Kapat"
                aria-label="Not Defterini Kapat"
              >
                <X size={18} />
              </button>
            </div>

            <div className="focus-drawer-body">
              <StudyAmbientNotes
                themeObj={sr.themeObj}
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
          themeObj={sr.themeObj}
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
          themeObj={sr.themeObj}
          isMobile={isMobile}
        />
      )}

      {sr.showSettingsDrawer && (
        <StudySettingsDrawer
          show={sr.showSettingsDrawer}
          onClose={() => sr.setShowSettingsDrawer(false)}
          themeObj={sr.themeObj}
          isMobile={isMobile}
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
        />
      )}
    </div>
  );
}

import React, { useEffect, useRef } from 'react';
import {
  X,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ShieldAlert,
  Sparkles,
  Palette,
  Monitor
} from 'lucide-react';

export default React.memo(function StudySettingsDrawer({
  show,
  onClose,
  themes = [],
  activeTheme,
  setActiveTheme,
  isFullscreen,
  toggleFullscreen,
  wakeLockActive,
  questionChimeEnabled,
  setQuestionChimeEnabled,
  pauseLimitMode,
  setPauseLimitMode
}) {
  const closeBtnRef = useRef(null);

  // Escape ile ayarları kapat; açılışta odağı kapat butonuna taşıma (fare kullanımını bozmaz)
  useEffect(() => {
    if (!show) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [show, onClose]);

  if (!show) return null;

  return (
    <>
      <div className="focus-drawer-overlay" onClick={onClose} />

      <aside
        className="focus-drawer-panel focus-settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Çalışma Odası Ayarları"
      >
        <div className="focus-drawer-header">
          <div className="focus-drawer-heading">
            <span className="focus-drawer-icon focus-drawer-icon--violet">
              <SlidersHorizontal size={18} />
            </span>
            <div className="focus-drawer-heading-text">
              <div className="focus-drawer-title">Çalışma Odası Ayarları</div>
              <div className="focus-drawer-subtitle">Odak deneyimini kişiselleştir</div>
            </div>
          </div>

          <button
            type="button"
            ref={closeBtnRef}
            onClick={onClose}
            className="focus-drawer-close"
            title="Ayarları Kapat"
            aria-label="Ayarları Kapat"
          >
            <X size={18} />
          </button>
        </div>

        <div className="focus-drawer-body focus-settings-body">
          {/* 1. Tema Seçici */}
          <section className="focus-settings-section">
            <div className="focus-settings-label">
              <Palette size={13} />
              <span>Odak Teması</span>
            </div>
            <div className="focus-settings-theme-grid">
              {themes.map((t) => {
                const isActive = activeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTheme(t.id)}
                    className={`focus-settings-theme-btn ${isActive ? 'is-active' : ''}`}
                  >
                    <span className="focus-settings-theme-name">{t.name}</span>
                  </button>
                );
              })}
            </div>
            <p className="focus-settings-hint">
              Açık sistem temasında bile odanın iç panelleri koyu cam görünümünü korur.
            </p>
          </section>

          {/* 2. Ekran & Görünüm */}
          <section className="focus-settings-section">
            <div className="focus-settings-label">
              <Monitor size={13} />
              <span>Ekran &amp; Görünüm</span>
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-pressed={Boolean(isFullscreen)}
              className={`focus-settings-action-btn ${isFullscreen ? 'is-active' : ''}`}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              <span>{isFullscreen ? 'Tam Ekrandan Çık' : 'Zen Tam Ekran Modu'}</span>
              <span className="focus-settings-state">{isFullscreen ? 'Açık' : 'Kapalı'}</span>
            </button>
            <div className="focus-settings-info">
              <Sparkles size={13} />
              <span>{wakeLockActive ? 'Ekran açık kalma kilidi aktif' : 'Ekran kilidi devre dışı'}</span>
            </div>
          </section>

          {/* 3. Ses Bildirimleri */}
          <section className="focus-settings-section">
            <div className="focus-settings-label">
              <Volume2 size={13} />
              <span>Ses Bildirimi</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuestionChimeEnabled((v) => {
                  const next = !v;
                  localStorage.setItem('study_question_chime_enabled', String(next));
                  return next;
                });
              }}
              aria-pressed={Boolean(questionChimeEnabled)}
              className={`focus-settings-action-btn ${questionChimeEnabled ? 'is-active' : ''}`}
            >
              {questionChimeEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span>Soru Başı Zil Sesi</span>
              <span className="focus-settings-state">{questionChimeEnabled ? 'Açık' : 'Kapalı'}</span>
            </button>
          </section>

          {/* 4. Duraklatma Sınırı / Disiplin Modu */}
          <section className="focus-settings-section">
            <div className="focus-settings-label">
              <ShieldAlert size={13} />
              <span>Duraklatma Sınırı</span>
              <span className="focus-settings-hint-inline">Odak Disiplini</span>
            </div>
            <div className="focus-settings-mode-grid">
              {[
                { id: 'none', label: 'Sınırsız' },
                { id: '3', label: 'Maks 3 Kez' },
                { id: '1', label: 'Sert (1 Kez)' }
              ].map((m) => {
                const isSelected = pauseLimitMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setPauseLimitMode(m.id);
                      localStorage.setItem('study_pause_limit_mode', m.id);
                    }}
                    className={`focus-settings-mode-btn ${isSelected ? 'is-active' : ''}`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </>
  );
});

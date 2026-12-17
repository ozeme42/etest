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
  Monitor,
  Timer,
  Music,
  Play,
  Pause,
  Minus,
  Plus,
  Check,
  RotateCcw,
  Zap,
} from 'lucide-react';

const DRAWER_TABS = [
  { id: 'duration', label: 'Süre', icon: Timer },
  { id: 'ambient', label: 'Ses & Ortam', icon: Music },
  { id: 'appearance', label: 'Görünüm', icon: Palette },
];

const MODE_INFO = {
  question: {
    label: 'Soru Bazlı',
    icon: '🎯',
    desc: 'Süre, hedef soru sayısı × soru başına dakikadan hesaplanır.',
  },
  pomodoro: {
    label: 'Pomodoro',
    icon: '🍅',
    desc: 'Odak ve mola sürelerini aşağıdan seçebilirsin.',
  },
  stopwatch: {
    label: 'Kronometre',
    icon: '⏱️',
    desc: 'Süre sınırsız — sayaç ileri sayar.',
  },
};

const POMODORO_PROFILES = [
  { id: 'classic', name: 'Klasik', detail: '25 / 5 dk', focus: 25, rest: 5, icon: '🍅' },
  { id: 'deep', name: 'Derin Odak', detail: '50 / 10 dk', focus: 50, rest: 10, icon: '🧠' },
  { id: 'sprint', name: 'Kısa Sprint', detail: '15 / 3 dk', focus: 15, rest: 3, icon: '⚡' },
  { id: 'marathon', name: 'Uzun Seans', detail: '90 / 15 dk', focus: 90, rest: 15, icon: '🏔️' },
];

const formatNum = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
};

function DurationControl({
  icon,
  label,
  hint,
  value,
  unit = 'dk',
  min,
  max,
  step,
  presets,
  onChange,
  tone = 'violet',
}) {
  const numericValue = Number(value);
  const displayValue = formatNum(numericValue);

  return (
    <section className={`focus-set-card focus-dur-control focus-dur-control--${tone}`}>
      <div className="focus-dur-control-head">
        <div className="focus-settings-label">
          {icon}
          <span>{label}</span>
        </div>
        <span className="focus-dur-value">
          {displayValue} <small>{unit}</small>
        </span>
      </div>
      {hint && <p className="focus-settings-hint">{hint}</p>}

      <div className="focus-dur-presets">
        {presets.map((p) => {
          const isActive = Math.abs(numericValue - p) < 0.001;
          return (
            <button
              key={p}
              type="button"
              className={`focus-dur-preset ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onChange?.(p)}
            >
              {formatNum(p)} {unit}
            </button>
          );
        })}
      </div>

      <div className="focus-dur-adjust">
        <button
          type="button"
          className="focus-dur-step-btn"
          onClick={() => onChange?.(Math.max(min, numericValue - step))}
          disabled={numericValue <= min}
          aria-label={`${label} azalt`}
        >
          <Minus size={15} />
        </button>
        <input
          type="range"
          className="focus-dur-slider"
          min={min}
          max={max}
          step={step}
          value={Math.min(max, Math.max(min, numericValue))}
          onChange={(e) => onChange?.(Number(e.target.value))}
          aria-label={`${label} (${unit})`}
        />
        <button
          type="button"
          className="focus-dur-step-btn"
          onClick={() => onChange?.(Math.min(max, numericValue + step))}
          disabled={numericValue >= max}
          aria-label={`${label} artır`}
        >
          <Plus size={15} />
        </button>
      </div>
    </section>
  );
}

export default React.memo(function StudySettingsDrawer({
  show,
  onClose,
  activeTab = 'duration',
  onTabChange,
  themes = [],
  activeTheme,
  setActiveTheme,
  isFullscreen,
  toggleFullscreen,
  wakeLockActive,
  questionChimeEnabled,
  setQuestionChimeEnabled,
  pauseLimitMode,
  setPauseLimitMode,
  // Süre ayarları
  activeStudyMode = 'question',
  onChangeStudyMode,
  focusMinutes = 25,
  breakMinutes = 5,
  onChangeFocusMinutes,
  onChangeBreakMinutes,
  targetGoalCount = 12,
  minutesPerQuestion = 2,
  onChangeTargetGoal,
  onChangeMinutesPerQuestion,
  focusBudgetMinutes = 25,
  activeBudgetMinutes = 25,
  focusSegment = 'focus',
  isTimerRunning = false,
  onResetDurations,
  // Ses & ortam
  environments = [],
  sounds = [],
  activeEnvId,
  onSelectEnv,
  activeSoundId,
  onSelectSound,
  isSoundPlaying = false,
  isSoundMuted = false,
  onToggleSoundPower,
  soundVolume = 50,
  onVolumeChange,
}) {
  const closeBtnRef = useRef(null);
  const panelRef = useRef(null);

  // Escape ile kapat, Tab ile panel içinde odak tuzağı; açılışta aktif sekmeye odaklan
  useEffect(() => {
    if (!show) return undefined;
    const focusFrame = requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector('.focus-set-tab.is-active') || closeBtnRef.current;
      target?.focus({ preventScroll: true });
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const root = panelRef.current;
      if (!root) return;
      const focusables = [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]')].filter(
        (el) =>
          !el.disabled &&
          el.tabIndex >= 0 &&
          (el.offsetParent !== null || el.getClientRects().length > 0)
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !root.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !root.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, onClose]);

  if (!show) return null;

  const safeTab = DRAWER_TABS.some((t) => t.id === activeTab) ? activeTab : 'duration';
  const isBreak = focusSegment === 'break';
  const modeInfo = MODE_INFO[activeStudyMode] || MODE_INFO.question;
  const activeEnv = environments.find((e) => e.id === activeEnvId);
  const activeSound = sounds.find((s) => s.id === activeSoundId);
  const soundOutputOn = Boolean(isSoundPlaying && !isSoundMuted);

  const handleTabKeyDown = (e, index) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const next = DRAWER_TABS[(index + dir + DRAWER_TABS.length) % DRAWER_TABS.length];
    onTabChange?.(next.id);
    requestAnimationFrame(() => {
      document.getElementById(`focus-set-tab-${next.id}`)?.focus();
    });
  };

  const breakControl = (
    <DurationControl
      icon={<span aria-hidden="true">☕</span>}
      label="Mola Süresi"
      hint="Mola dilimine geçtiğinde sayaç bu süreyle başlar."
      value={breakMinutes}
      unit="dk"
      min={1}
      max={30}
      step={1}
      presets={[5, 10, 15]}
      onChange={onChangeBreakMinutes}
      tone="emerald"
    />
  );

  return (
    <>
      <div className="focus-drawer-overlay" onClick={onClose} />

      <aside
        ref={panelRef}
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
              <div className="focus-drawer-title">Çalışma Ayarları</div>
              <div className="focus-drawer-subtitle">Süre, ses ve ortam tercihleri</div>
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

        {/* Ayar Bölümleri */}
        <div className="focus-set-tabbar" role="tablist" aria-label="Ayar bölümleri">
          {DRAWER_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = safeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`focus-set-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`focus-set-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                className={`focus-set-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => onTabChange?.(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="focus-drawer-body focus-settings-body"
          id={`focus-set-panel-${safeTab}`}
          role="tabpanel"
          aria-labelledby={`focus-set-tab-${safeTab}`}
        >
          {/* ══════════════ 1. SÜRE AYARLARI ══════════════ */}
          {safeTab === 'duration' && (
            <>
              <section className={`focus-dur-hero ${isBreak ? 'is-break' : ''}`}>
                <div className="focus-dur-hero-top">
                  <span className="focus-dur-hero-kicker">
                    {isBreak ? 'Mola Dilimi' : 'Odak Dilimi'}
                  </span>
                  <span className="focus-dur-hero-badge">
                    {modeInfo.icon} {modeInfo.label}
                  </span>
                </div>
                <div className="focus-dur-hero-value">
                  {activeStudyMode === 'stopwatch' ? 'Kronometre' : `${activeBudgetMinutes} dk`}
                </div>
                <div className="focus-dur-hero-sub">
                  {activeStudyMode === 'stopwatch'
                    ? `Sınırsız süre · Mola ${breakMinutes} dk`
                    : isBreak
                      ? `Mola ${breakMinutes} dk · Odak ${focusBudgetMinutes} dk`
                      : `Odak ${focusBudgetMinutes} dk · Mola ${breakMinutes} dk`}
                </div>
                {isTimerRunning && (
                  <div className="focus-dur-hero-note">
                    Sayaç çalışıyor — yeni süreler sıfırladığında veya dilim değiştiğinde uygulanır.
                  </div>
                )}
              </section>

              <section className="focus-settings-section">
                <div className="focus-settings-label">
                  <Zap size={13} />
                  <span>Sayaç Modu</span>
                </div>
                <div className="focus-dur-mode-grid" role="group" aria-label="Sayaç modu">
                  {Object.entries(MODE_INFO).map(([id, info]) => {
                    const isSelected = activeStudyMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={isSelected}
                        className={`focus-dur-mode-btn ${isSelected ? 'is-active' : ''}`}
                        onClick={() => onChangeStudyMode?.(id)}
                      >
                        <span className="focus-dur-mode-icon" aria-hidden="true">
                          {info.icon}
                        </span>
                        <span className="focus-dur-mode-label">{info.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="focus-settings-hint">{modeInfo.desc}</p>
              </section>

              {activeStudyMode === 'pomodoro' && (
                <>
                  <section className="focus-settings-section">
                    <div className="focus-settings-label">
                      <Sparkles size={13} />
                      <span>Hazır Profiller</span>
                    </div>
                    <div className="focus-dur-profile-grid">
                      {POMODORO_PROFILES.map((profile) => {
                        const isActive =
                          focusMinutes === profile.focus && breakMinutes === profile.rest;
                        return (
                          <button
                            key={profile.id}
                            type="button"
                            aria-pressed={isActive}
                            className={`focus-dur-profile ${isActive ? 'is-active' : ''}`}
                            onClick={() => {
                              onChangeFocusMinutes?.(profile.focus);
                              onChangeBreakMinutes?.(profile.rest);
                            }}
                          >
                            <span className="focus-dur-profile-icon" aria-hidden="true">
                              {profile.icon}
                            </span>
                            <span className="focus-dur-profile-text">
                              <span className="focus-dur-profile-name">{profile.name}</span>
                              <span className="focus-dur-profile-detail">{profile.detail}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <DurationControl
                    icon={<span aria-hidden="true">🎯</span>}
                    label="Odak Süresi"
                    hint="Pomodoro odak diliminin uzunluğu."
                    value={focusMinutes}
                    unit="dk"
                    min={5}
                    max={120}
                    step={5}
                    presets={[15, 25, 45, 60, 90]}
                    onChange={onChangeFocusMinutes}
                    tone="violet"
                  />

                  {breakControl}
                </>
              )}

              {activeStudyMode === 'question' && (
                <>
                  <div className="focus-dur-formula" role="status">
                    <span className="focus-dur-formula-part">
                      <strong>{formatNum(targetGoalCount)}</strong> soru
                    </span>
                    <span className="focus-dur-formula-op" aria-hidden="true">
                      ×
                    </span>
                    <span className="focus-dur-formula-part">
                      <strong>{formatNum(minutesPerQuestion)}</strong> dk
                    </span>
                    <span className="focus-dur-formula-op" aria-hidden="true">
                      =
                    </span>
                    <span className="focus-dur-formula-total">
                      {focusBudgetMinutes} dk odak
                    </span>
                  </div>

                  <DurationControl
                    icon={<span aria-hidden="true">📝</span>}
                    label="Hedef Soru Sayısı"
                    hint="Bu seansta çözmeyi hedeflediğin soru sayısı."
                    value={targetGoalCount}
                    unit="soru"
                    min={5}
                    max={50}
                    step={1}
                    presets={[10, 12, 15, 20, 30]}
                    onChange={onChangeTargetGoal}
                    tone="violet"
                  />

                  <DurationControl
                    icon={<span aria-hidden="true">⏱️</span>}
                    label="Soru Başına Süre"
                    hint="Toplam odak süresi = hedef soru × soru başına süre."
                    value={minutesPerQuestion}
                    unit="dk"
                    min={0.5}
                    max={5}
                    step={0.25}
                    presets={[1, 1.5, 2, 2.5, 3]}
                    onChange={onChangeMinutesPerQuestion}
                    tone="violet"
                  />

                  {breakControl}
                </>
              )}

              {activeStudyMode === 'stopwatch' && (
                <>
                  <div className="focus-set-card focus-dur-stopwatch-note">
                    <span className="focus-dur-stopwatch-icon" aria-hidden="true">
                      ⏱️
                    </span>
                    <div>
                      <div className="focus-dur-stopwatch-title">Sınırsız Kronometre</div>
                      <p className="focus-settings-hint">
                        Kronometre modunda süre sınırsızdır; sayaç ileri sayar. Mola dilimi için
                        yine de bir mola süresi belirleyebilirsin.
                      </p>
                    </div>
                  </div>
                  {breakControl}
                </>
              )}

              <div className="focus-set-reset-row">
                <span className="focus-settings-hint">
                  Değişiklikler otomatik kaydedilir.
                </span>
                {onResetDurations && (
                  <button type="button" className="focus-set-reset-btn" onClick={onResetDurations}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Varsayılanlar</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* ══════════════ 2. SES & ORTAM ══════════════ */}
          {safeTab === 'ambient' && (
            <>
              <section className="focus-settings-section">
                <div className="focus-settings-label">
                  <Monitor size={13} />
                  <span>Ortam Sahnesi</span>
                  <span className="focus-settings-hint-inline">
                    {activeEnv?.turkishName || activeEnv?.name || ''}
                  </span>
                </div>
                <div className="focus-set-env-grid">
                  {environments.map((env) => {
                    const isActive = activeEnvId === env.id;
                    return (
                      <button
                        key={env.id}
                        type="button"
                        className={`focus-set-env-card ${isActive ? 'is-active' : ''}`}
                        onClick={() => onSelectEnv?.(env)}
                        aria-pressed={isActive}
                        title={env.turkishName || env.name}
                        style={{
                          backgroundImage: `url(${env.image})`,
                          backgroundColor: env.accent ? `${env.accent}22` : '#1e1b4b',
                        }}
                      >
                        <span className="focus-set-env-shade" aria-hidden="true" />
                        <span className="focus-set-env-icon" aria-hidden="true">
                          {env.icon}
                        </span>
                        <span className="focus-set-env-name">
                          {env.turkishName || env.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="focus-settings-section">
                <div className="focus-settings-label">
                  <Music size={13} />
                  <span>Ortam Sesi</span>
                </div>

                <div className="focus-set-sound-player">
                  <button
                    type="button"
                    className={`focus-set-power-btn ${soundOutputOn ? 'is-on' : ''}`}
                    onClick={onToggleSoundPower}
                    aria-pressed={Boolean(isSoundPlaying)}
                    aria-label={isSoundPlaying ? 'Ortam sesini durdur' : 'Ortam sesini başlat'}
                    title={isSoundPlaying ? 'Ortam sesini durdur' : 'Ortam sesini başlat'}
                  >
                    {isSoundPlaying ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <div className="focus-set-sound-info">
                    <div className="focus-set-sound-name">
                      <span aria-hidden="true">{activeSound?.icon}</span>{' '}
                      {activeSound?.name || 'Ortam Sesi'}
                    </div>
                    <div className="focus-set-sound-status">
                      {soundOutputOn
                        ? 'Çalıyor'
                        : isSoundMuted
                          ? 'Sessize alındı'
                          : 'Kapalı'}
                    </div>
                  </div>
                  <span className="focus-set-sound-pct">
                    {soundOutputOn ? `${soundVolume}%` : 'Kapalı'}
                  </span>
                </div>

                <div className="focus-set-volume-row">
                  <VolumeX size={15} aria-hidden="true" />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={soundOutputOn ? soundVolume : 0}
                    onChange={onVolumeChange}
                    className="focus-dur-slider"
                    aria-label="Ortam sesi seviyesi"
                  />
                  <Volume2 size={15} aria-hidden="true" />
                </div>

                <div className="focus-set-sound-grid" role="listbox" aria-label="Ortam sesleri">
                  {sounds.map((sound) => {
                    const isActive = activeSoundId === sound.id;
                    return (
                      <button
                        key={sound.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={`focus-set-sound-card ${isActive ? 'is-active' : ''}`}
                        onClick={() => onSelectSound?.(sound)}
                      >
                        <span className="focus-set-sound-icon" aria-hidden="true">
                          {sound.icon}
                        </span>
                        <span className="focus-set-sound-text">
                          <span className="focus-set-sound-title">{sound.name}</span>
                          {sound.desc && (
                            <span className="focus-set-sound-desc">{sound.desc}</span>
                          )}
                        </span>
                        {isActive && <Check size={15} className="focus-set-check" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </section>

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
                  <span className="focus-settings-state">
                    {questionChimeEnabled ? 'Açık' : 'Kapalı'}
                  </span>
                </button>
              </section>
            </>
          )}

          {/* ══════════════ 3. GÖRÜNÜM ══════════════ */}
          {safeTab === 'appearance' && (
            <>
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
                  <span>
                    {wakeLockActive ? 'Ekran açık kalma kilidi aktif' : 'Ekran kilidi devre dışı'}
                  </span>
                </div>
              </section>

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
                    { id: '1', label: 'Sert (1 Kez)' },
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
            </>
          )}
        </div>
      </aside>
    </>
  );
});

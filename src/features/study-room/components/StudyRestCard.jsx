import React from 'react';
import { ArrowRight, Headphones, Volume2, VolumeX, CheckCircle2 } from 'lucide-react';

const REST_TIPS = [
  { icon: '🎧', text: 'Müzik dinle' },
  { icon: '💧', text: 'Su iç' },
  { icon: '👀', text: 'Gözlerini dinlendir' },
  { icon: '🤸', text: 'Biraz esne' },
];

export default React.memo(function StudyRestCard({
  breakDone = false,
  isSoundPlaying = false,
  isSoundMuted = false,
  activeSoundName = '',
  onToggleSound,
  onReturnToFocus,
}) {
  if (breakDone) {
    return (
      <section className="focus-rest-card is-done" aria-label="Mola bitti">
        <div className="focus-rest-done-head">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>Mola bitti! Hazırsan devam edebilirsin.</span>
        </div>
        <button type="button" className="focus-rest-return-btn" onClick={onReturnToFocus}>
          <span>Odaklanmaya Dön</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    );
  }

  const soundOn = isSoundPlaying && !isSoundMuted;

  return (
    <section className="focus-rest-card" aria-label="Dinlenme zamanı">
      <div className="focus-rest-head">
        <span className="focus-rest-icon" aria-hidden="true">
          <Headphones size={16} />
        </span>
        <div>
          <div className="focus-rest-title">Dinlenme zamanı</div>
          <div className="focus-rest-sub">
            Bu süre senin. Ekrandan uzaklaş, rahatla ve enerjini topla.
          </div>
        </div>
      </div>

      <div className="focus-rest-tips">
        {REST_TIPS.map((tip) => (
          <span className="focus-rest-tip" key={tip.text}>
            <span aria-hidden="true">{tip.icon}</span>
            {tip.text}
          </span>
        ))}
      </div>

      <button
        type="button"
        className={`focus-rest-sound-btn${soundOn ? ' is-on' : ''}`}
        onClick={onToggleSound}
        aria-pressed={soundOn}
      >
        {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
        <span>
          {soundOn
            ? `${activeSoundName || 'Ortam sesi'} çalıyor — kapat`
            : `${activeSoundName || 'Ortam sesi'} aç`}
        </span>
      </button>
    </section>
  );
});

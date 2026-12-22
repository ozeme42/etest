import React, { useState } from 'react';
import { Plus, RotateCcw, Target, Trash2 } from 'lucide-react';
import { SUBJECTS } from '../../coaching-file/domain/coachingSelectors';
import './CounterGoalsCard.css';

const PERIOD_OPTIONS = ['Günlük', 'Haftalık', 'Aylık', 'Özel'];
const UNIT_OPTIONS = ['Soru', 'Saat', 'Sayfa', 'Test'];

const PERIOD_TONE = {
  Günlük: 'is-rose',
  Haftalık: 'is-indigo',
  Aylık: 'is-violet',
  Özel: 'is-amber'
};

const PERIOD_BAR_TONE = {
  Günlük: 'is-rose',
  Haftalık: 'is-indigo',
  Aylık: 'is-violet',
  Özel: 'is-amber'
};

function getSteps(unit) {
  if (unit === 'Saat') return [0.5, 1, 2];
  if (unit === 'Test') return [1, 2, 5];
  return [10, 20, 50];
}

/**
 * Canlı sayısal sayaçlar (Soru / Saat / Sayfa / Test).
 * Hedef merkezindeki tek yönetim noktası; koçluk dosyasındaki sayaçların devamı.
 */
export default function CounterGoalsCard({
  counterGoals = [],
  onAdd,
  onProgress,
  onReset,
  onDelete
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    period: 'Günlük',
    subject: 'Genel',
    unit: 'Soru',
    target: 50,
    title: ''
  });
  const [deltas, setDeltas] = useState({});

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const target = Number(form.target);
    if (!target || target < 1) return;
    onAdd?.({ ...form, target });
    setForm((prev) => ({ ...prev, title: '' }));
    setFormOpen(false);
  };

  return (
    <section className="gp-counter-card" aria-label="Canlı sayısal sayaçlar">
      <div className="gp-counter-head">
        <div className="gp-counter-head-main">
          <span className="gp-counter-head-ico" aria-hidden="true">
            <Target className="h-4 w-4" />
          </span>
          <div className="gp-counter-head-text">
            <h3 className="gp-card-title">Canlı Sayaçlar</h3>
            <p className="gp-card-sub">Soru, saat ve sayfa sayaçlarını buradan yönet</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          aria-expanded={formOpen}
          className="gp-btn gp-counter-add-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{formOpen ? 'Kapat' : 'Sayaç ekle'}</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="gp-counter-form">
          <div className="gp-counter-form-grid">
            <label className="gp-counter-field">
              <span>Periyot</span>
              <select value={form.period} onChange={(e) => updateField('period', e.target.value)}>
                {PERIOD_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="gp-counter-field">
              <span>Ders</span>
              <select value={form.subject} onChange={(e) => updateField('subject', e.target.value)}>
                <option value="Genel">Genel</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="gp-counter-field">
              <span>Birim</span>
              <select value={form.unit} onChange={(e) => updateField('unit', e.target.value)}>
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <label className="gp-counter-field">
              <span>Hedef Miktar</span>
              <input
                type="number"
                min="1"
                value={form.target}
                onChange={(e) => updateField('target', e.target.value)}
                aria-label="Hedef miktar"
              />
            </label>
            <label className="gp-counter-field gp-counter-field-wide">
              <span>Başlık (isteğe bağlı)</span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Örn: Haftalık matematik soru maratonu"
              />
            </label>
          </div>
          <div className="gp-counter-form-actions">
            <button type="submit" className="gp-btn gp-counter-submit-btn">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Sayaç oluştur</span>
            </button>
          </div>
        </form>
      )}

      {counterGoals.length === 0 ? (
        <div className="gp-counter-empty">
          <p>Henüz canlı sayacın yok. Soru, saat veya sayfa takip etmek için bir sayaç oluşturabilirsin.</p>
        </div>
      ) : (
        <div className="gp-counter-list">
          {counterGoals.map((cg) => {
            const unit = cg.unit || 'Soru';
            const target = Math.max(1, Number(cg.target) || 1);
            const current = Number(cg.current) || 0;
            const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
            const done = current >= target;
            const steps = getSteps(unit);
            const deltaVal = deltas[cg.id] ?? '';

            const submitCustom = (e) => {
              e.preventDefault();
              const amount = Number(deltaVal);
              if (!(amount > 0)) return;
              onProgress?.(unit, amount, cg.type, cg.subject);
              setDeltas((prev) => ({ ...prev, [cg.id]: '' }));
            };

            return (
              <article
                key={cg.id}
                className={`gp-counter-item ${done ? 'is-done' : ''}`}
                aria-label={`${cg.title || 'Sayaç'} sayacı`}
              >
                <div className="gp-counter-item-head">
                  <div className="gp-counter-item-main">
                    <div className="gp-counter-tags">
                      <span className={`gp-pill ${PERIOD_TONE[cg.type] || 'is-indigo'}`}>
                        {cg.type || 'Günlük'}
                      </span>
                      <span className="gp-pill">{cg.subject || 'Genel'}</span>
                    </div>
                    <h4 className="gp-counter-title">{cg.title || `${cg.type || 'Günlük'} ${unit}`}</h4>
                  </div>
                  <div className="gp-counter-icon-actions">
                    <button
                      type="button"
                      onClick={() => onReset?.(cg.id)}
                      className="gp-counter-icon-btn"
                      title="Sıfırla"
                      aria-label={`${cg.title || 'Sayaç'} sayacını sıfırla`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete?.(cg.id)}
                      className="gp-counter-icon-btn is-danger"
                      title="Sil"
                      aria-label={`${cg.title || 'Sayaç'} sayacını sil`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="gp-counter-value-row">
                  <strong>
                    {current} <em>/ {target} {unit}</em>
                  </strong>
                  {done && <span className="gp-pill is-emerald">Hedef tamam</span>}
                </div>

                <div className="gp-counter-bar" aria-hidden="true">
                  <span
                    className={done ? 'is-done' : PERIOD_BAR_TONE[cg.type] || 'is-indigo'}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="gp-counter-actions-row">
                  {steps.map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => onProgress?.(unit, step, cg.type, cg.subject)}
                      className="gp-counter-step-btn"
                    >
                      +{step}
                    </button>
                  ))}
                  <form onSubmit={submitCustom} className="gp-counter-custom">
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={deltaVal}
                      onChange={(e) =>
                        setDeltas((prev) => ({ ...prev, [cg.id]: e.target.value }))
                      }
                      placeholder="+"
                      aria-label="Eklenecek miktar"
                    />
                    <button type="submit">Ekle</button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

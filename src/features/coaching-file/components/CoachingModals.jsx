import React from 'react';
import { X } from 'lucide-react';
import { getDaysInCurrentMonth } from '../domain/coachingSelectors';
import { inputCls, labelCls } from './CoachingPrimitives';

const MOCK_SUBJECTS = [
  'Türkçe',
  'Matematik',
  'Fen Bilimleri',
  'İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü',
];

export function ManualMockExamModal({
  isOpen,
  onClose,
  manualMock,
  setManualMock,
  updateManualMockSubject,
  onSubmit,
}) {
  if (!isOpen) return null;

  return (
    <div className="mcf-modal-backdrop" role="presentation">
      <div
        className="mcf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcf-mock-modal-title"
      >
        <div className="mcf-modal-head">
          <div className="mcf-modal-copy">
            <h3 id="mcf-mock-modal-title">📊 Fiziksel Deneme Sonucu Ekle</h3>
            <p>
              Kitapçık üzerinden çözdüğün denemenin D/Y/B değerlerini gir, netlerin otomatik
              hesaplansın.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="mcf-icon-btn is-sm"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mcf-modal-form">
          <div className="mcf-form-grid is-3">
            <div className="mcf-field mcf-span-2">
              <label className={labelCls}>Deneme Adı / Yayın</label>
              <input
                required
                className={inputCls}
                value={manualMock.title}
                onChange={(e) => setManualMock((p) => ({ ...p, title: e.target.value }))}
                placeholder="Örn: Özdebir LGS Türkiye Geneli 3"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Tarih</label>
              <input
                type="date"
                className={inputCls}
                value={manualMock.examDate}
                onChange={(e) => setManualMock((p) => ({ ...p, examDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="mcf-mock-table">
            <div className="mcf-mock-row is-head" aria-hidden="true">
              <div>Ders</div>
              <div>Doğru</div>
              <div>Yanlış</div>
              <div>Boş</div>
              <div>Net</div>
            </div>

            {MOCK_SUBJECTS.map((subj) => {
              const vals = manualMock.subjects?.[subj] || { d: '', y: '', b: '' };
              const net = (Number(vals.d || 0) - Number(vals.y || 0) / 3).toFixed(2);
              return (
                <div key={subj} className="mcf-mock-row">
                  <div className="mcf-mock-subject">{subj}</div>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="0"
                    aria-label={`${subj} doğru`}
                    value={vals.d}
                    onChange={(e) => updateManualMockSubject(subj, 'd', e.target.value)}
                    className="mcf-mock-input is-emerald"
                  />
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="0"
                    aria-label={`${subj} yanlış`}
                    value={vals.y}
                    onChange={(e) => updateManualMockSubject(subj, 'y', e.target.value)}
                    className="mcf-mock-input is-rose"
                  />
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="0"
                    aria-label={`${subj} boş`}
                    value={vals.b}
                    onChange={(e) => updateManualMockSubject(subj, 'b', e.target.value)}
                    className="mcf-mock-input is-slate"
                  />
                  <div className="mcf-mock-net">{net}</div>
                </div>
              );
            })}
          </div>

          <div className="mcf-modal-actions">
            <button type="button" onClick={onClose} className="mcf-btn is-soft">
              Vazgeç
            </button>
            <button type="submit" className="mcf-btn is-primary">
              Deneme Sonucunu Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function HabitMonthlyModal({ habit, onClose, onToggleDate }) {
  if (!habit) return null;
  const { monthName, offset, dates } = getDaysInCurrentMonth();
  const history = habit.history || {};

  return (
    <div className="mcf-modal-backdrop" role="presentation">
      <div
        className="mcf-modal is-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcf-habit-modal-title"
      >
        <div className="mcf-modal-head">
          <div className="mcf-modal-title-row">
            <span className="mcf-habit-emoji" aria-hidden="true">
              {habit.emoji || '📚'}
            </span>
            <div className="mcf-modal-copy">
              <h3 id="mcf-habit-modal-title">{habit.name}</h3>
              <p className="mcf-habit-month">{monthName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="mcf-icon-btn is-sm"
          >
            <X size={17} />
          </button>
        </div>

        <div className="mcf-cal-weekdays" aria-hidden="true">
          {['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="mcf-cal-grid">
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`empty_${i}`} className="mcf-cal-empty" />
          ))}
          {dates.map(({ dayNum, dateStr }) => {
            const done = Boolean(history[dateStr]);
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onToggleDate(habit.id, dateStr)}
                aria-pressed={done}
                aria-label={`${dateStr} tarihini işaretle`}
                className={`mcf-cal-day ${done ? 'is-done' : ''}`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

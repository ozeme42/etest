import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Flame,
  Plus,
  Repeat2,
  Target,
  X,
  XCircle,
  Zap
} from 'lucide-react';
import { showToast } from '../../../components/ui/Toast';
import './StudentQuickSheets.css';

const QUICK_TYPES = [
  { id: 'soru', label: 'Soru çöz', icon: Target },
  { id: 'tekrar', label: 'Konu tekrarı', icon: Repeat2 },
  { id: 'okuma', label: 'Kitap oku', icon: BookOpen },
  { id: 'rutin', label: 'Rutin', icon: Flame }
];

const QUICK_DAYS = [
  { key: 'Pzt', label: 'Pazartesi' },
  { key: 'Sal', label: 'Salı' },
  { key: 'Çrş', label: 'Çarşamba' },
  { key: 'Prş', label: 'Perşembe' },
  { key: 'Cum', label: 'Cuma' },
  { key: 'Cts', label: 'Cumartesi' },
  { key: 'Paz', label: 'Pazar' }
];

const DEFAULT_SUBJECTS = [
  'Matematik',
  'Türkçe',
  'Fen Bilimleri',
  'Sosyal Bilgiler',
  'İngilizce',
  'Din Kültürü'
];

const DURATION_CHIPS = ['20 dk', '30 dk', '45 dk'];
const QUESTION_CHIPS = ['10', '15', '20', '30'];
const PAGE_CHIPS = ['10 Sayfa', '20 Sayfa', '30 Sayfa'];

const getLocalYMD = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const makeId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Hızlı Ekle — 3 adımlı görev sihirbazına girmeden kısa yoldan
 * plana soru, tekrar, okuma veya günlük rutin ekler.
 */
export default function QuickAddSheet({
  onClose,
  onAddTask,
  onOpenDetailed,
  defaultDayKey = 'Pzt',
  todayDayKey = 'Pzt',
  subjects = []
}) {
  const [type, setType] = useState('soru');
  const [subject, setSubject] = useState('Matematik');
  const [detail, setDetail] = useState('');
  const [routineText, setRoutineText] = useState('');
  const [hours, setHours] = useState('30 dk');
  const [questionCount, setQuestionCount] = useState('20');
  const [pageCount, setPageCount] = useState('20 Sayfa');
  const [reminderTime, setReminderTime] = useState('');
  const [dayKey, setDayKey] = useState(() => {
    const initial = defaultDayKey || todayDayKey || 'Pzt';
    return QUICK_DAYS.some((d) => d.key === initial) ? initial : 'Pzt';
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [onClose]);

  const subjectOptions = useMemo(() => {
    const extra = (subjects || [])
      .map((name) => String(name || '').trim())
      .filter((name) => name && name !== 'Kitap Okuma' && !DEFAULT_SUBJECTS.includes(name));
    return [...DEFAULT_SUBJECTS, ...Array.from(new Set(extra))];
  }, [subjects]);

  const isRoutine = type === 'rutin';
  const isReading = type === 'okuma';

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (nextType === 'okuma') {
      setSubject('Kitap Okuma');
    } else if (nextType === 'rutin') {
      // Rutinde ders seçimi yok.
    } else if (!subject || subject === 'Kitap Okuma') {
      setSubject('Matematik');
    }
  };

  const canSubmit = isRoutine
    ? routineText.trim().length > 0
    : isReading || subject.trim().length > 0;

  const buildItem = () => {
    const reminder = reminderTime.trim() || '';

    if (isRoutine) {
      const cleanText = routineText.trim();
      if (!cleanText) return null;
      return {
        id: makeId('d'),
        taskType: 'rutin',
        isDailyHabit: true,
        isRoutine: true,
        text: cleanText,
        title: cleanText,
        topic: cleanText,
        category: 'Genel',
        subject: 'Rutin',
        targetDays: QUICK_DAYS.map((d) => d.key),
        startDate: '',
        endDate: '',
        reminderTime: reminder,
        repeatType: 'daily',
        isRecurring: true,
        isDaily: true
      };
    }

    const cleanSubject = isReading ? 'Kitap Okuma' : subject.trim();
    if (!cleanSubject) return null;

    const extra = detail.trim();
    let resolvedTopic = `${cleanSubject} ${type === 'tekrar' ? 'Tekrarı' : 'Çalışması'}`;
    if (isReading) {
      resolvedTopic = extra
        ? `${extra}${pageCount ? ` · ${pageCount}` : ''}`
        : pageCount || 'Kitap Okuma';
    } else if (extra) {
      resolvedTopic = extra;
    }

    return {
      id: makeId('id'),
      taskType: type,
      subject: cleanSubject,
      unit: '',
      testName: '',
      topic: resolvedTopic,
      hours,
      questionCount: isReading ? '' : questionCount,
      pageCount: isReading ? pageCount : '',
      pageRange: '',
      bookName: isReading ? extra : '',
      bookTitle: isReading ? extra : '',
      bookId: null,
      readingBookId: null,
      testId: null,
      bookTestId: null,
      note: '',
      startTime: '',
      endTime: '',
      reminderTime: reminder,
      isRecurring: true,
      repeatType: 'weekly',
      isDaily: false,
      repeatEndDate: null,
      createdYMD: getLocalYMD(),
      done: false
    };
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const item = buildItem();
    if (!item) return;
    setSubmitting(true);
    try {
      await onAddTask?.(item, dayKey);
      const dayLabel = QUICK_DAYS.find((d) => d.key === dayKey)?.label || 'Bugün';
      showToast(
        isRoutine ? 'Rutin planına eklendi' : `${dayLabel} planına görev eklendi`,
        'success'
      );
      onClose();
    } catch {
      showToast('Görev eklenemedi, tekrar dene', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetailKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  const titleId = 'shqs-quick-add-title';

  return createPortal(
    <div className="shqs-overlay" role="presentation" onClick={onClose}>
      <div
        className="shqs-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shqs-grab" aria-hidden="true">
          <span />
        </div>

        <header className="shqs-head">
          <div className="shqs-head-main">
            <span className="shqs-head-ico" aria-hidden="true">
              <Zap />
            </span>
            <div>
              <h3 id={titleId}>Hızlı Ekle</h3>
              <p>Birkaç dokunuşla planına ekle</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="shqs-close" aria-label="Kapat">
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="shqs-body">
          <div className="shqs-section">
            <span className="shqs-label">Ne yapmak istiyorsun?</span>
            <div className="shqs-typegrid" role="group" aria-label="Görev türü">
              {QUICK_TYPES.map((item) => {
                const Icon = item.icon;
                const active = type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTypeChange(item.id)}
                    className={`shqs-type${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                  >
                    <Icon aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isRoutine ? (
            <div className="shqs-section">
              <label className="shqs-label" htmlFor="shqa-routine">
                Rutin adı
              </label>
              <input
                id="shqa-routine"
                type="text"
                className="shqs-input"
                value={routineText}
                onChange={(e) => setRoutineText(e.target.value)}
                onKeyDown={handleDetailKeyDown}
                placeholder="Örn. 20 paragraf çöz, 15 dk kelime tekrarı"
                maxLength={80}
                autoFocus
              />
            </div>
          ) : (
            <>
              {!isReading && (
                <div className="shqs-section">
                  <span className="shqs-label">Ders</span>
                  <div className="shqs-chips is-scroll" role="group" aria-label="Ders seçimi">
                    {subjectOptions.map((name) => {
                      const active = subject === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSubject(name)}
                          className={`shqs-chip${active ? ' is-active' : ''}`}
                          aria-pressed={active}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="shqs-section">
                <label className="shqs-label" htmlFor="shqa-detail">
                  {isReading ? 'Kitap adı' : 'Konu / not'}
                  <em>isteğe bağlı</em>
                </label>
                <input
                  id="shqa-detail"
                  type="text"
                  className="shqs-input"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  onKeyDown={handleDetailKeyDown}
                  placeholder={
                    isReading
                      ? 'Örn. Küçük Prens'
                      : type === 'tekrar'
                        ? 'Örn. Üslü sayılar tekrarı'
                        : 'Örn. Problemler testi'
                  }
                  maxLength={80}
                />
              </div>

              <div className="shqs-grid2">
                <div className="shqs-section">
                  <span className="shqs-label">Süre</span>
                  <div className="shqs-chips" role="group" aria-label="Çalışma süresi">
                    {DURATION_CHIPS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setHours(value)}
                        className={`shqs-chip${hours === value ? ' is-active' : ''}`}
                        aria-pressed={hours === value}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="shqs-section">
                  <span className="shqs-label">{isReading ? 'Sayfa' : 'Hedef'}</span>
                  <div className="shqs-chips" role="group" aria-label={isReading ? 'Sayfa hedefi' : 'Soru hedefi'}>
                    {(isReading ? PAGE_CHIPS : QUESTION_CHIPS).map((value) => {
                      const current = isReading ? pageCount : questionCount;
                      const active = current === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => (isReading ? setPageCount(value) : setQuestionCount(value))}
                          className={`shqs-chip${active ? ' is-active' : ''}`}
                          aria-pressed={active}
                        >
                          {isReading ? value : `${value} soru`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="shqs-grid2">
            <div className="shqs-section">
              <label className="shqs-label" htmlFor="shqa-day">
                Gün
              </label>
              {isRoutine ? (
                <div
                  className="shqs-input"
                  style={{ display: 'flex', alignItems: 'center', fontWeight: 700 }}
                >
                  Her gün
                </div>
              ) : (
                <select
                  id="shqa-day"
                  className="shqs-input shqs-select"
                  value={dayKey}
                  onChange={(e) => setDayKey(e.target.value)}
                >
                  {QUICK_DAYS.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                      {d.key === todayDayKey ? ' (Bugün)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="shqs-section">
              <label className="shqs-label" htmlFor="shqa-reminder">
                Hatırlatıcı
                <em>isteğe bağlı</em>
              </label>
              <div className="shqs-time-row">
                <input
                  id="shqa-reminder"
                  type="time"
                  className="shqs-input"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                />
                {reminderTime && (
                  <button
                    type="button"
                    className="shqs-time-clear"
                    onClick={() => setReminderTime('')}
                    aria-label="Hatırlatıcı saatini kaldır"
                    title="Kaldır"
                  >
                    <XCircle aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="shqs-hint">
            {isRoutine
              ? 'Rutinler her gün görev listende görünür. Saat seçersen zamanı gelince hatırlatılır.'
              : 'Görev seçtiğin günün planına eklenir. Saat seçersen zamanı gelince hatırlatılır.'}
          </p>
        </div>

        <footer className="shqs-foot">
          <button
            type="button"
            className="shqs-ghost"
            onClick={() => onOpenDetailed?.(type)}
          >
            Detaylı ekle
          </button>
          <button
            type="button"
            className="shqs-primary"
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
          >
            <Plus aria-hidden="true" />
            <span>{isRoutine ? 'Rutin ekle' : 'Planıma ekle'}</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

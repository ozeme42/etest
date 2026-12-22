import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, BellOff, Clock, Info, X } from 'lucide-react';
import { showToast } from '../../../components/ui/Toast';
import { isNativeMobileApp } from '../../../services/nativeMobileService';
import {
  WEEKLY_REPORT_REMINDER_TIME,
  describeReminderSchedule,
  formatReminderTime
} from '../../../utils/studyReminder';
import './StudentQuickSheets.css';

/**
 * Çalışma Hatırlatıcısı — günlük hatırlatma saatini açar/kapatır.
 * Bildirim izni yalnızca kullanıcı Kaydet'e bastığında istenir.
 */
export default function StudyReminderSheet({
  settings,
  permission = 'default',
  onSave,
  onClose
}) {
  const [enabled, setEnabled] = useState(Boolean(settings?.enabled));
  const [time, setTime] = useState(() =>
    formatReminderTime(settings?.hour ?? 20, settings?.minute ?? 0)
  );
  const [weeklyReportEnabled, setWeeklyReportEnabled] = useState(
    Boolean(settings?.weeklyReportEnabled)
  );
  const [reviewReminderEnabled, setReviewReminderEnabled] = useState(
    Boolean(settings?.reviewReminderEnabled)
  );
  const [saving, setSaving] = useState(false);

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

  const parseTime = () => {
    const [h, m] = String(time || '20:00')
      .split(':')
      .map((n) => Number(n));
    return {
      hour: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 20,
      minute: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0
    };
  };

  const { hour, minute } = parseTime();
  const schedulePreview = describeReminderSchedule({ enabled, hour, minute });
  const nativeApp = isNativeMobileApp();
  const weeklyTimeLabel = formatReminderTime(
    WEEKLY_REPORT_REMINDER_TIME.hour,
    WEEKLY_REPORT_REMINDER_TIME.minute
  );
  const anyEnabled = enabled || weeklyReportEnabled || reviewReminderEnabled;
  const onlyDaily = enabled && !weeklyReportEnabled && !reviewReminderEnabled;
  const previewParts = [];
  if (enabled) previewParts.push(`Her gün ${formatReminderTime(hour, minute)}`);
  if (weeklyReportEnabled) previewParts.push('Pazar karnesi');
  if (reviewReminderEnabled) previewParts.push('Tekrar zamanı');
  const previewTitle = enabled
    ? `Sonraki hatırlatma: ${schedulePreview}`
    : weeklyReportEnabled
      ? `Pazar karnesi: Her Pazar ${weeklyTimeLabel}`
      : reviewReminderEnabled
        ? 'Tekrar zamanı hatırlatıcısı açık'
        : 'Hatırlatıcı şu an kapalı';
  const previewDetail = anyEnabled
    ? `${previewParts.join(' · ')}${nativeApp ? '' : ' · izin yalnız kaydettiğinde istenir'}`
    : 'Açtığında seçtiğin hatırlatıcılar etkinleştirilir';

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await onSave?.({
        enabled,
        hour,
        minute,
        weeklyReportEnabled,
        reviewReminderEnabled
      });
      const effectivePermission = result?.permission ?? permission;
      if (!anyEnabled) {
        showToast('Hatırlatıcılar kapatıldı', 'info');
      } else if (nativeApp) {
        showToast(
          onlyDaily
            ? `Her gün ${formatReminderTime(hour, minute)} için bildirim planlandı`
            : 'Hatırlatıcılar planlandı',
          'success'
        );
      } else if (effectivePermission === 'granted') {
        showToast(
          onlyDaily
            ? `Her gün ${formatReminderTime(hour, minute)} için hatırlatıcı açıldı`
            : 'Hatırlatıcılar açıldı',
          'success'
        );
      } else if (effectivePermission === 'denied') {
        showToast(
          'Bildirim izni kapalı. Uygulama açıkken ekranda yine de hatırlatılır.',
          'info'
        );
      } else if (effectivePermission === 'unsupported') {
        showToast(
          'Bu cihazda bildirim yok. Uygulama açıkken ekranda hatırlatılır.',
          'info'
        );
      } else {
        showToast(
          onlyDaily
            ? `Hatırlatıcı kaydedildi. Uygulama açıkken ${formatReminderTime(hour, minute)}’da hatırlatılır.`
            : 'Hatırlatıcılar kaydedildi. Uygulama açıkken ekranda hatırlatılır.',
          'info'
        );
      }
      onClose();
    } catch {
      showToast('Hatırlatıcı kaydedilemedi, tekrar dene', 'error');
    } finally {
      setSaving(false);
    }
  };

  let statusTone = 'ok';
  let statusText = 'Seçtiğin hatırlatıcılar için bildirim ve uygulama içi hatırlatma gösterilir.';
  if (!nativeApp) {
    if (permission === 'denied') {
      statusTone = 'warn';
      statusText =
        'Bildirim izni kapalı. Uygulama açıkken ekranda hatırlatma gösterilir; istersen tarayıcı ayarlarından izin açabilirsin.';
    } else if (permission === 'unsupported') {
      statusTone = 'warn';
      statusText =
        'Bu tarayıcı bildirimleri desteklemiyor. Uygulama açıkken ekranda hatırlatma gösterilir.';
    } else if (permission !== 'granted') {
      statusTone = 'info';
      statusText =
        'Kaydettiğinde bildirim izni istenir. İzin vermezsen uygulama açıkken hatırlatılır.';
    }
  }

  const titleId = 'shqs-study-reminder-title';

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
            <span className="shqs-head-ico is-amber" aria-hidden="true">
              <Bell />
            </span>
            <div>
              <h3 id={titleId}>Çalışma Hatırlatıcısı</h3>
              <p>Günlük çalışma, pazar karnesi ve tekrar zamanı hatırlatıcıları</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="shqs-close" aria-label="Kapat">
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="shqs-body">
          <div className="shqs-switch-row">
            <div className="shqs-switch-copy">
              <strong>Günlük hatırlatıcı</strong>
              <span>Küçük bir çalışma adımı için gün içinde nazik bir hatırlatma.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Günlük çalışma hatırlatıcısını aç veya kapat"
              className="shqs-switch"
              onClick={() => setEnabled((prev) => !prev)}
            />
          </div>

          <div className="shqs-section">
            <label className="shqs-label" htmlFor="shrem-time">
              <span>Hatırlatma saati</span>
              <em>{enabled ? 'Her gün' : 'Kapalı'}</em>
            </label>
            <input
              id="shrem-time"
              type="time"
              className="shqs-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              disabled={!enabled}
              style={!enabled ? { opacity: 0.55 } : undefined}
            />
          </div>

          <div className="shqs-section">
            <div className="shqs-label">
              <span>Ek hatırlatıcılar</span>
              <em>
                {weeklyReportEnabled || reviewReminderEnabled
                  ? `${Number(weeklyReportEnabled) + Number(reviewReminderEnabled)} açık`
                  : 'Kapalı'}
              </em>
            </div>
            <div className="shqs-switch-row">
              <div className="shqs-switch-copy">
                <strong>Pazar karnesi</strong>
                <span>
                  Her Pazar {weeklyTimeLabel}’da haftalık gelişim karnen hazır olduğunda
                  hatırlatır.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={weeklyReportEnabled}
                aria-label="Pazar karnesi hatırlatıcısını aç veya kapat"
                className="shqs-switch"
                onClick={() => setWeeklyReportEnabled((prev) => !prev)}
              />
            </div>
            <div className="shqs-switch-row">
              <div className="shqs-switch-copy">
                <strong>Tekrar zamanı</strong>
                <span>
                  Aralıklı tekrar zamanı gelen soru olduğunda gün içinde bir kez hatırlatır.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reviewReminderEnabled}
                aria-label="Tekrar zamanı hatırlatıcısını aç veya kapat"
                className="shqs-switch"
                onClick={() => setReviewReminderEnabled((prev) => !prev)}
              />
            </div>
          </div>

          <div className="shqs-preview">
            {anyEnabled ? <Clock aria-hidden="true" /> : <BellOff aria-hidden="true" />}
            <div>
              <strong>{previewTitle}</strong>
              <span>{previewDetail}</span>
            </div>
          </div>

          {anyEnabled && (
            <div className={`shqs-note${statusTone === 'warn' ? ' is-warn' : statusTone === 'ok' ? ' is-ok' : ''}`}>
              <Info aria-hidden="true" />
              <span>{statusText}</span>
            </div>
          )}
        </div>

        <footer className="shqs-foot">
          <button type="button" className="shqs-ghost" onClick={onClose}>
            Vazgeç
          </button>
          <button type="button" className="shqs-primary" onClick={handleSave} disabled={saving}>
            <Bell aria-hidden="true" />
            <span>Kaydet</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

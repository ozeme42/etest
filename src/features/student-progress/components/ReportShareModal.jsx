import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  GraduationCap,
  Share2,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  X
} from 'lucide-react';
import { showToast } from '../../../components/ui/Toast';
import { formatStudyMinutes } from '../../../utils/studySessionStats';
import {
  buildReportShareData,
  copyTextToClipboard,
  downloadReportTextFile,
  shareReportData
} from '../domain/reportShare';

const KPI_TILES = [
  { key: 'questions', label: 'Çözülen soru', icon: Target, tone: 'indigo' },
  { key: 'time', label: 'Çalışma süresi', icon: Timer, tone: 'emerald' },
  { key: 'active', label: 'Aktif gün', icon: Flame, tone: 'amber' },
  { key: 'accuracy', label: 'Doğruluk', icon: TrendingUp, tone: 'sky' },
  { key: 'plan', label: 'Plan uyumu', icon: CheckCircle2, tone: 'violet' },
  { key: 'exam', label: 'Deneme neti', icon: GraduationCap, tone: 'rose' }
];

export default function ReportShareModal({ report, studentName = '', onClose }) {
  const [busy, setBusy] = useState('');
  const shareData = useMemo(
    () => buildReportShareData(report, { studentName }),
    [report, studentName]
  );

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

  if (!report) return null;

  const metrics = report.metrics || {};
  const planAdherence = report.planAdherence || null;
  const planPct = metrics.planPct ?? null;
  const planHasDue = Boolean(planAdherence && planAdherence.dueTotal > 0);
  const topRec = report.recommendations?.[0] || null;
  const cleanName = String(studentName || '').trim();

  const tileValue = (key) => {
    switch (key) {
      case 'questions':
        return `${metrics.questions ?? 0} soru`;
      case 'time':
        return formatStudyMinutes(metrics.studyMinutes ?? 0);
      case 'active':
        return `${metrics.activeDays ?? 0}/${report.elapsedDays || 7} gün`;
      case 'accuracy':
        return metrics.accuracyPct != null ? `%${metrics.accuracyPct}` : 'Yeterli veri yok';
      case 'plan':
        return planPct != null ? `%${planPct}` : planHasDue ? 'Yeterli veri yok' : '—';
      case 'exam':
        return metrics.examNetAvg != null ? `${metrics.examNetAvg} net` : '—';
      default:
        return '—';
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy('share');
    const result = await shareReportData(shareData);
    setBusy('');
    if (result === 'shared') {
      showToast('Rapor paylaşım menüsüne hazırlandı', 'success');
    } else if (result === 'copied') {
      showToast('Rapor panoya kopyalandı', 'success');
    } else if (result === 'failed') {
      showToast('Rapor paylaşılamadı, tekrar dene', 'error');
    }
  };

  const handleCopy = async () => {
    if (busy) return;
    setBusy('copy');
    const ok = await copyTextToClipboard(shareData.text);
    setBusy('');
    showToast(
      ok ? 'Rapor panoya kopyalandı' : 'Rapor kopyalanamadı, tekrar dene',
      ok ? 'success' : 'error'
    );
  };

  const handleDownload = () => {
    const ok = downloadReportTextFile(shareData.filename, shareData.text);
    showToast(
      ok ? 'Rapor indirildi' : 'Rapor indirilemedi, tekrar dene',
      ok ? 'success' : 'error'
    );
  };

  const titleId = 'spg-share-title';

  return createPortal(
    <div className="spg-share-overlay" role="presentation" onClick={onClose}>
      <div
        className="spg-share-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="spg-share-grab" aria-hidden="true">
          <span />
        </div>

        <header className="spg-share-head">
          <div className="spg-share-head-main">
            <span className="spg-share-head-ico" aria-hidden="true">
              <CalendarRange />
            </span>
            <div>
              <h3 id={titleId}>Haftalık Karneni Paylaş</h3>
              <p>
                {report.range?.label}
                {report.isCurrentWeek ? ' · Bu hafta' : ' · Arşiv'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="spg-share-close"
            aria-label="Kapat"
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="spg-share-body">
          <div className="spg-share-card">
            <div className="spg-share-card-top">
              <div>
                <span className="spg-share-eyebrow">Haftalık Gelişim Karnesi</span>
                <strong className="spg-share-name">{cleanName || 'Öğrenci'}</strong>
                <span className="spg-share-range">{report.range?.label}</span>
              </div>
              <span className="spg-share-badge" aria-hidden="true">
                <Sparkles />
              </span>
            </div>

            <div className="spg-share-kpis">
              {KPI_TILES.map((tile) => {
                const Icon = tile.icon;
                const value = tileValue(tile.key);
                return (
                  <div key={tile.key} className={`spg-share-kpi is-${tile.tone}`}>
                    <span className="spg-share-kpi-ico" aria-hidden="true">
                      <Icon />
                    </span>
                    <strong className={value === 'Yeterli veri yok' ? 'is-nodata' : undefined}>
                      {value}
                    </strong>
                    <em>{tile.label}</em>
                  </div>
                );
              })}
            </div>

            {(metrics.readingPages > 0 || (metrics.mistakesFixed ?? 0) > 0) && (
              <div className="spg-share-extra">
                {metrics.readingPages > 0 && (
                  <span>
                    <BookOpen aria-hidden="true" />
                    {metrics.readingPages} sayfa okuma
                  </span>
                )}
                {(metrics.mistakesFixed ?? 0) > 0 && (
                  <span>
                    <Clock aria-hidden="true" />
                    {metrics.mistakesFixed} hata tekrar doğru
                  </span>
                )}
              </div>
            )}

            {topRec && (
              <div className="spg-share-rec">
                <span aria-hidden="true">💡</span>
                <div>
                  <strong>{topRec.title}</strong>
                  <p>{topRec.text}</p>
                </div>
              </div>
            )}
          </div>

          <details className="spg-share-preview">
            <summary>Paylaşılacak metni önizle</summary>
            <pre className="spg-share-pre">{shareData.text}</pre>
          </details>
        </div>

        <footer className="spg-share-foot">
          <button
            type="button"
            className="spg-share-btn is-primary"
            onClick={handleShare}
            disabled={Boolean(busy)}
          >
            <Share2 aria-hidden="true" />
            <span>{busy === 'share' ? 'Hazırlanıyor...' : 'Paylaş'}</span>
          </button>
          <button
            type="button"
            className="spg-share-btn"
            onClick={handleCopy}
            disabled={Boolean(busy)}
          >
            <Copy aria-hidden="true" />
            <span>Kopyala</span>
          </button>
          <button
            type="button"
            className="spg-share-btn"
            onClick={handleDownload}
            disabled={Boolean(busy)}
          >
            <Download aria-hidden="true" />
            <span>İndir</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

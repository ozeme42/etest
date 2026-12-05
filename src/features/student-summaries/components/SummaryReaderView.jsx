import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Printer,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import SummaryHtmlViewer from '../../../components/summary/SummaryHtmlViewer';

export default function SummaryReaderView({
  activeReadingTarget,
  currentGrade,
  currentSubject,
  activeUnitTheme,
  activeSubjectTheme,
  currentSummary,
  isCurrentTargetRead,
  fontSize,
  setFontSize,
  isPageFullscreen,
  togglePageFullscreen,
  prevItem,
  nextItem,
  onBackToCatalog,
  onToggleCurrentRead,
  onSelectTarget,
  onNavigateExams,
}) {
  return (
    <div className={`ssp-reader${isPageFullscreen ? ' is-fullscreen' : ''}`}>
      <header className="ssp-reader-bar no-print">
        <div className="ssp-reader-bar-inner">
          <div className="ssp-reader-bar-left">
            <button type="button" className="ssp-reader-back-btn" onClick={onBackToCatalog}>
              <ArrowLeft size={15} />
              <span>Konu Listesi</span>
            </button>
            <div className="ssp-reader-breadcrumbs">
              <span>{currentGrade?.name}</span>
              <ChevronRight size={11} className="ssp-crumb-sep" />
              <span className="ssp-crumb-subject">{currentSubject?.name}</span>
              <ChevronRight size={11} className="ssp-crumb-sep" />
              <span
                className="ssp-crumb-unit"
                style={{ color: activeUnitTheme.color, fontWeight: 800 }}
              >
                {activeReadingTarget.unitName}
              </span>
              {activeReadingTarget.type === 'topic' && (
                <>
                  <ChevronRight size={11} className="ssp-crumb-sep" />
                  <span className="ssp-crumb-active">{activeReadingTarget.name}</span>
                </>
              )}
            </div>
          </div>

          <div className="ssp-reader-bar-right">
            <button
              type="button"
              className={`ssp-bar-btn${isCurrentTargetRead ? ' read-active' : ''}`}
              onClick={onToggleCurrentRead}
            >
              <CheckCircle2 size={14} />
              <span className="btn-label">{isCurrentTargetRead ? 'Okundu' : 'Okudum'}</span>
            </button>
            <button
              type="button"
              className={`ssp-bar-btn fullscreen-btn${isPageFullscreen ? ' is-active' : ''}`}
              onClick={togglePageFullscreen}
              title={isPageFullscreen ? 'Tam Ekrandan Çık (Esc)' : 'Tam Ekran Yap'}
            >
              {isPageFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span className="btn-label">{isPageFullscreen ? 'Küçült' : 'Tam Ekran'}</span>
            </button>
            <div className="ssp-font-box">
              <button
                type="button"
                className="ssp-font-btn"
                onClick={() => setFontSize((p) => Math.max(13, p - 1))}
              >
                <ZoomOut size={12} /> A-
              </button>
              <span className="ssp-font-val">{fontSize}px</span>
              <button
                type="button"
                className="ssp-font-btn"
                onClick={() => setFontSize((p) => Math.min(24, p + 1))}
              >
                <ZoomIn size={12} /> A+
              </button>
            </div>
            <button type="button" className="ssp-bar-btn" onClick={() => window.print()}>
              <Printer size={14} />
              <span className="btn-label">Yazdır</span>
            </button>
          </div>
        </div>
      </header>

      <div className="ssp-reader-layout">
        <div className="ssp-reader-main">
          <article className="ssp-article-card ssp-anim">
            <div
              className="ssp-article-hero"
              style={{ borderLeft: `5px solid ${activeUnitTheme.color}` }}
            >
              <div className="ssp-article-meta">
                <span
                  className="ssp-article-type-badge"
                  style={{
                    background: activeUnitTheme.bg,
                    color: activeUnitTheme.color,
                    borderColor: activeUnitTheme.border,
                  }}
                >
                  {activeReadingTarget.type === 'unit'
                    ? 'ÜNİTE GENEL ÖZETİ'
                    : 'KONU ANLATIMI ve ÖZET'}
                </span>
                {isCurrentTargetRead && (
                  <span className="ssp-article-read-badge">
                    <CheckCircle2 size={11} /> Okundu
                  </span>
                )}
                {currentSummary?.updatedAt && (
                  <span className="ssp-article-updated">
                    Güncellendi: {new Date(currentSummary.updatedAt).toLocaleDateString('tr-TR')}
                  </span>
                )}
              </div>
              <h1 className="ssp-article-title">{activeReadingTarget.name}</h1>
            </div>

            <div className="ssp-article-content">
              <SummaryHtmlViewer
                htmlContent={currentSummary ? currentSummary.contentHtml || '' : ''}
                fontSize={fontSize}
                title={activeReadingTarget.name}
                targetType={activeReadingTarget.type}
                emptyMessage="Bu konu için henüz özet veya ders notu eklenmemiş. Çok yakında öğretmeniniz tarafından eklenecektir."
                isRead={isCurrentTargetRead}
                onToggleRead={onToggleCurrentRead}
                showControls={true}
              />
            </div>
          </article>

          <div className="ssp-cta-card no-print">
            <div className="ssp-cta-left">
              <div className="ssp-cta-emoji">{activeSubjectTheme.icon}</div>
              <div className="ssp-cta-text">
                <h4>Konuyu Pekiştir ve Test Çöz</h4>
                <p>
                  {isCurrentTargetRead
                    ? 'Harika! Bu konunun özetini okudun. Şimdi soru bankasında ilgili soruları çöz.'
                    : 'Özeti tamamladıktan sonra Okudum butonuna tıklayabilir, ilgili soruları çözebilirsin.'}
                </p>
              </div>
            </div>
            <div className="ssp-cta-actions">
              <button
                type="button"
                className={`ssp-cta-read-btn${isCurrentTargetRead ? ' read' : ''}`}
                onClick={onToggleCurrentRead}
              >
                <CheckCircle2 size={15} />
                <span>{isCurrentTargetRead ? 'Okundu' : 'Okudum Olarak İşaretle'}</span>
              </button>
              <button type="button" className="ssp-cta-go-btn" onClick={onNavigateExams}>
                <span>Testlere Git</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="ssp-pagination no-print">
            {prevItem ? (
              <button
                type="button"
                className="ssp-nav-btn"
                onClick={() => onSelectTarget(prevItem)}
              >
                <ChevronLeft size={18} />
                <div className="ssp-nav-text">
                  <span className="ssp-nav-sub">Önceki Konu</span>
                  <span className="ssp-nav-label">{prevItem.name}</span>
                </div>
              </button>
            ) : (
              <div />
            )}
            {nextItem ? (
              <button
                type="button"
                className="ssp-nav-btn next"
                onClick={() => onSelectTarget(nextItem)}
              >
                <div className="ssp-nav-text">
                  <span className="ssp-nav-sub">Sonraki Konu</span>
                  <span className="ssp-nav-label">{nextItem.name}</span>
                </div>
                <ChevronRight size={18} />
              </button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { AlertTriangle, Tags, Sparkles } from 'lucide-react';

/**
 * Mistake reason analysis tab view for StudentBooksPage.
 */
export default function BooksMistakeView({ mistakeStats = {} }) {
  const [showList, setShowList] = useState(false);
  const {
    sortedReasons = [],
    totalWrongAndBlank = 0,
    totalClassified = 0,
    unclassifiedCount = 0,
    topReason,
    questionsList = []
  } = mistakeStats;

  const summaryCards = [
    {
      key: 'total',
      label: 'Toplam Yanlış & Boş',
      value: totalWrongAndBlank,
      sub: 'Kitap testlerindeki toplam',
      Icon: AlertTriangle,
      tone: 'is-rose'
    },
    {
      key: 'classified',
      label: 'Etiketlenen Hata',
      value: totalClassified,
      sub: `${unclassifiedCount} etiketlenmemiş soru`,
      Icon: Tags,
      tone: 'is-indigo'
    },
    {
      key: 'top',
      label: 'En Sık Hata Nedeni',
      value: topReason ? `${topReason.count} Soru` : '—',
      sub: topReason ? topReason.key : 'Henüz analiz verisi yok',
      Icon: Sparkles,
      tone: 'is-amber'
    }
  ];

  return (
    <div className="sb-mistake-wrap">
      <div className="sb-mistake-summary" aria-label="Hata analizi özeti">
        {summaryCards.map(({ key, label, value, sub, Icon, tone }) => (
          <div key={key} className="sb-msum">
            <span className={`sb-stat-ico ${tone}`} aria-hidden="true">
              <Icon size={17} />
            </span>
            <div className="sb-msum-body">
              <strong className="sb-msum-val">{value}</strong>
              <span className="sb-msum-label">{label}</span>
              <span className="sb-msum-sub">{sub}</span>
            </div>
          </div>
        ))}
      </div>

      {sortedReasons.length > 0 && (
        <div className="sb-reasons" aria-label="Hata nedeni dağılımı">
          {sortedReasons.map((r) => {
            const pct = totalClassified > 0 ? Math.round((r.count / totalClassified) * 100) : 0;
            return (
              <div key={r.key} className="sb-reason">
                <div className="sb-reason-top">
                  <span className="sb-reason-name">{r.key}</span>
                  <strong className="sb-reason-val">{r.count}</strong>
                </div>
                <div className={`sb-reason-bar is-${r.tone || 'indigo'}`}>
                  <span style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
                </div>
                <span className="sb-reason-pct">%{pct} pay</span>
              </div>
            );
          })}
        </div>
      )}

      {questionsList.length === 0 ? (
        <div className="sb-empty">
          <span className="sb-empty-emoji" aria-hidden="true">🧠</span>
          <h3 className="sb-empty-title">Henüz sınıflandırılmış hata nedeni yok</h3>
          <p className="sb-empty-sub">
            Yanlış Defterim veya test inceleme ekranında yanlışlarının nedenini seçtiğinde analiz burada oluşur.
          </p>
        </div>
      ) : (
        <div className="sb-qlist-card">
          <div className="sb-qlist-head">
            <h3 className="sb-qlist-title">Sınıflandırılan Sorular ({questionsList.length})</h3>
            <button
              type="button"
              onClick={() => setShowList((prev) => !prev)}
              aria-expanded={showList}
              className="sb-qlist-toggle"
            >
              {showList ? 'Gizle' : 'Listeyi Göster'}
            </button>
          </div>

          {showList && (
            <div className="sb-qlist">
              {questionsList.slice(0, 20).map((item) => (
                <div key={item.id} className="sb-qitem">
                  <div className="sb-qitem-main">
                    <p className="sb-qitem-title">
                      {item.bookTitle} · Soru {item.qNo}
                    </p>
                    <p className="sb-qitem-sub">{item.subject}</p>
                  </div>
                  <span className="sb-qitem-tag">{item.reason}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

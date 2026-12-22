import { formatStudyMinutes } from '../../../utils/studySessionStats';

function dimensionValueText(dim) {
  if (!dim) return '—';
  if (dim.score == null && dim.value == null) {
    return dim.insufficient ? 'Yeterli veri yok' : 'veri yok';
  }
  switch (dim.key) {
    case 'questions':
      return `${dim.value}/${dim.target} soru`;
    case 'time':
      return `${dim.value}/${dim.target} dk`;
    case 'accuracy':
      return dim.value != null
        ? `%${dim.value}`
        : dim.insufficient
          ? 'Yeterli veri yok'
          : 'veri yok';
    case 'exam':
      if (dim.value != null) {
        return dim.insufficient
          ? `${dim.value} net · doğruluk için yeterli veri yok`
          : `${dim.value} net`;
      }
      return dim.insufficient ? 'Yeterli veri yok' : 'veri yok';
    case 'persistence':
      if (!(dim.target > 0)) return 'veri yok';
      return dim.insufficient
        ? `${dim.value}/${dim.target} tekrar doğru · yeterli veri yok`
        : `${dim.value}/${dim.target} tekrar doğru`;
    case 'rhythm':
      return `${dim.value}/${dim.target} gün`;
    case 'plan':
      if (dim.value != null && dim.target != null) {
        return dim.insufficient
          ? `${dim.value}/${dim.target} görev · yeterli veri yok`
          : `${dim.value}/${dim.target} görev`;
      }
      return dim.insufficient ? 'Yeterli veri yok' : 'veri yok';
    default:
      return dim.value != null ? String(dim.value) : '—';
  }
}

/**
 * Haftalık gelişim raporunu WhatsApp / mesaj gibi yerlerde paylaşılabilir
 * düz metne dönüştürür.
 */
export function buildReportShareText(report, { studentName = '' } = {}) {
  if (!report) return '';
  const metrics = report.metrics || {};
  const dimensions = Array.isArray(report.dimensions) ? report.dimensions : [];
  const recommendations = Array.isArray(report.recommendations) ? report.recommendations : [];
  const planAdherence = report.planAdherence || null;
  const cleanName = String(studentName || '').trim();
  const period = [
    cleanName,
    report.range?.label || '',
    report.isCurrentWeek ? 'Bu hafta' : 'Arşiv'
  ]
    .filter(Boolean)
    .join(' · ');

  const lines = ['📊 Haftalık Gelişim Karnem'];
  if (period) lines.push(period);
  lines.push('');
  lines.push('✨ Öne çıkanlar');
  lines.push(`• Çözülen soru: ${metrics.questions ?? 0} soru`);
  lines.push(`• Çalışma süresi: ${formatStudyMinutes(metrics.studyMinutes ?? 0)}`);
  lines.push(`• Aktif gün: ${metrics.activeDays ?? 0}/${report.elapsedDays || 7} gün`);
  lines.push(
    `• Doğruluk: ${metrics.accuracyPct != null ? `%${metrics.accuracyPct}` : 'Yeterli veri yok'}`
  );
  if (metrics.examNetAvg != null) {
    lines.push(`• Deneme neti: ${metrics.examNetAvg} net ort.`);
  }
  lines.push(`• Okuma: ${metrics.readingPages ?? 0} sayfa`);
  if ((metrics.mistakesFixed ?? 0) > 0 || (metrics.mistakesRepeated ?? 0) > 0) {
    lines.push(
      `• Hata tekrarı: ${metrics.mistakesFixed ?? 0} doğru · ${metrics.mistakesRepeated ?? 0} tekrar yanlış`
    );
  }

  if (dimensions.length > 0) {
    lines.push('');
    lines.push('🧭 Gelişim Pusulası');
    dimensions.forEach((dim) => {
      if (!dim) return;
      const score = dim.score != null ? ` (%${Math.round(Number(dim.score) || 0)})` : '';
      lines.push(`• ${dim.label || dim.key}: ${dimensionValueText(dim)}${score}`);
    });
  }

  if (planAdherence && planAdherence.hasPlan && (planAdherence.overdue || 0) > 0) {
    lines.push('');
    lines.push(`⏳ ${planAdherence.overdue} plan görevi gecikmede.`);
  }

  if (recommendations[0]) {
    lines.push('');
    lines.push('💡 Bu haftanın önerisi');
    lines.push(recommendations[0].title || '');
    if (recommendations[0].text) lines.push(recommendations[0].text);
  }

  lines.push('');
  lines.push('— E-Test · Haftalık Gelişim Karnesi');
  return lines.join('\n');
}

export function buildReportShareData(report, { studentName = '' } = {}) {
  const text = buildReportShareText(report, { studentName });
  const start = String(report?.range?.startYMD || '').trim();
  const safeStart = start || new Date().toISOString().slice(0, 10);
  return {
    title: `Haftalık Gelişim Karnesi${report?.range?.label ? ` · ${report.range.label}` : ''}`,
    text,
    filename: `gelisim-karnesi-${safeStart}.txt`
  };
}

export async function copyTextToClipboard(text) {
  const value = String(text || '');
  if (!value) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Web Share API varsa yerel paylaşım menüsünü açar; yoksa panoya kopyalar.
 * Dönüş: 'shared' | 'copied' | 'cancelled' | 'failed'
 */
export async function shareReportData({ title, text }) {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      // Fall back to copy if sharing failed for another reason.
    }
  }
  const copied = await copyTextToClipboard(text);
  return copied ? 'copied' : 'failed';
}

export function downloadReportTextFile(filename, text) {
  try {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename || 'gelisim-karnesi.txt';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

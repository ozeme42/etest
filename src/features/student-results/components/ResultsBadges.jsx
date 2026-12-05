import React from 'react';

export function ScoreBadge({
  score,
  net,
  type,
  isPendingEval,
  isPendingApproval,
  isRejected,
  size = 'md'
}) {
  const pad = size === 'sm' ? 'px-2 py-0.5 text-xs' : size === 'lg' ? 'px-3 py-1 text-lg' : 'px-2.5 py-1 text-sm';

  if (isPendingApproval) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-xl font-extrabold border bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 whitespace-nowrap ${pad}`}
      >
        ⏳ Onay Bekliyor
      </span>
    );
  }
  if (isRejected) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-xl font-extrabold border bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 whitespace-nowrap ${pad}`}
      >
        ❌ Reddedildi
      </span>
    );
  }
  if (isPendingEval) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-xl font-extrabold border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 whitespace-nowrap ${pad}`}
      >
        ⏳ Not Bekliyor
      </span>
    );
  }

  const numScore = Number(score || 0);
  const colorClass =
    numScore >= 80
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : numScore >= 60
      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30';

  const displayVal =
    type === 'physicalExam' && net !== undefined && net !== null ? `${net} Net` : `%${numScore}`;

  return (
    <span
      className={`inline-block rounded-xl font-extrabold border whitespace-nowrap ${colorClass} ${pad}`}
    >
      {displayVal}
    </span>
  );
}

export function StatusTag({ accuracy }) {
  if (accuracy >= 80) {
    return (
      <span className="inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 whitespace-nowrap">
        🏆 Güçlü
      </span>
    );
  }
  if (accuracy >= 60) {
    return (
      <span className="inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 whitespace-nowrap">
        📈 Gelişiyor
      </span>
    );
  }
  return (
    <span className="inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold border bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 whitespace-nowrap">
      ⚠️ Kritik
    </span>
  );
}

export function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload || {};
  return (
    <div className="bg-[var(--color-surface)] text-[var(--color-text)] px-3.5 py-2.5 rounded-xl shadow-xl border border-[var(--color-border)] min-w-[160px]">
      <div className="font-extrabold text-xs text-indigo-600 dark:text-indigo-400 mb-1">
        {d.title || d.ders || label}
      </div>
      {payload.map((p, i) => (
        <div
          key={i}
          className="text-xs text-[var(--color-text-muted)] flex justify-between gap-3 mt-0.5"
        >
          <span className="font-bold" style={{ color: p.color }}>
            {p.name}
          </span>
          <span className="font-extrabold text-[var(--color-text)]">
            {typeof p.value === 'number' && p.name?.includes('%') ? `%${p.value}` : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CustomSubjectTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload || {};
  const scoreVal =
    data['Başarı %'] !== undefined
      ? data['Başarı %']
      : data.value !== undefined
      ? data.value
      : data.accuracy !== undefined
      ? data.accuracy
      : data.avgScore;
  const correctVal =
    data.Doğru !== undefined
      ? data.Doğru
      : data.correctQ !== undefined
      ? data.correctQ
      : data.totalCorrect;
  const wrongVal =
    data.Yanlış !== undefined
      ? data.Yanlış
      : data.wrongQ !== undefined
      ? data.wrongQ
      : data.totalWrong;
  const blankVal =
    data.Boş !== undefined
      ? data.Boş
      : data.blankQ !== undefined
      ? data.blankQ
      : data.totalBlank;

  const title =
    data.fullSubject ||
    data.fullName ||
    data.name ||
    data.displayName ||
    data.subject ||
    'Ders';

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3 text-[var(--color-text)] shadow-xl text-xs min-w-[165px]">
      <div className="font-extrabold text-indigo-600 dark:text-indigo-400 mb-1.5 text-sm">
        {title}
      </div>
      {scoreVal !== undefined && !Number.isNaN(scoreVal) && (
        <div className="flex justify-between gap-3 mb-1">
          <span className="text-[var(--color-text-muted)]">Başarı Oranı:</span>
          <span
            className={`font-extrabold ${
              scoreVal >= 70
                ? 'text-emerald-500'
                : scoreVal >= 50
                ? 'text-amber-500'
                : 'text-rose-500'
            }`}
          >
            %{scoreVal}
          </span>
        </div>
      )}
      {correctVal !== undefined && (
        <div className="flex justify-between gap-3 text-emerald-600 dark:text-emerald-400 font-extrabold">
          <span>Doğru:</span>
          <span>{correctVal}</span>
        </div>
      )}
      {wrongVal !== undefined && (
        <div className="flex justify-between gap-3 text-rose-600 dark:text-rose-400 font-extrabold">
          <span>Yanlış:</span>
          <span>{wrongVal}</span>
        </div>
      )}
      {blankVal !== undefined && (
        <div className="flex justify-between gap-3 text-[var(--color-text-muted)] font-extrabold">
          <span>Boş:</span>
          <span>{blankVal}</span>
        </div>
      )}
      {data.count !== undefined && (
        <div className="flex justify-between gap-3 mt-1.5 pt-1.5 border-t border-dashed border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)]">
          <span>Çözülen Test:</span>
          <span className="font-extrabold">{data.count} Test</span>
        </div>
      )}
    </div>
  );
}

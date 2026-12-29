import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Crown,
  Map as MapIcon,
  Search,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { useCoaching } from '../../../context/CoachingContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useUser } from '../../../context/UserContext';
import { toUUID, dbGetTopicMatrixConfig } from '../../../services/supabaseService';
import {
  buildTopicMatrix,
  loadTopicMatrixConfigLocal,
  saveTopicMatrixConfigLocal
} from '../../topic-matrix/domain/topicMatrixSelectors';

const LEVEL_STYLES = {
  mastered: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  developing: 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  weak: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-300',
  starting: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300'
};

const LEVEL_BAR = {
  mastered: 'bg-emerald-500',
  developing: 'bg-amber-400',
  weak: 'bg-rose-500',
  starting: 'bg-sky-400'
};

const STATUS_FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'weak', label: 'Eksik (<%60)' },
  { key: 'developing', label: 'Gelişiyor' },
  { key: 'mastered', label: 'İyi (≥%85)' },
  { key: 'starting', label: 'Başlangıç' }
];

/**
 * Gelişim sekmesinin alt bölümü:
 * - Ders bazlı kartlar (tıklanınca konuları filtreler)
 * - Eksik konular & İyi olunan konular yan yana
 * - Filtrelenebilir ve aranabilir konu bazlı liste -> tek tık Haritada Aç
 */
export default function SubjectTopicInsights({ student, onNavigate }) {
  const { coachingProfiles = [] } = useCoaching() || {};
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};
  const { users = [] } = useUser() || {};

  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());
  const [selectedSubjectCanon, setSelectedSubjectCanon] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let alive = true;
    dbGetTopicMatrixConfig().then((remote) => {
      if (alive && remote) setMatrixConfig(saveTopicMatrixConfigLocal(remote));
    });
    return () => { alive = false; };
  }, []);

  const activeProfile = useMemo(() => {
    if (!student) return null;
    const sId = String(student.id);
    const sUuid = toUUID(sId);
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.student_id || '');
        return pSid === sId || (sUuid && toUUID(pSid) === sUuid);
      }) || null
    );
  }, [coachingProfiles, student]);

  const matrix = useMemo(() => {
    if (!student) return null;
    return buildTopicMatrix({
      student,
      coachingProfile: activeProfile,
      books,
      bookTests,
      submissions,
      users,
      matrixConfig
    });
  }, [student, activeProfile, books, bookTests, submissions, users, matrixConfig]);

  const allThemes = useMemo(
    () => (matrix ? matrix.subjects.flatMap((s) => s.themes) : []),
    [matrix]
  );

  const scopedThemes = useMemo(
    () =>
      selectedSubjectCanon === 'all'
        ? allThemes
        : allThemes.filter((t) => t.subjectCanon === selectedSubjectCanon),
    [allThemes, selectedSubjectCanon]
  );

  // Eksik & İyi Özet Listeleri
  const weakOrFocusThemes = useMemo(() => {
    const weak = scopedThemes
      .filter((t) => t.level?.key === 'weak')
      .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0));
    if (weak.length > 0) return { mode: 'weak', items: weak.slice(0, 5) };
    const developing = scopedThemes
      .filter((t) => t.level?.key === 'developing')
      .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0));
    return { mode: 'developing', items: developing.slice(0, 5) };
  }, [scopedThemes]);

  const strongThemes = useMemo(
    () =>
      scopedThemes
        .filter((t) => t.level?.key === 'mastered')
        .sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0))
        .slice(0, 5),
    [scopedThemes]
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedThemes
      .filter((t) => {
        if (statusFilter !== 'all' && t.level?.key !== statusFilter) return false;
        if (q) {
          return (
            String(t.name || '').toLowerCase().includes(q) ||
            String(t.subjectName || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { weak: 0, developing: 1, starting: 2, mastered: 3 };
        const ra = rank[a.level?.key] ?? 2;
        const rb = rank[b.level?.key] ?? 2;
        if (ra !== rb) return ra - rb;
        return (a.accuracyPct ?? 101) - (b.accuracyPct ?? 101);
      });
  }, [scopedThemes, statusFilter, searchQuery]);

  if (!student || !matrix) return null;

  return (
    <div className="space-y-4">
      {/* 1. Ders Bazlı Durum Kartları */}
      <section aria-label="Ders bazlı analiz" className="sh-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
              <TrendingUp size={16} />
            </span>
            <div>
              <h3 className="m-0 text-sm font-black text-[var(--color-text)]">Ders Bazlı Durum</h3>
              <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                Bir derse dokun, aşağıdaki konuları filtrele
              </p>
            </div>
          </div>

          {selectedSubjectCanon !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedSubjectCanon('all')}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-black text-[var(--color-text)] hover:border-indigo-400"
            >
              Tüm Dersleri Göster
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {matrix.subjects.map((subj) => {
            const isActive = selectedSubjectCanon === subj.canon;
            const acc = subj.accuracyPct;
            const barColor =
              acc === null
                ? 'bg-sky-400/50'
                : acc >= 85
                  ? 'bg-emerald-500'
                  : acc >= 60
                    ? 'bg-amber-400'
                    : 'bg-rose-500';
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() =>
                  setSelectedSubjectCanon((prev) => (prev === subj.canon ? 'all' : subj.canon))
                }
                className={`flex flex-col rounded-2xl border p-3 text-left transition ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-500/[0.08] ring-2 ring-indigo-500/20'
                    : 'border-[var(--color-border)] bg-[var(--color-bg)]/45 hover:border-indigo-400/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-lg leading-none">{subj.emoji}</span>
                  {subj.weakCount > 0 && (
                    <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-black text-rose-600 dark:text-rose-300">
                      {subj.weakCount} eksik
                    </span>
                  )}
                </div>
                <div className="mt-1.5 truncate text-xs font-black text-[var(--color-text)]">
                  {subj.name.replace(' ve Ahlak Bilgisi', '')}
                </div>
                <div className="mt-1 flex items-baseline justify-between text-[11px]">
                  <strong className="font-black text-[var(--color-text)]">
                    {acc !== null ? `%${acc}` : '—'}
                  </strong>
                  <span className="text-[10px] font-semibold text-[var(--color-text-muted)]">
                    {subj.totalQuestions} soru
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${acc !== null ? Math.max(6, acc) : Math.max(4, subj.studyPct)}%` }}
                  />
                </div>
                <div className="mt-1 text-[9px] font-bold text-[var(--color-text-muted)]">
                  Konu: %{subj.studyPct}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Eksik Konular & İyi Olunan Konular (Yan Yana) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Eksik / Öncelikli Konular */}
        <section aria-label="Eksik ve geliştirilecek konular" className="sh-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-300">
                <AlertTriangle size={16} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-black text-[var(--color-text)]">
                  {weakOrFocusThemes.mode === 'weak' ? 'Eksik Konular (<%60)' : 'Geliştirilecek Konular'}
                </h3>
                <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                  {weakOrFocusThemes.mode === 'weak'
                    ? 'Öncelikle bu konulara odaklan'
                    : 'Zayıf tema yok — bu konularda ustalığa yaklaş'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('/student/wrong-answers')}
              className="text-[11px] font-black text-rose-600 hover:underline dark:text-rose-300"
            >
              Yanlışlar
            </button>
          </div>

          {weakOrFocusThemes.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/[0.05] p-4 text-center text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={18} className="mx-auto mb-1" />
              Bu seçimde eksik veya zayıf konu görünmüyor!
            </div>
          ) : (
            <ul className="m-0 list-none space-y-2 p-0">
              {weakOrFocusThemes.items.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(`/student/macera?island=${encodeURIComponent(t.subjectCanon)}`)}
                    className={`group flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                      weakOrFocusThemes.mode === 'weak'
                        ? 'border-rose-500/25 bg-rose-500/[0.06] hover:border-rose-500/50'
                        : 'border-amber-500/25 bg-amber-500/[0.06] hover:border-amber-500/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-black text-[var(--color-text)]">
                        {t.subjectEmoji} {t.name}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                        <strong className={weakOrFocusThemes.mode === 'weak' ? 'text-rose-600 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}>
                          %{t.accuracyPct ?? 0}
                        </strong>{' '}
                        · {t.correct}D {t.wrong}Y · {t.totalQuestions} soru
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-surface)] px-2 py-1 text-[10px] font-black text-[var(--color-text)] border border-[var(--color-border)]">
                      Çalış <ArrowRight size={11} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* İyi Olunan Konular */}
        <section aria-label="İyi olunan konular" className="sh-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                <Crown size={16} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-black text-[var(--color-text)]">
                  İyi Olunan Konular (≥%85)
                </h3>
                <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                  Ustalık seviyesine ulaştığın güçlü konular
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-black text-emerald-700 dark:text-emerald-300">
              {strongThemes.length} konu
            </span>
          </div>

          {strongThemes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/45 p-4 text-center text-xs font-semibold text-[var(--color-text-muted)]">
              <Sparkles size={18} className="mx-auto mb-1 opacity-60" />
              Bir konuda en az 20 soru çözüp %85 üzerine çıktığında burada görünür.
            </div>
          ) : (
            <ul className="m-0 list-none space-y-2 p-0">
              {strongThemes.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(`/student/macera?island=${encodeURIComponent(t.subjectCanon)}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-left transition hover:border-emerald-500/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-black text-[var(--color-text)]">
                        {t.subjectEmoji} {t.name}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        %{t.accuracyPct ?? 0} · {t.correct}D {t.wrong}Y · {t.totalQuestions} soru
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                      Ustalık
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 3. Konu Bazlı Tüm Liste (Filtrelenebilir + Aranabilir) */}
      <section aria-label="Konu bazlı performans listesi" className="sh-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="m-0 text-sm font-black text-[var(--color-text)]">
              Konu Bazlı Detay ({filteredList.length})
            </h3>
            <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
              Her konunun çalışma durumu, çözülen soru ve başarı yüzdesi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    statusFilter === f.key
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:border-indigo-400/50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-52">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Konu ara..."
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pl-8 pr-3 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--color-border)] py-8 text-center text-xs font-semibold text-[var(--color-text-muted)]">
            Bu filtreye uyan konu bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[10px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
                  <th className="px-2 py-2">Konu</th>
                  <th className="px-2 py-2">Çalışma</th>
                  <th className="px-2 py-2">Soru / Test</th>
                  <th className="px-2 py-2">Başarı</th>
                  <th className="px-2 py-2">Durum</th>
                  <th className="px-2 py-2 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((t) => {
                  const lk = t.level?.key || 'starting';
                  return (
                    <tr key={t.id} className="border-b border-[var(--color-border)]/60 transition hover:bg-indigo-500/[0.03]">
                      <td className="px-2 py-2.5">
                        <div className="font-bold text-[var(--color-text)]">
                          {t.subjectEmoji} {t.name}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">{t.subjectName}</div>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="w-20">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span>{t.studiedCount}/{t.totalSubTopics}</span>
                            <span>%{t.studyPct}</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${t.studyPct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="font-bold text-[var(--color-text)]">{t.totalQuestions} soru</div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">
                          {t.solvedTests}/{t.totalTests} test
                          {t.totalQuestions > 0 && ` · ${t.correct}D ${t.wrong}Y`}
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        {t.accuracyPct !== null ? (
                          <div className="w-20">
                            <span className="font-black text-[var(--color-text)]">%{t.accuracyPct}</span>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                              <div className={`h-full rounded-full ${LEVEL_BAR[lk]}`} style={{ width: `${t.accuracyPct}%` }} />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] font-semibold text-[var(--color-text-muted)]">
                            {t.remainingForEval} soru kaldı
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-black ${LEVEL_STYLES[lk]}`}>
                          {t.level?.label || 'Başlangıç'}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate?.(`/student/macera?island=${encodeURIComponent(t.subjectCanon)}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-black text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                        >
                          <MapIcon size={11} /> Harita
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
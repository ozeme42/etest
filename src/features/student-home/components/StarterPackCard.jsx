import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, CheckCircle2, Sparkles, ChevronRight } from 'lucide-react';
import { STARTER_PACK_TESTS } from '../../../data/starterQuizPack';
import { useAuth } from '../../../context/AuthContext';
import { useEvaluation } from '../../../context/EvaluationContext';

/**
 * Hemen Başla: Öğrenci kayıt olur olmaz öğretmen ataması beklemeden
 * çözebileceği 5. sınıf başlangıç testleri. Sonuçlar normal test akışıyla
 * aynı yere (submissions) kaydedilir.
 */
export default function StarterPackCard({ gradeLevel, onSelectTest }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { submissions = [] } = useEvaluation() || {};

  const isFifthGrade = gradeLevel == null || Number(gradeLevel) === 5;

  const solvedByTestId = useMemo(() => {
    const map = new Map();
    const sid = String(currentUser?.id || '');
    (submissions || []).forEach((sub) => {
      if (!sub) return;
      if (String(sub.studentId || '') !== sid) return;
      if (sub.status === 'in_progress' || sub.status === 'draft') return;
      const tid = String(sub.testId || sub.realTestId || '');
      if (tid) map.set(tid, sub);
    });
    return map;
  }, [submissions, currentUser?.id]);

  const handleOpen = (test) => {
    if (typeof onSelectTest === 'function') {
      onSelectTest(test);
      return;
    }
    navigate(`/quiz/${test.id}?from=/student-v2`, {
      state: { from: '/student-v2' }
    });
  };

  const solvedCount = STARTER_PACK_TESTS.filter((t) => solvedByTestId.has(t.id)).length;

  if (!isFifthGrade) return null;

  return (
    <section className="sh-card sh-starter" aria-label="Hemen başla testleri">
      <div className="sh-starter-head">
        <div className="sh-starter-title-wrap">
          <span className="sh-starter-icon" aria-hidden="true">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="sh-starter-title">Hemen Başla</h2>
            <p className="sh-starter-sub">
              Hazır testlerden birini seç, ilk soruyu hemen çöz.
              {solvedCount > 0 ? ` (${solvedCount}/${STARTER_PACK_TESTS.length} tamamlandı)` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="sh-starter-grid">
        {STARTER_PACK_TESTS.map((test) => {
          const solved = solvedByTestId.get(test.id);
          const score = solved ? Math.round(Number(solved.score ?? solved.scorePercentage ?? 0)) : null;
          return (
            <button
              key={test.id}
              type="button"
              onClick={() => handleOpen(test)}
              className={`sh-starter-item is-${test.tone || 'indigo'} ${solved ? 'is-done' : ''}`}
              aria-label={`${test.title}: ${test.description}. ${solved ? `Tamamlandı, puan ${score}` : 'Testi başlat'}`}
            >
              <span className="sh-starter-emoji" aria-hidden="true">
                {solved ? <CheckCircle2 className="h-5 w-5" /> : (test.emoji || '📝')}
              </span>
              <span className="sh-starter-body">
                <span className="sh-starter-name">{test.subject}</span>
                <span className="sh-starter-meta">
                  {solved ? `Tamamlandı · %${score ?? 0}` : `${test.questionCount || test.totalQuestions || 5} soru`}
                </span>
              </span>
              <span className="sh-starter-cta" aria-hidden="true">
                {solved ? <ChevronRight className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </span>
            </button>
          );
        })}
      </div>

      <p className="sh-starter-hint">
        Ders ve kitap ayarlarını sonra <strong>Ayarlar</strong> bölümünden düzenleyebilirsin.
      </p>
    </section>
  );
}

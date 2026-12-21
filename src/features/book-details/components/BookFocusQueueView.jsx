import React from 'react';
import {
  Target,
  Play,
  PlayCircle,
  ClipboardList,
  Eye,
  CheckCircle2,
  Lock
} from 'lucide-react';

export function BookFocusQueueView({
  focusTestFilter,
  setFocusTestFilter,
  pendingFocusCount,
  completedFocusCount,
  allFocusedCount,
  filteredFocusedTests = [],
  nextIncompleteTest,
  studentId,
  onStartQuiz,
  onStartStudyRoom,
  onOpenManualTest,
  onReviewTest
}) {
  return (
    <div className="sbd-focus">
      {/* Odak sırası: sıradaki önerilen test */}
      {nextIncompleteTest && (
        <section className="sbd-next is-focus" aria-label="Sıradaki önerilen test">
          <div className="sbd-next-main">
            <div className="sbd-next-chips">
              <span className="sbd-next-chip is-solid">
                <Target size={11} aria-hidden="true" /> Sıradaki Önerilen Test
              </span>
              <span className="sbd-next-chip">
                {nextIncompleteTest.subject?.name}
                {nextIncompleteTest.topic?.name ? ` · ${nextIncompleteTest.topic.name}` : ''}
              </span>
            </div>
            <h2 className="sbd-next-title">{nextIncompleteTest.test?.name}</h2>
            <p className="sbd-next-sub">
              <span>{nextIncompleteTest.test?.questionCount || 20} Soru</span>
              <span>·</span>
              <strong>Odak modunda sıradaki hedef</strong>
            </p>
          </div>

          <div className="sbd-next-actions">
            <button
              type="button"
              onClick={() =>
                onStartStudyRoom(
                  nextIncompleteTest.test,
                  nextIncompleteTest.subject?.name,
                  nextIncompleteTest.topic?.name
                )
              }
              className="sbd-next-btn is-amber"
            >
              <Play size={12} fill="currentColor" aria-hidden="true" /> Çalışma Odası
            </button>
            <button
              type="button"
              onClick={() => onStartQuiz(nextIncompleteTest.test.id)}
              className="sbd-next-btn is-primary"
            >
              <PlayCircle size={14} aria-hidden="true" /> Hemen Çöz
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenManualTest(
                  nextIncompleteTest.test,
                  nextIncompleteTest.subject?.name,
                  nextIncompleteTest.topic?.name
                )
              }
              className="sbd-next-btn is-glass"
            >
              <ClipboardList size={13} aria-hidden="true" /> Optik / Manuel
            </button>
          </div>
        </section>
      )}

      {/* Odak filtre pilleri */}
      <div className="sbd-seg" role="tablist" aria-label="Odak kuyruğu filtresi">
        {[
          { id: 'pending', label: 'Bekleyen', count: pendingFocusCount },
          { id: 'completed', label: 'Tamamlanan', count: completedFocusCount },
          { id: 'all', label: 'Tümü', count: allFocusedCount }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={focusTestFilter === f.id}
            onClick={() => setFocusTestFilter(f.id)}
            className={`sbd-seg-btn${focusTestFilter === f.id ? ' is-on' : ''}`}
          >
            <span>{f.label}</span>
            <b>{f.count}</b>
          </button>
        ))}
      </div>

      {/* Odak kuyruğu listesi */}
      {filteredFocusedTests.length === 0 ? (
        <div className="sbd-empty">
          <div className="sbd-empty-emoji" aria-hidden="true">🎯</div>
          <h3 className="sbd-empty-title">Bu Listede Test Bulunmuyor</h3>
          <p className="sbd-empty-sub">
            Tüm testleri tamamladınız veya başka bir filtre seçebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="sbd-queue">
          {filteredFocusedTests.map((test, idx) => (
            <div
              key={`${test.id}_${idx}`}
              className={`sbd-test${test.isCompleted ? ' is-done' : test.isLocked ? ' is-locked' : ''}`}
            >
              <div className="sbd-test-main">
                <span
                  className={`sbd-test-num${test.isCompleted ? ' is-done' : test.isLocked ? ' is-locked' : ''}`}
                  aria-hidden="true"
                >
                  {test.isCompleted ? (
                    <CheckCircle2 size={15} />
                  ) : test.isLocked ? (
                    <Lock size={13} />
                  ) : (
                    test.index || idx + 1
                  )}
                </span>

                <div className="sbd-test-copy">
                  <div className="sbd-test-name">{test.name}</div>
                  <div className="sbd-test-sub">
                    {test.subjectName}
                    {test.topicName ? ` › ${test.topicName}` : ''}
                  </div>
                  <div className="sbd-test-meta">
                    <span className="sbd-test-meta-item">📝 {test.questionCount || 20} Soru</span>
                    {test.bestSub && (
                      <span className="sbd-scores">
                        <span className="is-d">{test.bestSub.correctCount || 0}D</span>
                        <span className="is-y">{test.bestSub.wrongCount || 0}Y</span>
                        <span className="is-b">{test.bestSub.blankCount || 0}B</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="sbd-test-actions">
                {test.isCompleted ? (
                  <>
                    <span className="sbd-rate">%{test.bestScore ?? 0}</span>
                    <button
                      type="button"
                      onClick={() => onReviewTest(test)}
                      className="sbd-btn is-indigo"
                    >
                      <Eye size={12} aria-hidden="true" /> İncele
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenManualTest(test, test.subjectName, test.topicName)}
                      className="sbd-btn is-ghost"
                    >
                      <ClipboardList size={12} aria-hidden="true" /> Düzenle
                    </button>
                  </>
                ) : test.isLocked ? (
                  <span className="sbd-locktag">
                    <Lock size={12} aria-hidden="true" /> Atanmadı
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenManualTest(test, test.subjectName, test.topicName)}
                      className="sbd-btn is-ghost"
                    >
                      <ClipboardList size={12} aria-hidden="true" /> Manuel
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartStudyRoom(test, test.subjectName, test.topicName)}
                      className="sbd-btn is-amber"
                    >
                      <Play size={12} fill="currentColor" aria-hidden="true" /> Odada Başlat
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartQuiz(test.id)}
                      data-student-id={studentId}
                      className="sbd-btn is-emerald"
                    >
                      <PlayCircle size={13} aria-hidden="true" /> Testi Çöz
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

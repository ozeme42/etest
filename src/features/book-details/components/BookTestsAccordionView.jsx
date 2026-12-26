import React from 'react';
import {
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Lock,
  Play,
  PlayCircle,
  ClipboardList,
  Eye,
  Edit,
  RotateCcw,
  AlertCircle,
  Compass,
  X
} from 'lucide-react';

function TestRow({
  test,
  subjectName,
  topicName,
  mistakeItem,
  onOpenMistakeModal,
  isTeacherViewing,
  onStartStudyRoom,
  onStartQuiz,
  onOpenManualTest,
  onReviewTest,
  onOpenEditTest,
  canResetTestResult = false,
  onResetTestResult
}) {
  const rowClass = test.isCompleted ? ' is-done' : test.isLocked ? ' is-locked' : '';

  return (
    <div className={`sbd-test${rowClass}`}>
      <div className="sbd-test-main">
        <span
          className={`sbd-test-num${test.isCompleted ? ' is-done' : test.isLocked ? ' is-locked' : ''}`}
          aria-hidden="true"
        >
          {test.isCompleted ? <CheckCircle2 size={15} /> : test.isLocked ? <Lock size={13} /> : test.index}
        </span>

        <div className="sbd-test-copy">
          <div className="sbd-test-name">{test.name}</div>
          <div className="sbd-test-meta">
            <span className="sbd-test-meta-item">📝 {test.questionCount || 20} Soru</span>
            {test.testDueDate && <span className="sbd-test-meta-item is-due">📅 {test.testDueDate}</span>}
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
            {mistakeItem && mistakeItem.wrongCount > 0 && onOpenMistakeModal && (
              <button
                type="button"
                onClick={() => onOpenMistakeModal(mistakeItem)}
                className={`sbd-btn ${mistakeItem.pendingCount > 0 ? 'is-warn' : 'is-rose'}`}
                title="Yanlış nedenlerini etiketle"
              >
                <AlertCircle size={12} aria-hidden="true" />
                {mistakeItem.pendingCount > 0
                  ? `${mistakeItem.pendingCount} Hata Etiketle`
                  : `${mistakeItem.wrongCount} Yanlış`}
              </button>
            )}
            <button
              type="button"
              onClick={() => onReviewTest(test)}
              className="sbd-btn is-indigo"
            >
              <Eye size={12} aria-hidden="true" /> İncele
            </button>
            <button
              type="button"
              onClick={() => onOpenManualTest(test, subjectName, topicName)}
              className="sbd-btn is-ghost"
            >
              <ClipboardList size={12} aria-hidden="true" /> Manuel
            </button>
            {canResetTestResult && (
              <button
                type="button"
                onClick={(e) => onResetTestResult(test, e)}
                title="Test Sonucunu Sıfırla"
                aria-label="Test Sonucunu Sıfırla"
                className="sbd-iconbtn is-rose"
              >
                <RotateCcw size={12} aria-hidden="true" />
              </button>
            )}
          </>
        ) : test.isLocked ? (
          <span className="sbd-locktag">
            <Lock size={12} aria-hidden="true" /> Öğretmen Atamalı
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onOpenManualTest(test, subjectName, topicName)}
              className="sbd-btn is-ghost"
            >
              <ClipboardList size={12} aria-hidden="true" /> Manuel Gir
            </button>
            <button
              type="button"
              onClick={() => onStartStudyRoom(test, subjectName, topicName)}
              className="sbd-btn is-amber"
            >
              <Play size={12} fill="currentColor" aria-hidden="true" /> Çalışma Odası
            </button>
            <button
              type="button"
              onClick={() => onStartQuiz(test.id)}
              className="sbd-btn is-emerald"
            >
              <PlayCircle size={13} aria-hidden="true" /> Testi Başlat
            </button>
          </>
        )}

        {isTeacherViewing && (
          <button
            type="button"
            onClick={() => onOpenEditTest(test)}
            title="Test Ayarlarını Düzenle"
            aria-label="Test Ayarlarını Düzenle"
            className="sbd-iconbtn"
          >
            <Edit size={13} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function BookTestsAccordionView({
  filteredSubjectProgress = [],
  testSearchQuery,
  setTestSearchQuery,
  testStatusFilter,
  setTestStatusFilter,
  openSubjects,
  openTopics,
  onToggleSubject,
  onToggleTopic,
  onExpandAll,
  onCollapseAll,
  onJumpToTopic,
  mistakesByTestMap = {},
  onOpenMistakeModal,
  isTeacherViewing,
  onStartStudyRoom,
  onStartQuiz,
  onOpenManualTest,
  onReviewTest,
  onOpenEditTest,
  canResetTestResult = false,
  onResetTestResult
}) {
  const quickTopics = [];
  filteredSubjectProgress.forEach((subj) => {
    if ((subj.topics || []).length > 0) {
      subj.topics.forEach((tp) => {
        quickTopics.push({
          subjId: subj.id,
          topicId: tp.id,
          label: tp.name,
          completed: tp.completedCount,
          total: tp.totalCount
        });
      });
    } else if ((subj.directTests || []).length > 0) {
      quickTopics.push({
        subjId: subj.id,
        topicId: null,
        label: subj.name,
        completed: subj.completedCount,
        total: subj.totalCount
      });
    }
  });

  return (
    <div className="sbd-tests">
      {/* ── Arama, filtre ve hızlı erişim ── */}
      <div className="sbd-filter">
        <div className="sbd-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="text"
            placeholder="Test veya konu ara..."
            value={testSearchQuery}
            onChange={(e) => setTestSearchQuery(e.target.value)}
            aria-label="Test veya konu ara"
          />
          {testSearchQuery && (
            <button
              type="button"
              onClick={() => setTestSearchQuery('')}
              className="sbd-search-clear"
              title="Aramayı temizle"
              aria-label="Aramayı temizle"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="sbd-filter-row">
          <div className="sbd-status" role="tablist" aria-label="Test durumu">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'pending', label: 'Bekleyen' },
              { id: 'completed', label: 'Biten' }
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={testStatusFilter === s.id}
                onClick={() => setTestStatusFilter(s.id)}
                className={`sbd-status-chip${testStatusFilter === s.id ? ' is-on' : ''}`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="sbd-filter-tools">
            <button type="button" onClick={onExpandAll} className="sbd-toolbtn">
              Tümünü Aç
            </button>
            <button type="button" onClick={onCollapseAll} className="sbd-toolbtn">
              Daralt
            </button>
          </div>
        </div>

        {/* Yapışkan hızlı konu / fasikül atlama şeridi */}
        {quickTopics.length >= 2 && onJumpToTopic && (
          <div className="sbd-quick">
            <span className="sbd-quick-label">
              <Compass size={12} aria-hidden="true" /> Hızlı Git
            </span>
            <div className="sbd-quick-list">
              {quickTopics.map((qt) => {
                const isDone = qt.total > 0 && qt.completed >= qt.total;
                const isActive = qt.topicId ? Boolean(openTopics[qt.topicId]) : openSubjects[qt.subjId] !== false;
                return (
                  <button
                    key={`${qt.subjId}_${qt.topicId || 'direct'}`}
                    type="button"
                    onClick={() => onJumpToTopic(qt.subjId, qt.topicId)}
                    className={`sbd-quick-chip${isActive ? ' is-on' : isDone ? ' is-done' : ''}`}
                  >
                    <span className="sbd-quick-name">{qt.label}</span>
                    <span className="sbd-quick-count">
                      {qt.completed}/{qt.total}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Ders / konu / test ağacı ── */}
      {filteredSubjectProgress.length === 0 ? (
        <div className="sbd-empty">
          <div className="sbd-empty-emoji" aria-hidden="true">📚</div>
          <h3 className="sbd-empty-title">Aranan Kriterde Test Bulunamadı</h3>
          <p className="sbd-empty-sub">
            Arama metnini veya durum filtresini temizleyerek tüm üniteleri görebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="sbd-tree">
          {filteredSubjectProgress.map((subj) => {
            const isSubjOpen = openSubjects[subj.id] !== false;
            return (
              <div
                key={subj.id}
                id={`book-subj-${subj.id}`}
                className={`sbd-subj${isSubjOpen ? ' is-open' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => onToggleSubject(subj.id)}
                  className="sbd-subj-head"
                  aria-expanded={isSubjOpen}
                >
                  <span className="sbd-chev" aria-hidden="true">
                    {isSubjOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </span>
                  <span className="sbd-subj-copy">
                    <span className="sbd-subj-name">{subj.name}</span>
                    <span className="sbd-subj-sub">
                      {subj.completedCount} / {subj.totalCount} test tamamlandı
                    </span>
                    <span className="sbd-subj-meter" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, Math.max(0, subj.pct || 0))}%` }} />
                    </span>
                  </span>
                  <span className="sbd-subj-pct">%{subj.pct}</span>
                </button>

                {isSubjOpen && (
                  <div className="sbd-subj-body">
                    {/* Doğrudan derse bağlı testler */}
                    {(subj.directTests || []).length > 0 && (
                      <div className="sbd-testlist">
                        {subj.directTests.map((t) => (
                          <TestRow
                            key={t.id}
                            test={t}
                            subjectName={subj.name}
                            topicName={null}
                            mistakeItem={mistakesByTestMap[String(t.id)]}
                            onOpenMistakeModal={onOpenMistakeModal}
                            isTeacherViewing={isTeacherViewing}
                            onStartStudyRoom={onStartStudyRoom}
                            onStartQuiz={onStartQuiz}
                            onOpenManualTest={onOpenManualTest}
                            onReviewTest={onReviewTest}
                            onOpenEditTest={onOpenEditTest}
                            canResetTestResult={canResetTestResult}
                            onResetTestResult={onResetTestResult}
                          />
                        ))}
                      </div>
                    )}

                    {/* Konu akordeonları */}
                    {(subj.topics || []).map((topic) => {
                      const isTopicOpen = Boolean(openTopics[topic.id]);
                      return (
                        <div
                          key={topic.id}
                          id={`book-topic-${topic.id}`}
                          className={`sbd-topic${isTopicOpen ? ' is-open' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTopic(topic.id)}
                            className="sbd-topic-head"
                            aria-expanded={isTopicOpen}
                          >
                            <span className="sbd-chev is-sm" aria-hidden="true">
                              {isTopicOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </span>
                            <span className="sbd-topic-name">{topic.name}</span>
                            <span className="sbd-topic-count">
                              {topic.completedCount}/{topic.totalCount}
                            </span>
                          </button>

                          {isTopicOpen && (
                            <div className="sbd-topic-body">
                              <div className="sbd-testlist">
                                {topic.tests.map((t) => (
                                  <TestRow
                                    key={t.id}
                                    test={t}
                                    subjectName={subj.name}
                                    topicName={topic.name}
                                    mistakeItem={mistakesByTestMap[String(t.id)]}
                                    onOpenMistakeModal={onOpenMistakeModal}
                                    isTeacherViewing={isTeacherViewing}
                                    onStartStudyRoom={onStartStudyRoom}
                                    onStartQuiz={onStartQuiz}
                                    onOpenManualTest={onOpenManualTest}
                                    onReviewTest={onReviewTest}
                                    onOpenEditTest={onOpenEditTest}
                                    canResetTestResult={canResetTestResult}
                                    onResetTestResult={onResetTestResult}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React, { useState, useMemo } from 'react';
import {
  Flame,
  Check,
  Play,
  Trash2,
  Search,
  X,
  BookOpen,
  Calendar,
  Headphones,
  AlertTriangle,
  GraduationCap,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

function buildSubjectStyle(theme, fallbackColor = '#f59e0b') {
  return {
    '--subj-accent': theme?.accent || theme?.color || fallbackColor,
    '--subj-gradient': theme?.gradient || `linear-gradient(135deg, ${theme?.accent || fallbackColor}, ${theme?.color || fallbackColor})`,
    '--subj-badge-bg': theme?.badgeBg || 'rgba(245, 158, 11, 0.14)',
    '--subj-badge-text': theme?.text || theme?.color || '#b45309',
    '--subj-dark-bg': theme?.darkBg || 'rgba(245, 158, 11, 0.15)'
  };
}

/**
 * Compact premium Telafi Havuzu sekmesi.
 */
export default function RemedialTabPanel({
  catchUpTasks = [],
  onToggleTask,
  onTaskClick,
  onDeleteTask,
  onGoToTasks,
  onGoToBooks
}) {
  const navigate = useNavigate();
  const [selectedSubject, setSelectedSubject] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const { subjects, totalQuestions } = useMemo(() => {
    const subjSet = new Set(['Tümü']);
    let qSum = 0;
    catchUpTasks.forEach((t) => {
      subjSet.add(t.subject || 'Genel');
      qSum += Number(t.questionCount) || 15;
    });
    return {
      subjects: Array.from(subjSet),
      totalQuestions: qSum
    };
  }, [catchUpTasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catchUpTasks.filter((t) => {
      const subj = t.subject || 'Genel';
      const matchSubj = selectedSubject === 'Tümü' || subj === selectedSubject;
      const title = `${t.title || ''} ${t.topic || ''} ${subj}`.toLowerCase();
      return matchSubj && (!q || title.includes(q));
    });
  }, [catchUpTasks, selectedSubject, searchQuery]);

  if (catchUpTasks.length === 0) {
    return (
      <div className="sht-panel sht-remedial">
        <section className="sht-remedial-empty" aria-label="Telafi havuzu durumu">
          <div className="sht-clean-hero">
            <span className="sht-clean-ico" aria-hidden="true">
              <CheckCircle2 />
            </span>
            <span className="sht-pill is-emerald">
              <Check aria-hidden="true" />
              <span>Durum: Eksik görev yok</span>
            </span>
            <h2>Telafi havuzun temiz</h2>
            <p>
              Bu haftanın geçmiş günlerinden kalan ertelenmiş görevin bulunmuyor.
              İstersen yanlış defterine göz atabilirsin.
            </p>
          </div>

          <div className="sht-clean-actions">
            <button
              type="button"
              onClick={onGoToTasks}
              className="sht-btn is-indigo-solid is-full"
            >
              <Calendar aria-hidden="true" />
              <span>Bugünkü görevlere dön</span>
            </button>
            <button
              type="button"
              onClick={onGoToBooks}
              className="sht-btn is-sky-soft"
            >
              <BookOpen aria-hidden="true" />
              <span>Kütüphane</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/wrong-answers')}
              className="sht-btn is-amber-soft"
            >
              <AlertTriangle aria-hidden="true" />
              <span>Yanlış defteri</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/konu-takibi')}
              className="sht-btn is-emerald-soft is-full"
            >
              <GraduationCap aria-hidden="true" />
              <span>Konu ve soru takibi</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="sht-panel sht-remedial">
      <section className="sht-remedial-hero" aria-label="Telafi özeti">
        <div className="sht-remedial-hero-copy">
          <span className="sht-pill is-amber">
            <Flame aria-hidden="true" />
            <span>Durum: Telafi bekliyor</span>
          </span>
          <h2>{catchUpTasks.length} telafi görevi bekliyor</h2>
          <p>Yaklaşık {totalQuestions} soruluk eksik çalışmayı sırayla tamamlayabilirsin.</p>
        </div>

        <div className="sht-remedial-hero-actions">
          <button
            type="button"
            onClick={() => navigate('/study-room')}
            className="sht-btn is-violet-soft"
          >
            <Headphones aria-hidden="true" />
            <span>Odak odası</span>
          </button>
          <button
            type="button"
            onClick={() => onTaskClick(catchUpTasks[0])}
            className="sht-btn is-amber-solid"
          >
            <Play aria-hidden="true" fill="currentColor" />
            <span>İlkini başlat</span>
          </button>
        </div>
      </section>

      <section className="sht-card sht-remedial-list-card" aria-label="Telafi görevleri">
        <div className="sht-toolbar">
          <div className="sht-filter-scroll" role="group" aria-label="Ders filtresi">
            {subjects.map((subj) => {
              const isActive = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedSubject(subj)}
                  className={`sht-filter-chip${isActive ? ' is-active is-amber' : ''}`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <div className="sht-search">
            <Search aria-hidden="true" />
            <input
              type="text"
              aria-label="Telafi görevi ara"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Telafi görevi ara..."
            />
            {searchQuery && (
              <button
                type="button"
                className="sht-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Aramayı temizle"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="sht-empty is-compact">
            <span className="sht-empty-ico is-amber" aria-hidden="true">
              <Search />
            </span>
            <p className="sht-empty-title">Telafi görevi bulunamadı</p>
            <p className="sht-empty-text">
              Aramana uygun telafi görevi yok. Filtreyi değiştirip tekrar deneyebilirsin.
            </p>
          </div>
        ) : (
          <div className="sht-remedial-items">
            {filteredTasks.map((task, idx) => {
              const subject = task.subject || 'Genel';
              const theme = getSubjectTheme(subject, idx);
              const SubjectIcon = theme.icon || BookOpen;
              const title = task.title || task.topic || subject;

              return (
                <article
                  key={task.id || task.uniqueKey || idx}
                  className="sht-remedial-item"
                  style={buildSubjectStyle(theme, '#f59e0b')}
                >
                  <div className="sht-remedial-main">
                    <span
                      className="sht-badge-ico"
                      aria-hidden="true"
                      style={{ background: theme.gradient || theme.accent || '#f59e0b' }}
                    >
                      <SubjectIcon />
                    </span>
                    <div className="sht-remedial-body">
                      <div className="sht-remedial-meta">
                        <span className="sht-subject-pill">
                          <span>{subject}</span>
                        </span>
                        {task.pastDayName && (
                          <span className="sht-status-pill is-warn">{task.pastDayName}</span>
                        )}
                        {task.questionCount > 0 && (
                          <span className="sht-remedial-count">· {task.questionCount} soru</span>
                        )}
                      </div>
                      <h4 className="sht-remedial-title">{title}</h4>
                    </div>
                  </div>

                  <div className="sht-remedial-actions">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      aria-label={`${title} görevini tamamlandı işaretle`}
                      className="sht-icon-btn is-emerald"
                    >
                      <Check strokeWidth={2.5} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onTaskClick(task)}
                      className="sht-btn is-amber-solid is-grow"
                    >
                      <Play aria-hidden="true" fill="currentColor" />
                      <span>Çöz</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task)}
                      aria-label={`${title} görevini telafiden kaldır`}
                      className="sht-icon-btn is-rose"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

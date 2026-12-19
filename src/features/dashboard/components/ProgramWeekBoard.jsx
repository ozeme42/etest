import React, { memo, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  Flame,
  Layers,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Zap
} from 'lucide-react';
import { getRemedialLockStatus } from '../../../services/remedialSpacedRepetitionService';

const ROUTINE_THEME = {
  from: '#fb7185',
  to: '#e11d48',
  icon: '🔥'
};

const SUBJECT_THEMES = {
  'Matematik': { from: '#3b82f6', to: '#1d4ed8', icon: '📐' },
  'Türkçe': { from: '#f43f5e', to: '#be123c', icon: '📖' },
  'Fen Bilimleri': { from: '#10b981', to: '#047857', icon: '🧪' },
  'Sosyal Bilgiler': { from: '#f59e0b', to: '#b45309', icon: '🌍' },
  'İngilizce': { from: '#8b5cf6', to: '#6d28d9', icon: '💬' },
  'Din Kültürü': { from: '#06b6d4', to: '#0e7490', icon: '✨' },
  'Kitap Okuma': { from: '#ec4899', to: '#be185d', icon: '📚' },
  'Deneme': { from: '#f97316', to: '#c2410c', icon: '🎯' }
};

const DEFAULT_SUBJECT_THEME = {
  from: '#6366f1',
  to: '#4f46e5',
  icon: '📝'
};

const DAY_TONES = [
  { from: '#3b82f6', to: '#1d4ed8' },
  { from: '#8b5cf6', to: '#6d28d9' },
  { from: '#06b6d4', to: '#0891b2' },
  { from: '#10b981', to: '#047857' },
  { from: '#f59e0b', to: '#b45309' },
  { from: '#f43f5e', to: '#be123c' },
  { from: '#ec4899', to: '#be185d' }
];

const extractText = (value) => {
  if (value && typeof value === 'object') {
    return String(value.name || value.title || value.subject || '');
  }
  return String(value || '');
};

const getCleanSubject = (task) => {
  const raw = task?.subject && typeof task.subject === 'object'
    ? (task.subject.name || task.subject.title || 'Diğer')
    : (task?.subject || 'Diğer');
  const s = String(raw).toLowerCase().trim();
  return s === 'geometri' ? 'Matematik' : String(raw).trim();
};

const resolveSubjectTheme = (subject) => {
  if (!subject) return DEFAULT_SUBJECT_THEME;
  const s = extractText(subject).toLowerCase();
  if (s.includes('matematik') || s.includes('geometri')) return SUBJECT_THEMES['Matematik'];
  if (s.includes('türkçe') || s.includes('edebiyat')) return SUBJECT_THEMES['Türkçe'];
  if (s.includes('fen') || s.includes('fizik') || s.includes('kimya') || s.includes('biyoloji')) return SUBJECT_THEMES['Fen Bilimleri'];
  if (s.includes('sosyal') || s.includes('tarih') || s.includes('coğrafya') || s.includes('inkılap')) return SUBJECT_THEMES['Sosyal Bilgiler'];
  if (s.includes('ingilizce') || s.includes('dil')) return SUBJECT_THEMES['İngilizce'];
  if (s.includes('din')) return SUBJECT_THEMES['Din Kültürü'];
  if (s.includes('okuma') || s.includes('kitap')) return SUBJECT_THEMES['Kitap Okuma'];
  if (s.includes('deneme')) return SUBJECT_THEMES['Deneme'];
  return DEFAULT_SUBJECT_THEME;
};

const summarizeRoutineDays = (days) => {
  if (!Array.isArray(days) || days.length === 0 || days.length === 7) return 'Her gün';
  if (days.length === 5 && ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'].every((d) => days.includes(d))) return 'Hafta içi';
  if (days.length === 2 && ['Cts', 'Paz'].every((d) => days.includes(d))) return 'Hafta sonu';
  return days.join(', ');
};

const buildQuestionLabel = (task, isReadingTask) => {
  if (isReadingTask || !task?.questionCount) return '';
  const raw = task.questionCount;
  const num = Number(raw);
  if (raw !== '' && raw !== null && !Number.isNaN(num)) return `${num} Soru`;
  const str = String(raw).trim();
  return /soru/i.test(str) ? str : `${str} Soru`;
};

export default memo(function ProgramWeekBoard({
  isMobile = false,
  daysOfWeek = null,
  activeDayKey = null,
  todayDayKey = null,
  weekTasksCountMap = null,
  weekInfo = null,
  weekOffset = 0,
  onPrevWeek = null,
  onNextWeek = null,
  onCurrentWeek = null,
  onSelectDay = null,
  activeDayConfig = {},
  dayProgramInfo = { items: [], isToday: true, totalCount: 0, completedCount: 0 },
  showAllDayTasks = false,
  setShowAllDayTasks,
  onToggleTask,
  onTaskClick,
  onAddTask,
  onAddRoutine,
  onEditTask,
  onDeleteTask,
  onNavigateBooks
}) {
  const [filterStatus, setFilterStatus] = useState('pending');
  const [selectedSubject, setSelectedSubject] = useState('all');

  const safeDayInfo = dayProgramInfo || { items: [], isToday: true, totalCount: 0, completedCount: 0 };
  const items = useMemo(
    () => (Array.isArray(safeDayInfo.items) ? safeDayInfo.items : []),
    [safeDayInfo.items]
  );
  const totalTasks = items.length;
  const completedTasks = useMemo(() => items.filter((t) => t?.done).length, [items]);
  const remainingTasks = Math.max(0, totalTasks - completedTasks);

  const { totalQuestions, completedQuestions } = useMemo(() => {
    let tot = 0;
    let comp = 0;
    items.forEach((t) => {
      if (!t) return;
      if (t.isDailyHabit || t.isRoutine || t.taskType === 'rutin') return;
      const sSubject = extractText(t.subject);
      const sTopic = extractText(t.topic);
      const sTitle = extractText(t.title);
      const sType = extractText(t.taskType);
      const isReading = sType.toLowerCase().includes('okuma') ||
        sSubject === 'Kitap Okuma' ||
        sTopic.toLowerCase().includes('kitap okuma') ||
        sTitle.toLowerCase().includes('kitap okuma') ||
        Boolean(t.readingBookId);
      if (isReading) return;
      const q = Number(t.questionCount || t.targetQuestionCount || 0);
      const val = Number.isNaN(q) ? 0 : q;
      tot += val;
      if (t.done) comp += val;
    });
    return { totalQuestions: tot, completedQuestions: comp };
  }, [items]);

  const { totalXp, earnedXp } = useMemo(() => {
    let tot = 0;
    let earned = 0;
    items.forEach((t) => {
      if (!t) return;
      if (t.isDailyHabit || t.isRoutine || t.taskType === 'rutin') return;
      const isExam = t.isExamTask || t.taskType === 'deneme' || Boolean(t.roadmapAssignmentId);
      const xpVal = isExam ? 50 : 25;
      tot += xpVal;
      if (t.done) earned += xpVal;
    });
    return { totalXp: tot, earnedXp: earned };
  }, [items]);

  const subjects = useMemo(() => {
    const map = new Map();
    items.forEach((t) => {
      if (!t) return;
      const cleanSubj = getCleanSubject(t);
      map.set(cleanSubj, (map.get(cleanSubj) || 0) + 1);
    });
    return Array.from(map.entries());
  }, [items]);

  const firstIncompleteIdx = useMemo(() => items.findIndex((t) => !t?.done), [items]);

  const filteredTasks = useMemo(() => items.filter((task) => {
    if (!task) return false;
    if (filterStatus === 'pending' && task.done) return false;
    if (filterStatus === 'completed' && !task.done) return false;
    if (selectedSubject !== 'all' && getCleanSubject(task) !== selectedSubject) return false;
    return true;
  }), [items, filterStatus, selectedSubject]);

  const visibleTasks = isMobile && !showAllDayTasks ? filteredTasks.slice(0, 6) : filteredTasks;

  const dayDate = weekInfo?.dayDateMap?.[activeDayKey];
  const dayDateLabel = dayDate?.dateLabel || safeDayInfo.dateLabel || '';
  const dayTitle = safeDayInfo.isToday ? 'Bugün' : (safeDayInfo.dayName || activeDayConfig?.name || 'Seçili gün');
  const notOnToday = weekOffset !== 0 || (activeDayKey && todayDayKey && activeDayKey !== todayDayKey);

  const handleJumpToday = () => {
    if (onCurrentWeek) onCurrentWeek();
    else if (onSelectDay && todayDayKey) onSelectDay(todayDayKey);
  };

  const resetFilters = () => {
    setFilterStatus('all');
    setSelectedSubject('all');
  };

  return (
    <div className="sp-board">
      {/* Hafta gezinme */}
      <div className="sp-weekbar">
        <button
          type="button"
          className="sp-weeknav"
          onClick={onPrevWeek}
          aria-label="Önceki hafta"
          title="Önceki hafta"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span className="sp-weeklabel">
          <Calendar size={13} aria-hidden="true" />
          <span>{weekInfo?.weekRangeLabel || 'Haftalık takvim'}</span>
          {weekOffset !== 0 && (
            <span className="sp-weekoffset">{weekOffset > 0 ? `+${weekOffset}` : weekOffset} hafta</span>
          )}
        </span>
        <button
          type="button"
          className="sp-weeknav"
          onClick={onNextWeek}
          aria-label="Sonraki hafta"
          title="Sonraki hafta"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>

      {/* 7 günlük şerit */}
      {Array.isArray(daysOfWeek) && daysOfWeek.length > 0 && (
        <div className="sp-days-wrap">
          <div className="sp-days" role="group" aria-label="Haftanın günleri">
            {daysOfWeek.map((day, dayIdx) => {
              const tone = DAY_TONES[dayIdx % DAY_TONES.length];
              const isSelected = activeDayKey === day.key;
              const isCurrentToday = weekOffset === 0 && todayDayKey === day.key;
              const taskCount = (weekTasksCountMap && weekTasksCountMap[day.key]) || 0;
              const dayDateInfo = weekInfo?.dayDateMap?.[day.key];
              const number = dayDateInfo?.dayNumber || (dayDateInfo?.dateLabel ? dayDateInfo.dateLabel.split(' ')[0] : '');
              const cls = `sp-day${isSelected ? ' is-on' : ''}${isCurrentToday ? ' is-today' : ''}`;
              return (
                <button
                  key={day.key}
                  type="button"
                  className={cls}
                  style={{ '--d-from': tone.from, '--d-to': tone.to }}
                  onClick={() => onSelectDay && onSelectDay(day.key)}
                  aria-pressed={isSelected}
                  aria-label={`${day.name}${number ? `, ${number}` : ''}, ${taskCount} görev`}
                  title={`${day.name} · ${taskCount} görev`}
                >
                  <span className="sp-day-short">{day.short || day.name.slice(0, 3)}</span>
                  <span className="sp-day-num">{number || '-'}</span>
                  <span className="sp-day-count">{taskCount > 0 ? taskCount : '·'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Gün başlığı */}
      <div className="sp-dayhead">
        <div className="sp-dayhead-main">
          <span className="sp-dayhead-emoji" aria-hidden="true">
            {safeDayInfo.isToday ? '🎯' : (activeDayConfig?.icon || '📅')}
          </span>
          <div className="sp-dayhead-text">
            <h2 className="sp-dayhead-title">{dayTitle}</h2>
            <span className="sp-dayhead-sub">
              {dayDateLabel ? `${dayDateLabel} · ` : ''}
              {totalTasks > 0 ? `${completedTasks}/${totalTasks} görev tamamlandı` : 'Henüz görev planlanmadı'}
            </span>
          </div>
        </div>
        <div className="sp-dayhead-side">
          {totalTasks > 0 && safeDayInfo.hasAllCompleted ? (
            <span className="sp-pill is-emerald">
              <Check size={11} strokeWidth={3} aria-hidden="true" />
              Tümü bitti
            </span>
          ) : totalTasks > 0 ? (
            <span className="sp-pill is-rose">
              <Clock size={11} aria-hidden="true" />
              {remainingTasks} kaldı
            </span>
          ) : null}
          {notOnToday && (onCurrentWeek || onSelectDay) && (
            <button type="button" className="sp-mini-btn is-amber" onClick={handleJumpToday}>
              <RotateCcw size={11} aria-hidden="true" />
              <span>Bugüne dön</span>
            </button>
          )}
          {onAddTask && (
            <button type="button" className="sp-mini-btn is-primary" onClick={onAddTask}>
              <Plus size={12} strokeWidth={3} aria-hidden="true" />
              <span>Görev ekle</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtre çipleri */}
      <div className="sp-filters" role="group" aria-label="Görev filtreleri">
        <button
          type="button"
          className={`sp-chip${filterStatus === 'pending' ? ' is-on' : ''}`}
          onClick={() => setFilterStatus('pending')}
          aria-pressed={filterStatus === 'pending'}
        >
          <Clock size={12} aria-hidden="true" />
          <span>Bekleyen</span>
          <span className="sp-chip-n">{remainingTasks}</span>
        </button>
        <button
          type="button"
          className={`sp-chip${filterStatus === 'completed' ? ' is-on' : ''}`}
          onClick={() => setFilterStatus('completed')}
          aria-pressed={filterStatus === 'completed'}
        >
          <CheckCircle2 size={12} aria-hidden="true" />
          <span>Tamamlanan</span>
          <span className="sp-chip-n">{completedTasks}</span>
        </button>
        <button
          type="button"
          className={`sp-chip${filterStatus === 'all' ? ' is-on' : ''}`}
          onClick={() => setFilterStatus('all')}
          aria-pressed={filterStatus === 'all'}
        >
          <Layers size={12} aria-hidden="true" />
          <span>Tümü</span>
          <span className="sp-chip-n">{totalTasks}</span>
        </button>

        {subjects.length > 1 && (
          <>
            <span className="sp-chip-divider" aria-hidden="true" />
            {subjects.map(([subj, count]) => {
              const theme = resolveSubjectTheme(subj);
              const isSelected = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  className={`sp-chip is-subject${isSelected ? ' is-on' : ''}`}
                  style={{ '--chip-from': theme.from, '--chip-to': theme.to }}
                  onClick={() => setSelectedSubject((prev) => (prev === subj ? 'all' : subj))}
                  aria-pressed={isSelected}
                >
                  <span aria-hidden="true">{theme.icon}</span>
                  <span>{subj}</span>
                  <span className="sp-chip-n">{count}</span>
                </button>
              );
            })}
          </>
        )}
      </div>

      {/* Görev listesi / boş durumlar */}
      {filteredTasks.length > 0 ? (
        <>
          <div className="sp-tasks">
            {visibleTasks.map((task, idx) => {
              if (!task) return null;

              const sSubj = extractText(task.subject);
              const sTopic = extractText(task.topic);
              const sTitle = extractText(task.title);
              const sTestName = extractText(task.testName);
              const sType = extractText(task.taskType);
              const sUnit = extractText(task.unitTopic);
              const sBook = extractText(task.bookTitle);

              const isRoutineTask = Boolean(task.isDailyHabit || task.isRoutine || task.taskType === 'rutin');
              const isReadingTask = !isRoutineTask && (
                sType.toLowerCase().includes('okuma') ||
                sSubj === 'Kitap Okuma' ||
                sTopic.toLowerCase().includes('kitap okuma') ||
                sTitle.toLowerCase().includes('kitap okuma') ||
                Boolean(task.readingBookId)
              );
              const isQuizTask = !isRoutineTask && !isReadingTask && Boolean(
                task.isAutoHomework || task.testId || task.bookTestId || task.realTestId || task.hwId || task.roadmapAssignmentId
              );
              const cleanSubj = isRoutineTask
                ? 'Rutin'
                : (sSubj.toLowerCase() === 'geometri' ? 'Matematik' : (sSubj || 'Ders'));
              const sTheme = isRoutineTask ? ROUTINE_THEME : resolveSubjectTheme(cleanSubj);

              const isTestTask = !isRoutineTask && !isReadingTask && (
                Boolean(task.testResult) ||
                isQuizTask ||
                Boolean(task.testId || task.bookTestId || task.realTestId) ||
                Boolean(task.isExamTask || task.taskType === 'deneme' || task.taskType === 'test' || task.taskType === 'remedialTest') ||
                Boolean(task.questionCount) ||
                /test|deneme|sınav|soru/i.test(sTitle || sTopic || sTestName)
              );

              const testResult = task.testResult ? { ...task.testResult } : (task.submission ? (() => {
                const sub = task.submission;
                const c = Number(sub.correctCount ?? sub.correct_count ?? sub.correct ?? 0);
                const w = Number(sub.wrongCount ?? sub.wrong_count ?? sub.wrong ?? 0);
                const e = Number(sub.emptyCount ?? sub.empty_count ?? sub.blankCount ?? sub.blank_count ?? 0);
                const explicitQ = Number(sub.totalQuestions ?? sub.questionCount ?? task.questionCount ?? 0);
                const q = (c + w + e > 0) ? (c + w + e) : explicitQ;

                let scoreVal = 0;
                const explicitPct = sub.scorePercentage ?? sub.scorePct ?? sub.accuracy ?? sub.successRate;
                if (explicitPct !== undefined && explicitPct !== null && !Number.isNaN(Number(explicitPct))) {
                  scoreVal = Math.min(100, Math.max(0, Math.round(Number(explicitPct))));
                } else if (q > 0) {
                  scoreVal = Math.min(100, Math.max(0, Math.round((c / q) * 100)));
                } else if (c > 0 && w === 0) {
                  scoreVal = 100;
                } else if (c + w > 0) {
                  scoreVal = Math.min(100, Math.max(0, Math.round((c / (c + w)) * 100)));
                } else if (sub.score !== undefined && sub.score !== null && !Number.isNaN(Number(sub.score))) {
                  scoreVal = Math.min(100, Math.max(0, Math.round(Number(sub.score))));
                }

                return {
                  score: scoreVal,
                  correctCount: c,
                  wrongCount: w,
                  emptyCount: e,
                  totalQuestions: q,
                  net: sub.net !== undefined ? Number(sub.net) : Math.max(0, Math.round((c - (w / 3)) * 100) / 100),
                  isPendingApproval: Boolean(sub.isPendingApproval || sub.approvalStatus === 'pending'),
                  isPendingEval: Boolean(sub.isPendingEval || sub.isPendingEvaluation)
                };
              })() : (task.score !== undefined ? {
                score: Math.round(Number(task.score)),
                correctCount: Number(task.correctCount || task.correctAnswers || 0),
                wrongCount: Number(task.wrongCount || 0),
                emptyCount: Number(task.emptyCount || 0),
                totalQuestions: Number(task.totalQuestions || task.questionCount || 0),
                net: Number(task.net || 0),
                isPendingApproval: false,
                isPendingEval: false
              } : null));

              const successScore = (() => {
                if (!testResult) return null;
                const c = Number(testResult.correctCount || 0);
                const w = Number(testResult.wrongCount || 0);
                const q = Number(testResult.totalQuestions || (c + w + Number(testResult.emptyCount || 0) > 0
                  ? c + w + Number(testResult.emptyCount || 0)
                  : 0));
                const explicitPct = testResult.scorePercentage ?? testResult.scorePct;
                if (explicitPct !== undefined && explicitPct !== null && !Number.isNaN(Number(explicitPct))) {
                  return Math.min(100, Math.max(0, Math.round(Number(explicitPct))));
                }
                if (testResult.score !== undefined && testResult.score !== null && !Number.isNaN(Number(testResult.score))) {
                  const rawScore = Number(testResult.score);
                  if (q > 0) {
                    const calculatedPct = Math.round((c / q) * 100);
                    if (rawScore < calculatedPct && (rawScore === c || rawScore === Number(testResult.net))) {
                      return calculatedPct;
                    }
                  }
                  return Math.min(100, Math.max(0, Math.round(rawScore)));
                }
                if (q > 0) return Math.min(100, Math.max(0, Math.round((c / q) * 100)));
                if (c > 0 && w === 0) return 100;
                return 0;
              })();

              const scoreTone = successScore === null ? null : successScore >= 80 ? 'is-strong' : successScore >= 60 ? 'is-mid' : 'is-low';
              const scoreLabel = successScore === null ? '' : successScore >= 80 ? 'Güçlü' : successScore >= 60 ? 'Gelişiyor' : 'Tekrar Etmeli';

              const rawBook = sBook
                .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
                .replace(/\s*\(Tüm Kitap\)/gi, '')
                .replace(/\s*\(Kendi Eklediğim\)/gi, '')
                .trim();
              let displayTitle = isRoutineTask
                ? String(sTitle || sTopic || 'Günlük Rutin')
                : String(sTestName || sTitle || sTopic || 'Ders Çalışması')
                  .replace(/\s*\(Tüm Kitap Görevi\)/gi, '')
                  .replace(/\s*\(Tüm Kitap\)/gi, '')
                  .replace(/\s*\(Kendi Eklediğim\)/gi, '')
                  .replace(/\s*\(Görev\)/gi, '')
                  .replace(/^👨‍🏫\s*/, '')
                  .replace(/^\[\d+\.\s*Tekrar[^\]]*\]\s*/i, '')
                  .trim();

              if (rawBook && displayTitle.toLowerCase().includes(rawBook.toLowerCase())) {
                const stripped = displayTitle
                  .replace(new RegExp(rawBook.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
                  .replace(/^[\s—\-:/]+/, '')
                  .trim();
                if (stripped && !/^(test|testi)$/i.test(stripped)) {
                  displayTitle = stripped;
                }
              }

              if (!displayTitle || /^(ödev|görev|test|testi|sınav|kitap testi|ders çalışması)$/i.test(displayTitle.trim()) || (rawBook && displayTitle.toLowerCase() === rawBook.toLowerCase())) {
                if (sTestName && !/^(ödev|görev|test|testi|sınav|kitap testi)$/i.test(sTestName.trim()) && sTestName.toLowerCase() !== rawBook.toLowerCase()) {
                  displayTitle = sTestName.replace(/\s*\(Tüm Kitap Görevi\)/gi, '').trim();
                } else if (sTopic && !/^(ödev|görev|test|testi|sınav|kitap testi)$/i.test(sTopic.trim())) {
                  displayTitle = `${sTopic} Testi`;
                } else if (sUnit) {
                  displayTitle = `${sUnit} Testi`;
                } else if (task.isBookTask) {
                  displayTitle = isReadingTask
                    ? (sTitle || 'Kitap Okuma')
                    : (sTestName || sTitle || (rawBook ? `${rawBook} Testi` : 'Kitap Testi'));
                } else if (cleanSubj) {
                  displayTitle = isReadingTask ? (sTitle || 'Kitap Okuma') : `${cleanSubj} Testi`;
                } else {
                  displayTitle = isReadingTask ? 'Kitap Okuma' : 'Konu Testi';
                }
              }

              let pageBadge = null;
              const pageMatch = displayTitle.match(/^(\d+(?:[-–]\d+)?\.\s*(?:Sayfa|s\.)|\s*s\.\s*\d+(?:[-–]\d+)?)\s*/i);
              if (pageMatch) {
                pageBadge = pageMatch[0].trim();
                displayTitle = displayTitle.substring(pageMatch[0].length).trim();
              }

              const stageMatch = String(task.text || sTitle || sTopic || '').match(/\[(\d+)\.\s*Tekrar(?:\s*[-–(]\s*(\d+)g\s*[)]?)?/i);
              const detectedStage = task.stage || (stageMatch ? parseInt(stageMatch[1], 10) : null);
              const isRemedialTask = Boolean(
                task.isRemedial || task.isRemedialTest || task.type === 'remedialTest' ||
                task.taskType === 'remedialTest' || task.isTeacherRemedial ||
                task.isSpacedRepetition || detectedStage
              );
              const syncAttemptNumber = task.attemptNumber || (detectedStage
                ? detectedStage
                : (task.pastAttemptCount != null ? task.pastAttemptCount + 1 : 1));
              const remedialLock = isRemedialTask ? getRemedialLockStatus(task) : null;

              const isNextTarget = safeDayInfo.isToday && !task.done && items[firstIncompleteIdx] === task;
              const questionLabel = buildQuestionLabel(task, isReadingTask);

              const checkboxNode = (
                <button
                  type="button"
                  className="sp-task-check"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onToggleTask) onToggleTask(task);
                  }}
                  aria-label={task.done ? `${displayTitle} tamamlanmasını geri al` : `${displayTitle} görevini tamamla`}
                  aria-pressed={Boolean(task.done)}
                  title={task.done ? 'Tamamlandı (geri almak için tıkla)' : 'Tamamlandı olarak işaretle'}
                >
                  {task.done ? <Check size={15} strokeWidth={3.4} aria-hidden="true" /> : null}
                </button>
              );

              let actionNode;
              if (task.done) {
                if (isReadingTask || !isQuizTask) {
                  actionNode = (
                    <span className="sp-btn is-soft-emerald is-state">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Bitti</span>
                    </span>
                  );
                } else {
                  actionNode = (
                    <button
                      type="button"
                      className="sp-btn is-soft-emerald"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onTaskClick) onTaskClick(task);
                      }}
                    >
                      <Eye size={13} aria-hidden="true" />
                      <span>İncele</span>
                    </button>
                  );
                }
              } else if (isRemedialTask && remedialLock?.isLocked) {
                actionNode = (
                  <button
                    type="button"
                    className="sp-btn is-locked"
                    onClick={(e) => {
                      e.stopPropagation();
                      alert(remedialLock.lockMessage);
                    }}
                    title={remedialLock.lockMessage}
                  >
                    <Lock size={12} aria-hidden="true" />
                    <span>{remedialLock.daysLeft === 1 ? 'Yarın' : remedialLock.formattedDate}</span>
                  </button>
                );
              } else if (isQuizTask) {
                actionNode = (
                  <button
                    type="button"
                    className="sp-btn is-subject"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onTaskClick) onTaskClick(task);
                    }}
                  >
                    {isRemedialTask && syncAttemptNumber > 1 ? (
                      <>
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>Tekrar</span>
                      </>
                    ) : (
                      <>
                        <span>Çöz & Başla</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </>
                    )}
                  </button>
                );
              } else if (task.externalUrl || task.dersligUrl) {
                actionNode = (
                  <div className="sp-task-actions">
                    <button
                      type="button"
                      className="sp-btn is-sky"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onTaskClick) onTaskClick(task);
                      }}
                    >
                      <ExternalLink size={12} aria-hidden="true" />
                      <span>Derslig</span>
                    </button>
                    <button
                      type="button"
                      className="sp-btn is-emerald"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onToggleTask) onToggleTask(task);
                      }}
                    >
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                      <span>Tamamla</span>
                    </button>
                  </div>
                );
              } else {
                actionNode = (
                  <button
                    type="button"
                    className={`sp-btn ${isRoutineTask ? 'is-rose' : 'is-emerald'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onToggleTask) onToggleTask(task);
                    }}
                  >
                    {isRoutineTask ? (
                      <>
                        <Flame size={13} aria-hidden="true" />
                        <span>Rutini Tamamla</span>
                      </>
                    ) : isReadingTask ? (
                      <>
                        <BookOpen size={13} aria-hidden="true" />
                        <span>Okudum</span>
                      </>
                    ) : (
                      <>
                        <Check size={13} strokeWidth={3} aria-hidden="true" />
                        <span>Tamamla</span>
                      </>
                    )}
                  </button>
                );
              }

              const canManageTask = Boolean(task.isDailyHabit || task.isRoutine || task.isWeeklyProgItem) &&
                !task.isAutoHomework &&
                (onEditTask || onDeleteTask);

              const manageNode = canManageTask ? (
                <div className="sp-task-manage">
                  {onEditTask && (
                    <button
                      type="button"
                      className="sp-icon-btn is-edit"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditTask(task);
                      }}
                      aria-label={isRoutineTask ? `${displayTitle} rutinini düzenle` : `${displayTitle} görevini düzenle`}
                      title="Düzenle"
                    >
                      <Pencil size={13} aria-hidden="true" />
                    </button>
                  )}
                  {onDeleteTask && (
                    <button
                      type="button"
                      className="sp-icon-btn is-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTask(task);
                      }}
                      aria-label={isRoutineTask ? `${displayTitle} rutinini sil` : `${displayTitle} görevini sil`}
                      title="Sil"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ) : null;

              const taskCls = `sp-task${isRoutineTask ? ' is-routine' : ''}${task.done ? ' is-done' : ''}${isNextTarget ? ' is-next' : ''}`;

              return (
                <article
                  key={`${task.id || 'task'}_${idx}`}
                  className={taskCls}
                  style={{ '--task-from': sTheme.from, '--task-to': sTheme.to }}
                  onClick={() => {
                    if (isReadingTask) {
                      if (onToggleTask) onToggleTask(task);
                    } else {
                      if (onTaskClick) onTaskClick(task);
                    }
                  }}
                >
                  <div className="sp-task-row">
                    {checkboxNode}
                    <div className="sp-task-main">
                      <div className="sp-task-head">
                        <span className="sp-task-subject">
                          <span aria-hidden="true">{sTheme.icon}</span>
                          <span className="sp-task-subject-name">{cleanSubj}</span>
                        </span>
                        {isNextTarget && (
                          <span className="sp-task-flag">
                            <Zap size={9} fill="currentColor" aria-hidden="true" />
                            <span>Sıradaki</span>
                          </span>
                        )}
                        {task.done && isTestTask && successScore !== null && (
                          <span className={`sp-task-score ${scoreTone}`}>
                            %{successScore} • {scoreLabel}
                          </span>
                        )}
                      </div>
                      <h3 className="sp-task-title">{displayTitle}</h3>
                      <div className="sp-task-meta">
                        {isRoutineTask ? (
                          <>
                            {task.category && task.category !== 'Genel' && (
                              <span className="sp-meta is-rose">🏷️ {task.category}</span>
                            )}
                            <span>🔁 {summarizeRoutineDays(task.targetDays)}</span>
                            {task.reminderTime && (
                              <span className="sp-meta is-rose">⏰ {task.reminderTime}</span>
                            )}
                          </>
                        ) : (
                          <>
                            {sBook && !/^kitap$/i.test(sBook.trim()) && !/^takip kitabı$/i.test(sBook.trim()) && (
                              <span className={(task.roadmapAssignmentId || task.isRoadmapTask) ? 'sp-meta is-violet' : undefined}>
                                {(task.roadmapAssignmentId || task.isRoadmapTask) ? `🗺️ ${sBook}` : `📖 ${sBook}`}
                              </span>
                            )}
                            {questionLabel && (
                              <span className="sp-meta is-emerald">📝 {questionLabel}</span>
                            )}
                            {isReadingTask && <span className="sp-meta is-pink">📚 Okuma</span>}
                            {pageBadge && <span>📄 {pageBadge}</span>}
                            {isRemedialTask && (
                              <span className="sp-meta is-violet">🔄 {syncAttemptNumber}. Tekrar</span>
                            )}
                            {sUnit && !sBook && <span>📌 {sUnit}</span>}
                            {(task.time || task.dueDateStr) && (
                              <span>⏱️ {String(task.time || task.dueDateStr)}</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {manageNode}
                  </div>

                  <div className="sp-task-foot">{actionNode}</div>
                </article>
              );
            })}
          </div>

          {isMobile && filteredTasks.length > 6 && (
            <div className="sp-more-wrap">
              <button
                type="button"
                className="sp-more"
                onClick={() => setShowAllDayTasks && setShowAllDayTasks((prev) => !prev)}
              >
                {showAllDayTasks ? (
                  <>
                    <ChevronUp size={15} aria-hidden="true" />
                    <span>Daha az göster</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={15} aria-hidden="true" />
                    <span>Diğer {filteredTasks.length - 6} görevi göster</span>
                    <span className="sp-more-badge">+{filteredTasks.length - 6}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </>
      ) : totalTasks === 0 ? (
        <div className="sp-empty">
          <span className="sp-empty-emoji" aria-hidden="true">🚀</span>
          <p className="sp-empty-title">
            {safeDayInfo.isToday ? 'Bugün için henüz görev yok' : `${dayTitle} için henüz görev yok`}
          </p>
          <p className="sp-empty-sub">
            Kütüphaneden test seçebilir veya yeni bir görev ya da rutin ekleyebilirsin.
          </p>
          <div className="sp-empty-actions">
            {onAddTask && (
              <button type="button" className="sp-btn is-indigo" onClick={onAddTask}>
                <Plus size={14} strokeWidth={3} aria-hidden="true" />
                <span>Yeni görev</span>
              </button>
            )}
            {onAddRoutine && (
              <button type="button" className="sp-btn is-rose" onClick={onAddRoutine}>
                <Flame size={14} aria-hidden="true" />
                <span>Rutin ekle</span>
              </button>
            )}
            {onNavigateBooks && (
              <button type="button" className="sp-btn is-sky-soft" onClick={onNavigateBooks}>
                <BookOpen size={14} aria-hidden="true" />
                <span>Kütüphane</span>
              </button>
            )}
          </div>
        </div>
      ) : filterStatus === 'pending' && remainingTasks === 0 ? (
        <div className="sp-empty is-success">
          <span className="sp-empty-emoji" aria-hidden="true">🏆</span>
          <p className="sp-empty-title">Tüm görevler tamamlandı!</p>
          <p className="sp-empty-sub">
            {dayTitle} için {completedTasks} görev tamamlandı
            {earnedXp > 0 ? ` • +${earnedXp}/${totalXp} XP kazandın` : ''}.
            {totalQuestions > 0 ? ` ${completedQuestions} soru çözüldü.` : ''} Harika iş!
          </p>
          <div className="sp-empty-actions">
            <button type="button" className="sp-btn is-soft-emerald" onClick={() => setFilterStatus('completed')}>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Tamamlananları gör ({completedTasks})</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="sp-empty">
          <span className="sp-empty-emoji" aria-hidden="true">🔍</span>
          <p className="sp-empty-title">Bu filtreye uygun görev bulunamadı</p>
          <p className="sp-empty-sub">
            {selectedSubject !== 'all'
              ? `${selectedSubject} dersinde ${{ pending: 'bekleyen', completed: 'tamamlanan' }[filterStatus] || 'kayıtlı'} görev yok.`
              : 'Farklı bir durum filtresi seçerek tekrar dene.'}
          </p>
          <div className="sp-empty-actions">
            <button type="button" className="sp-btn is-ghost" onClick={resetFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Tüm görevleri göster</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

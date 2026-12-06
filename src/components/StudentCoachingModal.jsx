import { useState, useEffect } from 'react';
import {
  X, BarChart3, AlertTriangle, BookOpen,
  MessageSquare, Plus, CheckCircle2, Award, Clock,
  FileText, Zap, Target, Send, Check
} from 'lucide-react';
import { useCurriculum } from '../context/CurriculumContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useHomework } from '../context/HomeworkContext';
import { useStudyPlan } from '../context/StudyPlanContext';
import { useCoaching } from '../context/CoachingContext';

export default function StudentCoachingModal({ student, teacherId, onClose }) {
  const { data: curriculumData } = useCurriculum();
  const { submissions } = useEvaluation();
  const { homeworks } = useHomework();
  const { studyAssignments, addStudyAssignment } = useStudyPlan();
  const { saveCoachingNote, getCoachingNoteForStudent } = useCoaching();

  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'weaknesses' | 'study_plan' | 'notes'

  // Form states for adding study assignment
  const [newSubject, setNewSubject] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newDuration, setNewDuration] = useState('30');
  const [newDueDate, setNewDueDate] = useState('');

  // Form states for coaching notes & goals
  const existingNote = getCoachingNoteForStudent(student.id) || {};
  const [coachingNoteText, setCoachingNoteText] = useState(existingNote.note || '');
  const [weeklyFocusText, setWeeklyFocusText] = useState(existingNote.weeklyFocus || '');
  const [noteGoals, setNoteGoals] = useState(existingNote.goals || []);
  const [newGoalText, setNewGoalText] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Data processing for Student
  const studentSubs = submissions.filter(s => s.studentId === student.id);
  const totalSolved = studentSubs.length;

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalBlank = 0;
  const subjectStats = {};
  const wrongTopicStats = {};

  studentSubs.forEach(s => {
    totalCorrect += s.correctCount || 0;
    totalWrong += s.wrongCount || 0;
    totalBlank += s.emptyCount || 0;

    const subName = s.subject || 'Genel';
    if (!subjectStats[subName]) {
      subjectStats[subName] = { correct: 0, wrong: 0, total: 0 };
    }
    subjectStats[subName].correct += s.correctCount || 0;
    subjectStats[subName].wrong += s.wrongCount || 0;
    subjectStats[subName].total += (s.correctCount || 0) + (s.wrongCount || 0) + (s.emptyCount || 0);

    // Process wrong answers for topic analysis
    if (s.answers && Array.isArray(s.answers)) {
      s.answers.forEach(ans => {
        if (ans.isCorrect === false) {
          const topicName = ans.topic || ans.topicName || s.subject || 'Genel Konu';
          if (!wrongTopicStats[topicName]) {
            wrongTopicStats[topicName] = { subject: s.subject || 'Genel', wrongCount: 0 };
          }
          wrongTopicStats[topicName].wrongCount += 1;
        }
      });
    }
  });

  const grandTotalQuestions = totalCorrect + totalWrong + totalBlank;
  const overallSuccessRate = grandTotalQuestions > 0 ? Math.round((totalCorrect / grandTotalQuestions) * 100) : 0;

  // Sorted list of top weak topics
  const weakTopics = Object.entries(wrongTopicStats)
    .map(([topic, d]) => ({ topic, subject: d.subject, wrongCount: d.wrongCount }))
    .sort((a, b) => b.wrongCount - a.wrongCount);

  // Student's study assignments
  const studentAssignments = studyAssignments.filter(a => a.studentId === student.id);

  // Handlers
  const handleAddAssignment = async (e) => {
    e.preventDefault();
    if (!newSubject || !newTopic) return;

    await addStudyAssignment({
      studentId: student.id,
      subject: newSubject,
      topic: newTopic,
      durationMinutes: Number(newDuration) || 30,
      dueDate: newDueDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      assignedBy: teacherId
    });

    setNewTopic('');
    setNewDueDate('');
  };

  const handleAddGoal = () => {
    if (!newGoalText.trim()) return;
    setNoteGoals(prev => [...prev, { id: `g_${Date.now()}`, text: newGoalText.trim(), done: false }]);
    setNewGoalText('');
  };

  const handleToggleGoal = (id) => {
    setNoteGoals(prev => prev.map(g => g.id === id ? { ...g, done: !g.done } : g));
  };

  const handleRemoveGoal = (id) => {
    setNoteGoals(prev => prev.filter(g => g.id !== id));
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    await saveCoachingNote({
      teacherId,
      studentId: student.id,
      note: coachingNoteText,
      weeklyFocus: weeklyFocusText,
      goals: noteGoals
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const gradeName = curriculumData?.grades?.find(g => g.id === student.gradeId)?.name || 'Öğrenci';

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* --- HEADER --- */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-5 py-4 sm:px-6 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center font-black text-lg shrink-0 shadow-sm">
              {student.name?.charAt(0) || 'Ö'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="m-0 text-base sm:text-lg font-black truncate">{student.name}</h2>
                <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold">
                  {gradeName}
                </span>
              </div>
              <p className="m-0 mt-0.5 text-xs text-white/80 font-medium truncate">
                🎯 Özel Öğrenci Koçluk &amp; Gelişim Takip Dosyası
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center cursor-pointer transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* --- TABS BAR --- */}
        <div className="flex gap-1.5 bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] px-4 py-2 overflow-x-auto shrink-0">
          {[
            { id: 'analytics', label: 'Başarı & Test Analizi', icon: BarChart3 },
            { id: 'weaknesses', label: 'Eksik Konu Analizi', icon: AlertTriangle, badge: weakTopics.length },
            { id: 'study_plan', label: 'Ders Planı & Görevler', icon: BookOpen, badge: studentAssignments.filter(a => a.status !== 'completed').length },
            { id: 'notes', label: 'Koçluk Notları & Tavsiye', icon: MessageSquare }
          ].map(t => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                }`}
              >
                <Icon size={15} />
                {t.label}
                {t.badge !== undefined && t.badge > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    active ? 'bg-white/25 text-white' : 'bg-[var(--color-border)] text-[var(--color-text)]'
                  }`}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* --- TAB CONTENT --- */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">

          {/* TAB 1: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="flex flex-col gap-5">
              {/* Top stat metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Genel Başarı Oranı</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-300 mt-1">%{overallSuccessRate}</div>
                </div>
                <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4 text-center">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">Çözülen Sınav Sayısı</div>
                  <div className="text-2xl font-black text-sky-600 dark:text-sky-300 mt-1">{totalSolved}</div>
                </div>
                <div className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/10 p-4 text-center">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-400">Doğru / Yanlış / Boş</div>
                  <div className="text-lg font-black mt-2">
                    <span className="text-emerald-500">{totalCorrect}D</span> · <span className="text-rose-500">{totalWrong}Y</span> · <span className="text-[var(--color-text-muted)]">{totalBlank}B</span>
                  </div>
                </div>
              </div>

              {/* Subject Breakdown */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                <h3 className="m-0 mb-3.5 text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                  <Award size={18} className="text-indigo-500" /> Ders Bazlı Performans
                </h3>
                {Object.keys(subjectStats).length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)] m-0">Henüz çözülmüş sınav verisi bulunmuyor.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {Object.entries(subjectStats).map(([sub, stat]) => {
                      const rate = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                      return (
                        <div key={sub}>
                          <div className="flex justify-between text-xs font-extrabold text-[var(--color-text)] mb-1">
                            <span>{sub}</span>
                            <span className={rate >= 70 ? 'text-emerald-500' : rate >= 50 ? 'text-amber-500' : 'text-rose-500'}>
                              %{rate} Başarı ({stat.correct}D / {stat.wrong}Y)
                            </span>
                          </div>
                          <div className="h-2 bg-[var(--color-surface-hover)] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${
                                rate >= 70 ? 'bg-emerald-500' : rate >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Solved Test History */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                <h3 className="m-0 mb-3.5 text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                  <FileText size={18} className="text-sky-500" /> Çözülen Son Sınavlar
                </h3>
                {studentSubs.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)] m-0">Henüz sınav çözülmemiş.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {studentSubs.slice(0, 5).map(s => {
                      const scorePct = s.scorePercentage !== undefined && s.scorePercentage !== null
                        ? Math.min(100, Math.max(0, Math.round(s.scorePercentage)))
                        : (s.totalQuestions && s.correctCount !== undefined
                          ? Math.min(100, Math.max(0, Math.round((s.correctCount / s.totalQuestions) * 100)))
                          : Math.min(100, Math.max(0, Math.round(s.score || 0))));
                      return (
                        <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)]">
                          <div>
                            <div className="font-extrabold text-xs sm:text-sm text-[var(--color-text)]">{s.title || 'Sınav'}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">{s.subject || 'Genel'} · {new Date(s.createdAt || Date.now()).toLocaleDateString('tr-TR')}</div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className={`font-black text-sm ${scorePct >= 70 ? 'text-emerald-500' : 'text-rose-500'}`}>%{scorePct}</span>
                            <span className="text-[11px] bg-sky-500/15 text-sky-600 dark:text-sky-300 px-2.5 py-0.5 rounded-full font-bold">
                              {s.correctCount || 0}D / {s.wrongCount || 0}Y
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: WEAKNESSES */}
          {activeTab === 'weaknesses' && (
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center gap-3">
                <AlertTriangle size={22} className="text-amber-500 shrink-0" />
                <div>
                  <h4 className="m-0 text-amber-600 dark:text-amber-300 text-sm font-black">Otomatik Yanlış &amp; Eksik Konu Analizi</h4>
                  <p className="m-0 mt-0.5 text-[var(--color-text-muted)] text-xs">Öğrencinin çözdüğü tüm testlerde en çok yanlış yaptığı konular öncelik sırasına göre listelenmiştir.</p>
                </div>
              </div>

              {weakTopics.length === 0 ? (
                <div className="text-center py-10 text-[var(--color-text-muted)]">
                  <CheckCircle2 size={38} className="text-emerald-500 mx-auto mb-2" />
                  <p className="m-0 font-bold text-sm">Harika! Öğrencinin biriken eksik veya yanlış konusu bulunmuyor.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {weakTopics.map((w, idx) => (
                    <div key={idx} className="rounded-2xl border border-rose-500/25 bg-[var(--color-surface-hover)] p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[10px] font-extrabold bg-rose-500/15 text-rose-500 px-2 py-0.5 rounded-full uppercase">
                            {w.subject}
                          </span>
                          <span className="text-[11px] font-black text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full">
                            {w.wrongCount} Yanlış
                          </span>
                        </div>
                        <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)] leading-snug">{w.topic}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNewSubject(w.subject);
                          setNewTopic(w.topic);
                          setActiveTab('study_plan');
                        }}
                        className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 cursor-pointer hover:bg-indigo-500/20 transition"
                      >
                        <Plus size={14} /> Bu Konuyu Ders Planına Ekle
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STUDY PLAN ASSIGNMENT */}
          {activeTab === 'study_plan' && (
            <div className="flex flex-col gap-5">
              {/* Assign Form */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-4 sm:p-5">
                <h3 className="m-0 mb-3 text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                  <Zap size={18} className="text-indigo-500" /> Öğrenciye Özel Konu Çalışma Görevi Atayın
                </h3>
                <form onSubmit={handleAddAssignment} className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      value={newSubject}
                      onChange={e => setNewSubject(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-bold outline-none"
                      required
                    >
                      <option value="">Ders Seçin...</option>
                      {Array.from(new Set([
                        ...(curriculumData?.subjects?.map(s => s.name) || []),
                        'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'Din Kültürü ve Ahlak Bilgisi', 'İngilizce', 'T.C. İnkılap Tarihi ve Atatürkçülük'
                      ])).filter(Boolean).map(subName => (
                        <option key={subName} value={subName}>{subName}</option>
                      ))}
                    </select>

                    <input
                      type="text"
                      placeholder="Konu Adı (Örn: Çarpanlar ve Katlar)"
                      value={newTopic}
                      onChange={e => setNewTopic(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs outline-none"
                      required
                    />

                    <div className="flex items-center gap-1.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3">
                      <Clock size={14} className="text-[var(--color-text-muted)] shrink-0" />
                      <input
                        type="number"
                        placeholder="Süre (dk)"
                        value={newDuration}
                        onChange={e => setNewDuration(e.target.value)}
                        className="w-full bg-transparent border-none outline-none py-2 text-xs text-[var(--color-text)]"
                      />
                    </div>

                    <input
                      type="date"
                      value={newDueDate}
                      onChange={e => setNewDueDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="self-end inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-black text-white shadow-sm cursor-pointer hover:brightness-105"
                  >
                    <Plus size={15} /> Görev Atayıp Öğrenciye Gönder
                  </button>
                </form>
              </div>

              {/* Current Assigned List */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                <h3 className="m-0 mb-3 text-sm font-black text-[var(--color-text)]">
                  Atanmış Çalışma Görevleri ({studentAssignments.length})
                </h3>
                {studentAssignments.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)] m-0">Henüz atanmış ders çalışma görevi yok.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {studentAssignments.map(a => {
                      const isDone = a.status === 'completed';
                      return (
                        <div key={a.id} className={`flex items-center justify-between p-3 rounded-xl border ${
                          isDone
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-[var(--color-surface-hover)] border-[var(--color-border)]'
                        }`}>
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white ${
                              isDone ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}>
                              <Check size={14} />
                            </div>
                            <div>
                              <div className={`font-extrabold text-xs text-[var(--color-text)] ${isDone ? 'line-through opacity-75' : ''}`}>{a.topic}</div>
                              <div className="text-[11px] text-[var(--color-text-muted)]">{a.subject} · {a.durationMinutes || 30} Dakika · Son Tarih: {a.dueDate || 'Belirtilmedi'}</div>
                            </div>
                          </div>
                          <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            isDone ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'
                          }`}>
                            {isDone ? 'Tamamlandı' : 'Devam Ediyor'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: COACHING NOTES & ADVICE */}
          {activeTab === 'notes' && (
            <form onSubmit={handleSaveNotes} className="flex flex-col gap-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-4">
                <h3 className="m-0 mb-1 text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                  <MessageSquare size={17} className="text-violet-500" /> Öğrenciye Özel Koçluk Notu &amp; Tavsiye
                </h3>
                <p className="m-0 mb-3 text-xs text-[var(--color-text-muted)]">Bu not öğrenci giriş yaptığında kendi panelinde en üstte görüntülenecektir.</p>
                <textarea
                  rows="4"
                  placeholder="Örn: Bu hafta Matematik soru çözümlerine ağırlık verilmeli. Yanlış analizlerini mutlaka incele..."
                  value={coachingNoteText}
                  onChange={e => setCoachingNoteText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs outline-none resize-y"
                />
              </div>

              {/* Weekly Focus */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-4">
                <h3 className="m-0 mb-2 text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                  <Target size={17} className="text-amber-500" /> Haftalık Ana Odak Noktası
                </h3>
                <input
                  type="text"
                  placeholder="Örn: Paragraf Çözüm Hızını Artırma & Problem Teknikleri"
                  value={weeklyFocusText}
                  onChange={e => setWeeklyFocusText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs outline-none"
                />
              </div>

              {/* Actionable Goals Checklist */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-4">
                <h3 className="m-0 mb-3 text-sm font-black text-[var(--color-text)]">
                  Haftalık Özel Koçluk Hedefleri ({noteGoals.length})
                </h3>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Yeni koçluk hedefi ekle (Örn: Cuma gününe kadar 2 deneme bitir)..."
                    value={newGoalText}
                    onChange={e => setNewGoalText(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs outline-none"
                  />
                  <button type="button" onClick={handleAddGoal} className="rounded-xl bg-indigo-600 text-white px-4 py-2 font-extrabold text-xs cursor-pointer hover:bg-indigo-500">
                    Ekle
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {noteGoals.map(g => (
                    <div key={g.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleToggleGoal(g.id)}>
                        <div className={`w-4 h-4 rounded border-2 border-indigo-500 flex items-center justify-center text-white ${g.done ? 'bg-indigo-500' : 'bg-transparent'}`}>
                          {g.done && <Check size={11} />}
                        </div>
                        <span className={`text-xs font-bold ${g.done ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text)]'}`}>{g.text}</span>
                      </div>
                      <button type="button" onClick={() => handleRemoveGoal(g.id)} className="text-rose-500 hover:text-rose-400 p-1 cursor-pointer">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div className="flex items-center justify-between gap-2 pt-1">
                {isSaved ? (
                  <span className="text-emerald-500 font-extrabold text-xs flex items-center gap-1">
                    <CheckCircle2 size={16} /> Koçluk Notları Başarıyla Kaydedildi!
                  </span>
                ) : <span />}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-black text-white shadow-md shadow-violet-500/25 cursor-pointer hover:brightness-105"
                >
                  <Send size={15} /> Koçluk Notunu Kaydet &amp; İlet
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
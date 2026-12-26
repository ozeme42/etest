import React, { useState, useMemo, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurriculum } from '../context/CurriculumContext';
import { useUser } from '../context/UserContext';
import { useEvaluation } from '../context/EvaluationContext';
import { migrateAllLocalDataToSupabase } from '../services/migrationService';
import { createFullBackup, restoreFullBackup } from '../services/backupService';
import {
  AlertCircle, Award, BarChart3, BookOpen, BookOpenCheck, Calendar, CheckCheck, CheckCircle, CheckCircle2, ClipboardCheck, Clock,
  Download, Eye, FileCheck, FolderTree, GraduationCap, Layers, RefreshCw,
  Scissors, ShieldCheck, Sparkles, Target, Upload, UploadCloud, UserCheck, Users
} from 'lucide-react';
import AdminHomeworkTracker from '../components/AdminHomeworkTracker';
import TeacherRemedialTracker from '../components/teacher/TeacherRemedialTracker';
const SummaryManagerPage = lazy(() => import('./SummaryManagerPage'));
const StudentResultsPage = lazy(() => import('./StudentResultsPage'));
import AdminAiSettingsTab from '../components/admin/AdminAiSettingsTab';
import AdminSystemMaintenance from '../features/admin-console/AdminSystemMaintenance';
import AdminCurriculumManager from '../features/admin-console/AdminCurriculumManager';
import AdminUserManager from '../features/admin-console/AdminUserManager';
import AdminTeacherMatrix from '../features/admin-console/AdminTeacherMatrix';
import { EmbeddedHubProvider } from '../components/v2/PageShell';
import { useWorkspace } from '../context/WorkspaceContext';
import SmartPullToRefresh from '../components/common/SmartPullToRefresh';
import { PageHeader, PageShell, StatCard } from '../components/v2';
import Modal from '../components/ui/Modal';
import './AdminDashboard.css';

const SUPABASE_FULL_BACKUP_SQL = `SELECT jsonb_build_object(
  'users', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.users t), '[]'::jsonb),
  'grades', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.grades t), '[]'::jsonb),
  'subjects', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.subjects t), '[]'::jsonb),
  'units', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.units t), '[]'::jsonb),
  'topics', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.topics t), '[]'::jsonb),
  'tracked_books', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.tracked_books t), '[]'::jsonb),
  'tracked_book_tests', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.tracked_book_tests t), '[]'::jsonb),
  'homeworks', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.homeworks t), '[]'::jsonb),
  'submissions', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.submissions t), '[]'::jsonb),
  'questions', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.questions t), '[]'::jsonb),
  'study_plans', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.study_plans t), '[]'::jsonb),
  'study_assignments', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.study_assignments t), '[]'::jsonb),
  'coaching_profiles', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.coaching_profiles t), '[]'::jsonb),
  'goals', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.goals t), '[]'::jsonb),
  'schedules', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.schedules t), '[]'::jsonb),
  'summaries', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.summaries t), '[]'::jsonb),
  'scales', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.scales t), '[]'::jsonb)
) AS full_backup_data;`;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('curriculum');
  const [isMigrating, setIsMigrating] = useState(false);
  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const [migrationLogs, setMigrationLogs] = useState([]);
  const [migrationStatus, setMigrationStatus] = useState('idle'); // 'idle', 'running', 'success', 'error'

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [restoreModalInfo, setRestoreModalInfo] = useState(null); // { stats } or null
  const [restoreError, setRestoreError] = useState(null);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedJsonText, setPastedJsonText] = useState('');
  const [isPastingRestore, setIsPastingRestore] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const handleDownloadBackup = async () => {
    setIsBackingUp(true);
    try {
      const stats = await createFullBackup();
      alert(`✅ Tam Yedek Başarıyla İndirildi!\n\n📊 İçerik Özeti:\n• ${stats.submissionCount} Sınav ve Test Sonucu\n• ${stats.userCount} Kullanıcı Hesabı\n• ${stats.questionCount} Soru Bankası Sorusu\n• ${stats.homeworkCount} Ödev & Görev\n• ${stats.bookCount} Kitap Takibi`);
    } catch (err) {
      alert(`❌ Yedek indirilirken hata oluştu: ${err.message}`);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreFromPastedText = async () => {
    if (!pastedJsonText.trim()) return;
    setIsPastingRestore(true);
    setRestoreError(null);
    try {
      const stats = await restoreFullBackup(pastedJsonText.trim());
      setRestoreModalInfo({ stats, fileName: 'Panodan Yapıştırılan Yedek' });
      setShowPasteModal(false);
      setPastedJsonText('');
    } catch (err) {
      setRestoreError(err.message);
    } finally {
      setIsPastingRestore(false);
    }
  };

  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const stats = await restoreFullBackup(text);
        setRestoreModalInfo({ stats, fileName: file.name });
        setRestoreError(null);
      } catch (err) {
        setRestoreError(err.message);
        setRestoreModalInfo(null);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // reset file input
  };

  const handleStartMigration = async () => {
    setIsMigrating(true);
    setMigrationStatus('running');
    setShowMigrationModal(true);
    setMigrationLogs([]);

    try {
      await migrateAllLocalDataToSupabase((msg, logs) => {
        setMigrationLogs([...logs]);
      });
      setMigrationStatus('success');
    } catch (err) {
      setMigrationStatus('error');
      setMigrationLogs(prev => [...prev, `❌ Hata: ${err.message}`]);
    } finally {
      setIsMigrating(false);
    }
  }; // 'curriculum', 'users', 'matrix', 'summaries', 'homeworks'
  const { data: curData } = useCurriculum();
  const { users } = useUser();
  const { submissions = [] } = useEvaluation();
  const { openStudentWorkspace, openOperations, openContentStudio, openStudentPreview } = useWorkspace();

  const students = useMemo(() => users.filter(u => u.role === 'student'), [users]);
  const teachers = useMemo(() => users.filter(u => u.role === 'teacher'), [users]);
  const pendingTeachers = useMemo(() => users.filter(u => u.role === 'teacher' && u.isApproved === false), [users]);
  const unassignedStudents = useMemo(() => students.filter(s => !s.teacherId || !teachers.some(t => t.id === s.teacherId)), [students, teachers]);

  const totalGrades = curData?.grades?.length || 0;
  const totalSubjects = curData?.subjects?.length || 0;
  const totalUnits = curData?.units?.length || 0;
  const totalTopics = curData?.topics?.length || 0;

  return (
    <SmartPullToRefresh>
      <PageShell maxWidth="max-w-7xl">
        <PageHeader
          title="Admin Kontrol Merkezi"
          subtitle="Müfredat Hiyerarşisi, Kullanıcı Yetkilendirmeleri, Öğretmen-Öğrenci Eşleşmeleri ve Sistem Yönetimi"
          icon={ShieldCheck}
          iconGradient="from-indigo-500 to-purple-600"
          backTo={null}
          actions={(
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
              <div className="admin-desktop-flex" style={{ alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => navigate('/meb-curriculum')}
                  title="2026-2027 MEB 5. Sınıf Haftalık Müfredat Rehberini açar"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105 cursor-pointer"
                >
                  <Clock size={14} /> MEB 5. Sınıf Haftalık Plan
                </button>
                <button
                  onClick={handleDownloadBackup}
                  disabled={isBackingUp}
                  title="Tüm verilerin (66 sınav, sorular, kullanıcılar, ödevler) eksiksiz .json yedeğini bilgisayara indirir"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <Download size={14} /> {isBackingUp ? 'İndiriliyor...' : 'Tam Yedek (.JSON)'}
                </button>

                <label
                  title="Daha önce indirilen .json yedeğini sisteme eksiksiz geri yükler"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105"
                >
                  <Upload size={14} /> Dosya Yükle (.JSON)
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleRestoreFile}
                    style={{ display: 'none' }}
                  />
                </label>

                <button
                  onClick={() => { setShowPasteModal(true); setRestoreError(null); }}
                  title="Kopyalanan JSON çıktısını direkt yapıştırarak geri yükler"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105"
                >
                  <ClipboardCheck size={14} /> JSON Yapıştır
                </button>

                <button
                  onClick={handleStartMigration}
                  disabled={isMigrating}
                  title="Tüm yerel verileri yeni Supabase veritabanına otomatik aktarır"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <UploadCloud size={15} /> {isMigrating ? 'Aktarılıyor...' : 'Supabase’e Aktar'}
                </button>

                {pendingTeachers.length > 0 && (
                  <button
                    onClick={() => setActiveTab('users')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-500"
                  >
                    <Clock size={14} /> {pendingTeachers.length} Onay Bekleyen
                  </button>
                )}

                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-extrabold text-emerald-500">
                  <CheckCircle2 size={14} /> Sistem Aktif
                </span>
              </div>

              <div className="admin-mobile-grid" style={{ width: '100%', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                <button
                  onClick={handleDownloadBackup}
                  disabled={isBackingUp}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-2 py-2.5 text-xs font-black text-white shadow-sm"
                >
                  <Download size={14} /> {isBackingUp ? 'İndiriliyor...' : 'Yedek İndir'}
                </button>

                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 px-2 py-2.5 text-xs font-black text-white shadow-sm">
                  <Upload size={14} /> Dosya Yükle
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleRestoreFile}
                    style={{ display: 'none' }}
                  />
                </label>

                <button
                  onClick={() => { setShowPasteModal(true); setRestoreError(null); }}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 px-2 py-2.5 text-xs font-black text-white shadow-sm"
                >
                  <ClipboardCheck size={14} /> JSON Yapıştır
                </button>

                <button
                  onClick={handleStartMigration}
                  disabled={isMigrating}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-2 py-2.5 text-xs font-black text-white shadow-sm"
                >
                  <UploadCloud size={14} /> {isMigrating ? 'İşleniyor...' : 'Bulut Aktar'}
                </button>
              </div>
            </div>
          )}
        />

        {/* 5 KPI METRIC CARDS */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Kayıtlı Kullanıcı"
            value={`${users.length} Kişi`}
            subtext={`${students.length} Öğrenci · ${teachers.length} Öğr.`}
            icon={Users}
            tone="sky"
          />
          <StatCard
            label="Öğrenci Sayısı"
            value={`${students.length} Öğrenci`}
            subtext={unassignedStudents.length > 0 ? `⚠️ ${unassignedStudents.length} Atanmamış` : '✅ Tümü Atanmış'}
            icon={GraduationCap}
            tone="violet"
          />
          <StatCard
            label="Aktif Öğretmen"
            value={`${teachers.length} Öğretmen`}
            subtext={pendingTeachers.length > 0 ? `⏳ ${pendingTeachers.length} Onay Bekliyor` : 'Tüm Kayıtlar Aktif'}
            icon={UserCheck}
            tone="emerald"
          />
          <StatCard
            label="Müfredat Kapsamı"
            value={`${totalGrades} Sınıf · ${totalSubjects} Ders`}
            subtext={`${totalUnits} Ünite · ${totalTopics} Konu`}
            icon={Layers}
            tone="rose"
          />
          <StatCard
            label="Çözülen Sınavlar"
            value={`${submissions.length} Sınav`}
            subtext="Öğrenci Değerlendirmeleri"
            icon={BarChart3}
            tone="amber"
            onClick={() => setActiveTab('results')}
          />
        </div>

        {/* ⚡ HIZLI YÖNETİM MODÜLLERİ & KISAYOLLAR */}
        <div className="admin-quick-actions-bar">
          <div className="admin-quick-actions-header">
            <span className="admin-quick-actions-title">⚡ Hızlı Yönetim Modülleri</span>
            <span className="admin-quick-actions-hint">Sık kullanılan ana modüllere tek tıkla doğrudan erişin</span>
          </div>
          <div className="admin-quick-actions-grid">
            <button onClick={() => navigate('/books')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#6366f1' }}>
                <Layers size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Kitap &amp; Soru Bankaları</span>
                <span className="admin-action-desc">Bumerang ve takip kitapları</span>
              </div>
            </button>

            <button onClick={() => navigate('/questions')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}>
                <BookOpenCheck size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Soru Bankası Havuzu</span>
                <span className="admin-action-desc">Merkezi soru arşivi ve ekleme</span>
              </div>
            </button>

            <button onClick={() => navigate('/approvals')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
                <CheckCheck size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Onay &amp; Değerlendirme</span>
                <span className="admin-action-desc">Sınav ve optik onay merkezi</span>
              </div>
            </button>

            <button onClick={() => navigate('/pdf-slicer')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(14, 165, 233, 0.12)', color: '#0ea5e9' }}>
                <Scissors size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">PDF Soru Kırpıcı</span>
                <span className="admin-action-desc">PDF'ten otomatik soru ayıklama</span>
              </div>
            </button>

            <button onClick={() => navigate('/homeworks')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(236, 72, 153, 0.12)', color: '#ec4899' }}>
                <FileCheck size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Ödev Dağıtım Merkezi</span>
                <span className="admin-action-desc">Genel ödev oluşturma ve takip</span>
              </div>
            </button>

            <button onClick={() => openStudentWorkspace()} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#6366f1' }}>
                <GraduationCap size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Öğrenci Çalışma Alanı</span>
                <span className="admin-action-desc">Tek öğrenci koçluk, program ve takip merkezi</span>
              </div>
            </button>

            <button onClick={() => openOperations('approvals')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(244, 63, 94, 0.12)', color: '#e11d48' }}>
                <ShieldCheck size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Operasyon &amp; Onay</span>
                <span className="admin-action-desc">Onaylar, ödevler, telafi ve optik denemeler</span>
              </div>
            </button>

            <button onClick={() => openContentStudio('books')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(6, 182, 212, 0.12)', color: '#0891b2' }}>
                <Layers size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">İçerik Stüdyosu</span>
                <span className="admin-action-desc">Kitap, soru bankası, özet ve yol haritaları</span>
              </div>
            </button>

            <button onClick={() => openStudentPreview()} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(14, 165, 233, 0.12)', color: '#0284c7' }}>
                <Eye size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Öğrenci Kokpiti (v2)</span>
                <span className="admin-action-desc">Öğrenci arayüzünü canlı olarak önizle</span>
              </div>
            </button>

            <button onClick={() => navigate('/meb-curriculum')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6' }}>
                <Calendar size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">MEB Konu Takip</span>
                <span className="admin-action-desc">Haftalık kazanım &amp; konu takvimleri</span>
              </div>
            </button>

            <button onClick={() => navigate('/konu-takibi')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#059669' }}>
                <Target size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Konu &amp; Soru Takibi</span>
                <span className="admin-action-desc">Kaynak kitap &amp; soru bankası analizi</span>
              </div>
            </button>

            <button onClick={() => navigate('/topic-matrix')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(16, 185, 129, 0.14)', color: '#059669' }}>
                <Target size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Tema Takip Matrisi</span>
                <span className="admin-action-desc">Çalışılan konu, soru, başarı % ve tek tık görev</span>
              </div>
            </button>

            <button onClick={() => navigate('/remedials')} className="admin-action-card">
              <div className="admin-action-icon" style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#d97706' }}>
                <Scissors size={18} />
              </div>
              <div className="admin-action-content">
                <span className="admin-action-title">Telafi &amp; Ustalık</span>
                <span className="admin-action-desc">Eksik kazanım telafi takip merkezi</span>
              </div>
            </button>
          </div>
        </div>

        {/* HIGH-TECH GLASS TAB NAVIGATION BAR */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-2 shadow-sm backdrop-blur-xl">
          {[
            { id: 'curriculum', label: 'Müfredat Hiyerarşisi', icon: FolderTree, count: `${totalGrades} Sınıf` },
            { id: 'users', label: 'Kullanıcılar & Onaylar', icon: Users, count: `${users.length}`, alert: pendingTeachers.length },
            { id: 'matrix', label: 'Öğretmen & Öğrenci Eşleşmeleri', icon: GraduationCap, count: `${teachers.length} Öğretmen`, alert: unassignedStudents.length },
            { id: 'remedials', label: '✂️ Atanan Telafi Testleri & Ustalık', icon: Scissors, count: 'Ustalık' },
            { id: 'homeworks', label: '📝 Atanan Ödevler & Görev Takibi', icon: BarChart3, count: 'Ödevler' },
            { id: 'ai_settings', label: '🤖 Yapay Zeka (AI) & API Ayarları', icon: Sparkles, count: 'Global' },
            { id: 'summaries', label: 'Ders Özetleri Modülü', icon: BookOpen, count: 'Editör' },
            { id: 'results', label: 'Tüm Sınav & Test Sonuçları', icon: Award, count: `${submissions.length} Sonuç` },
            { id: 'system', label: '🛡️ Sistem & Yedekleme', icon: ShieldCheck, count: 'Sağlık' },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {tab.count && (
                  <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]'
                  }`}>
                    {tab.count}
                  </span>
                )}
                {Boolean(tab.alert) && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                )}
              </button>
            );
          })}
        </div>

        {/* ACTIVE TAB CONTENT CONTAINER */}
        <div style={{ minHeight: 400 }}>
          {activeTab === 'curriculum' && <AdminCurriculumManager />}
          {activeTab === 'users' && <AdminUserManager />}
          {activeTab === 'matrix' && <AdminTeacherMatrix />}
          {activeTab === 'remedials' && (
            <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
              <TeacherRemedialTracker />
            </div>
          )}
          {activeTab === 'homeworks' && <AdminHomeworkTracker />}
          {activeTab === 'ai_settings' && <AdminAiSettingsTab />}
          {activeTab === 'summaries' && (
            <EmbeddedHubProvider>
              <Suspense fallback={<div className="py-8 text-center text-sm font-semibold text-[var(--color-text-muted)]">Yükleniyor...</div>}>
                <SummaryManagerPage />
              </Suspense>
            </EmbeddedHubProvider>
          )}
          {activeTab === 'results' && (
            <EmbeddedHubProvider>
              <Suspense fallback={<div className="py-8 text-center text-sm font-semibold text-[var(--color-text-muted)]">Yükleniyor...</div>}>
                <StudentResultsPage />
              </Suspense>
            </EmbeddedHubProvider>
          )}
          {activeTab === 'system' && (
            <AdminSystemMaintenance
              stats={{
                usersCount: users.length,
                studentsCount: students.length,
                teachersCount: teachers.length,
                pendingTeachersCount: pendingTeachers.length,
                gradesCount: totalGrades,
                subjectsCount: totalSubjects,
                unitsCount: totalUnits,
                topicsCount: totalTopics,
                submissionsCount: submissions.length
              }}
              isSyncing={isMigrating}
              onSyncSupabase={handleStartMigration}
              onDownloadBackup={handleDownloadBackup}
              onOpenFileUpload={() => document.querySelector('input[type="file"][accept=".json"]')?.click()}
              onOpenPasteModal={() => { setShowPasteModal(true); setRestoreError(null); }}
              onOpenStudio={() => openContentStudio('books')}
              onOpenOperations={() => openOperations('approvals')}
              onOpenTeacherWorkspace={() => openStudentWorkspace()}
            />
          )}
        </div>


        
        {/* ══════════ PASTE JSON & RESTORE / MIGRATION MODALS ══════════ */}
        <Modal
          isOpen={showPasteModal}
          onClose={() => setShowPasteModal(false)}
          title="JSON Metnini Yapıştırarak Geri Yükle"
          subtitle="Supabase'den veya başka bir kaynaktan kopyaladığınız JSON metnini buraya yapıştırın."
          icon={ClipboardCheck}
          iconGradient="from-sky-500 to-blue-600"
          maxWidth="max-w-2xl"
          footer={(
            <>
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs sm:text-sm font-bold cursor-pointer hover:brightness-95"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleRestoreFromPastedText}
                disabled={isPastingRestore || !pastedJsonText.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 text-white text-xs sm:text-sm font-black shadow-md shadow-sky-500/25 cursor-pointer hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPastingRestore ? 'Yükleniyor...' : '📥 Verileri Yükle & Uygula'}
              </button>
            </>
          )}
        >
          <div className="flex flex-col gap-4">
            {restoreError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs sm:text-sm font-bold">
                ⚠️ {restoreError}
              </div>
            )}

            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-extrabold text-sky-600 dark:text-sky-400">
                  ⚡ Supabase&apos;den Tüm Verileri Tek Tıkla Çekme SQL Kodu:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(SUPABASE_FULL_BACKUP_SQL);
                    setSqlCopied(true);
                    setTimeout(() => setSqlCopied(false), 2500);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-white text-xs font-extrabold cursor-pointer transition ${
                    sqlCopied ? 'bg-emerald-600' : 'bg-gradient-to-r from-sky-600 to-cyan-500'
                  }`}
                >
                  {sqlCopied ? '✅ SQL Kopyalandı!' : '📋 SQL Kodunu Kopyala'}
                </button>
              </div>

              <p className="m-0 text-xs text-[var(--color-text-muted)] leading-relaxed">
                <strong>Adımlar:</strong> Supabase ➔ <strong>SQL Editor</strong>&apos;e girin, bu kodu yapıştırıp <strong>Run</strong> deyin. Çıkan sonuç hücresine tıklayıp kopyalayın ve aşağıdaki kutucuğa yapıştırıp <strong>Verileri Yükle</strong>&apos;ye basın.
              </p>

              <pre className="m-0 p-3 rounded-xl bg-slate-950/90 text-sky-300 font-mono text-[11px] max-h-28 overflow-y-auto whitespace-pre-wrap break-words border border-white/10">
                {SUPABASE_FULL_BACKUP_SQL}
              </pre>
            </div>

            <textarea
              placeholder="Kopyaladığınız JSON metnini buraya yapıştırın (Ctrl + V)..."
              value={pastedJsonText}
              onChange={(e) => setPastedJsonText(e.target.value)}
              rows={9}
              className="w-full p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] font-mono text-xs resize-y outline-none focus:border-sky-500"
            />
          </div>
        </Modal>

        <Modal
          isOpen={Boolean(restoreModalInfo)}
          onClose={() => setRestoreModalInfo(null)}
          title="Yedek Başarıyla Geri Yüklendi!"
          subtitle={restoreModalInfo ? `Dosya: ${restoreModalInfo.fileName}` : ''}
          icon={CheckCheck}
          iconGradient="from-emerald-500 to-teal-600"
          maxWidth="max-w-lg"
          footer={(
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs sm:text-sm font-black shadow-md shadow-emerald-500/25 cursor-pointer hover:brightness-105"
            >
              🔄 Sayfayı Yenile &amp; Verileri Gör
            </button>
          )}
        >
          {restoreModalInfo && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-3.5">
              <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                <span className="text-[11px] text-[var(--color-text-muted)] block">Sınav &amp; Testler</span>
                <strong className="text-lg text-emerald-500">{restoreModalInfo.stats.submissionCount} Adet</strong>
              </div>
              <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                <span className="text-[11px] text-[var(--color-text-muted)] block">Kullanıcı Hesapları</span>
                <strong className="text-lg text-sky-500">{restoreModalInfo.stats.userCount} Kişi</strong>
              </div>
              <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                <span className="text-[11px] text-[var(--color-text-muted)] block">Soru Bankası</span>
                <strong className="text-lg text-violet-500">{restoreModalInfo.stats.questionCount} Soru</strong>
              </div>
              <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                <span className="text-[11px] text-[var(--color-text-muted)] block">Ödevler &amp; Kitaplar</span>
                <strong className="text-lg text-amber-500">{restoreModalInfo.stats.homeworkCount + restoreModalInfo.stats.bookCount} Adet</strong>
              </div>
            </div>
          )}
        </Modal>

        <Modal
          isOpen={Boolean(restoreError && !showPasteModal)}
          onClose={() => setRestoreError(null)}
          title="Geri Yükleme Hatası"
          icon={AlertCircle}
          iconGradient="from-rose-500 to-red-600"
          maxWidth="max-w-md"
          footer={(
            <button
              type="button"
              onClick={() => setRestoreError(null)}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-extrabold cursor-pointer hover:bg-rose-500"
            >
              Kapat
            </button>
          )}
        >
          <p className="m-0 text-sm text-[var(--color-text)] leading-relaxed">{restoreError}</p>
        </Modal>

        <Modal
          isOpen={showMigrationModal}
          onClose={() => { if (!isMigrating) setShowMigrationModal(false); }}
          closeOnEsc={!isMigrating}
          closeOnBackdrop={!isMigrating}
          title={migrationStatus === 'success' ? 'Aktarım Başarıyla Tamamlandı!' : 'Yeni Supabase’e Veri Aktarımı'}
          subtitle="Tarayıcınızdaki yerel veriler yeni veritabanına eşitleniyor"
          icon={migrationStatus === 'success' ? CheckCircle : UploadCloud}
          iconGradient={migrationStatus === 'success' ? 'from-emerald-500 to-teal-600' : 'from-indigo-500 to-violet-600'}
          maxWidth="max-w-xl"
          footer={(
            <>
              {migrationStatus === 'error' && (
                <button
                  type="button"
                  onClick={handleStartMigration}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white text-xs sm:text-sm font-black cursor-pointer"
                >
                  Tekrar Dene
                </button>
              )}
              {!isMigrating && (
                <button
                  type="button"
                  onClick={() => setShowMigrationModal(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  Kapat
                </button>
              )}
            </>
          )}
        >
          <div className="bg-slate-950 rounded-2xl p-4 max-h-64 overflow-y-auto font-mono text-xs text-slate-100 flex flex-col gap-1.5 border border-white/10">
            {migrationLogs.map((l, i) => (
              <div key={i} className={l.includes('❌') ? 'text-rose-400' : l.includes('✅') ? 'text-emerald-400' : l.includes('⚠️') ? 'text-amber-400' : 'text-slate-400'}>
                {l}
              </div>
            ))}
            {isMigrating && (
              <div className="text-indigo-400 flex items-center gap-1.5">
                <RefreshCw size={13} className="animate-spin" /> İşleniyor, lütfen bekleyin...
              </div>
            )}
          </div>
        </Modal>

      </PageShell>
    </SmartPullToRefresh>
  );
}

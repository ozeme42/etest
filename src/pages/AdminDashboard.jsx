import React, { useState, useMemo, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurriculum, naturalSort } from '../context/CurriculumContext';
import { useUser } from '../context/UserContext';
import { useEvaluation } from '../context/EvaluationContext';
import { dbAddUser } from '../services/supabaseService';
import { migrateAllLocalDataToSupabase } from '../services/migrationService';
import { createFullBackup, restoreFullBackup } from '../services/backupService';
import { ClipboardCheck, Download, Upload, FileCheck, CheckCheck } from 'lucide-react';
import { UploadCloud, Database, CheckCircle, AlertCircle } from 'lucide-react';
import {
  FolderTree, Trash2, Plus, ArrowRight, Edit, X, UserPlus, Check, Clock, Users,
  GraduationCap, ShieldCheck, FileJson, Search, BookOpen, Sparkles, CheckCircle2,
  AlertTriangle, Key, Copy, RefreshCw, Layers, ChevronRight, BarChart3, FileText,
  BookOpenCheck, Shield, UserCheck, Scissors
} from 'lucide-react';
import AdminHomeworkTracker from '../components/AdminHomeworkTracker';
import TeacherRemedialTracker from '../components/teacher/TeacherRemedialTracker';
const SummaryManagerPage = lazy(() => import('./SummaryManagerPage'));
const StudentResultsPage = lazy(() => import('./StudentResultsPage'));
import AdminAiSettingsTab from '../components/admin/AdminAiSettingsTab';
import SmartPullToRefresh from '../components/common/SmartPullToRefresh';
import { PageHeader, PageShell, StatCard } from '../components/v2';
import Modal from '../components/ui/Modal';
import { Award } from 'lucide-react';
import { buildDersligCurriculumImportJson } from '../data/derslig5Curriculum';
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
          </div>
        </div>

        {/* HIGH-TECH GLASS TAB NAVIGATION BAR */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-sm overflow-x-auto scrollbar-none">
          {[
            { id: 'curriculum', label: 'Müfredat Hiyerarşisi', icon: FolderTree, count: `${totalGrades} Sınıf` },
            { id: 'users', label: 'Kullanıcılar & Onaylar', icon: Users, count: `${users.length}`, alert: pendingTeachers.length },
            { id: 'matrix', label: 'Öğretmen & Öğrenci Eşleşmeleri', icon: GraduationCap, count: `${teachers.length} Öğretmen`, alert: unassignedStudents.length },
            { id: 'remedials', label: '✂️ Atanan Telafi Testleri & Ustalık', icon: Scissors, count: 'Ustalık' },
            { id: 'homeworks', label: '📝 Atanan Ödevler & Görev Takibi', icon: BarChart3, count: 'Ödevler' },
            { id: 'ai_settings', label: '🤖 Yapay Zeka (AI) & API Ayarları', icon: Sparkles, count: 'Global' },
            { id: 'summaries', label: 'Ders Özetleri Modülü', icon: BookOpen, count: 'Editör' },
            { id: 'results', label: 'Tüm Sınav & Test Sonuçları', icon: Award, count: `${submissions.length} Sonuç` },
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
          {activeTab === 'curriculum' && <CurriculumManager />}
          {activeTab === 'users' && <UserManager />}
          {activeTab === 'matrix' && <TeacherStudentMatrix />}
          {activeTab === 'remedials' && (
            <div style={{
              background: 'var(--color-surface)',
              border: '1.5px solid var(--color-border)',
              borderRadius: '1.5rem',
              padding: '1.25rem',
              boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.03)'
            }}>
              <TeacherRemedialTracker />
            </div>
          )}
          {activeTab === 'homeworks' && <AdminHomeworkTracker />}
          {activeTab === 'ai_settings' && <AdminAiSettingsTab />}
          {activeTab === 'summaries' && (
            <div style={{
              background: 'var(--color-surface)',
              border: '1.5px solid var(--color-border)',
              borderRadius: '1.5rem',
              padding: '1.25rem',
              boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.03)'
            }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Yükleniyor...</div>}>
                <SummaryManagerPage />
              </Suspense>
            </div>
          )}
          {activeTab === 'results' && (
            <div style={{
              background: 'var(--color-surface)',
              border: '1.5px solid var(--color-border)',
              borderRadius: '1.5rem',
              padding: '1.25rem',
              boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.03)'
            }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Yükleniyor...</div>}>
                <StudentResultsPage />
              </Suspense>
            </div>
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

/* ═══════════════════════════════════════════════════════════
   1. MÜFREDAT HİYERARŞİSİ & YÖNETİMİ COMPONENT (PRO MILLER FLOW)
═══════════════════════════════════════════════════════════ */
function CurriculumManager() {
  const { data, addGrade, addSubject, addUnit, addTopic, updateItem, deleteItem, bulkAddCurriculum } = useCurriculum();
  
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [mobileStep, setMobileStep] = useState('grade'); // 'grade' | 'subject' | 'unit' | 'topic'

  const [newItemName, setNewItemName] = useState('');
  const [jsonModal, setJsonModal] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [editModal, setEditModal] = useState({ open: false, type: '', typeLabel: '', id: '', name: '' });

  const sortedGrades = useMemo(() => [...(data.grades || [])].sort(naturalSort), [data.grades]);
  const filteredSubjects = useMemo(() => data.subjects.filter(s => s.gradeId === selectedGrade).sort(naturalSort), [data.subjects, selectedGrade]);
  const filteredUnits = useMemo(() => data.units.filter(u => u.subjectId === selectedSubject).sort(naturalSort), [data.units, selectedSubject]);
  const filteredTopics = useMemo(() => data.topics.filter(t => t.unitId === selectedUnit).sort(naturalSort), [data.topics, selectedUnit]);

  // Selected names for breadcrumb
  const currentGradeObj = data.grades.find(g => g.id === selectedGrade);
  const currentSubjectObj = data.subjects.find(s => s.id === selectedSubject);
  const currentUnitObj = data.units.find(u => u.id === selectedUnit);

  const handleAdd = (type, parentId, inputVal) => {
    const raw = inputVal || newItemName;
    if (!raw.trim()) return;
    
    const names = raw.split(',').map(n => n.trim()).filter(Boolean);
    
    names.forEach(name => {
      switch(type) {
        case 'grade': addGrade(name); break;
        case 'subject': addSubject(parentId, name); break;
        case 'unit': addUnit(parentId, name); break;
        case 'topic': addTopic(parentId, name); break;
        default: break;
      }
    });
    setNewItemName('');
  };

  const handleJsonImport = async () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (Array.isArray(parsed)) {
        await bulkAddCurriculum(parsed);
        setJsonModal(false);
        setJsonText('');
        alert('Müfredat başarıyla eklendi!');
      } else {
        alert('Geçersiz JSON formatı. En dışta bir dizi (array) olmalıdır.');
      }
    } catch (e) {
      alert('JSON parse hatası: ' + e.message);
    }
  };

  // Reusable Column Renders for Grade, Subject, Unit, Topic
  const renderGradeColumn = () => (
    <div style={{
      background: 'var(--color-surface)',
      border: '1.5px solid var(--color-border)',
      borderRadius: '1.25rem',
      padding: '1.15rem',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 460,
      height: '100%',
      boxSizing: 'border-box',
      boxShadow: '0 4px 16px -2px rgba(0, 0, 0, 0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-primary)', fontWeight: 900, fontSize: '0.85rem', textTransform: 'uppercase' }}>
          <FolderTree size={18} /> 1. Sınıflar / Düzeyler
        </div>
        <span style={{ fontSize: '0.7rem', fontWeight: 900, background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', padding: '0.15rem 0.55rem', borderRadius: 99, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
          {sortedGrades.length} Sınıf
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', minHeight: 280, maxHeight: 420, paddingRight: 4 }}>
        {sortedGrades.map(grade => {
          const count = data.subjects.filter(s => s.gradeId === grade.id).length;
          const isActive = selectedGrade === grade.id;
          return (
            <div
              key={grade.id}
              onClick={() => {
                setSelectedGrade(grade.id);
                setSelectedSubject(null);
                setSelectedUnit(null);
                setMobileStep('subject');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.65rem 0.85rem',
                borderRadius: '0.85rem',
                background: isActive ? 'linear-gradient(135deg, #4f46e5, #6366f1)' : 'var(--color-surface-hover)',
                border: isActive ? '1.5px solid #4338ca' : '1px solid var(--color-border)',
                color: isActive ? '#ffffff' : 'var(--color-text)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 4px 14px rgba(79, 70, 229, 0.25)' : 'none'
              }}
            >
              <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{grade.name}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, background: isActive ? 'rgba(0,0,0,0.2)' : 'var(--color-surface)', color: isActive ? '#ffffff' : 'var(--color-text-secondary)', padding: '0.15rem 0.45rem', borderRadius: 99, border: isActive ? 'none' : '1px solid var(--color-border)' }}>
                  {count} Ders
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditModal({ open: true, type: 'grades', typeLabel: 'Sınıf', id: grade.id, name: grade.name });
                  }}
                  style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                  title="Sınıfı Düzenle"
                >
                  <Edit size={13} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteItem('grades', grade.id); }}
                  style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                  title="Sınıfı Sil"
                >
                  <Trash2 size={14} />
                </button>
                <ArrowRight size={14} color={isActive ? '#ffffff' : 'var(--color-text-muted)'} />
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); const val = e.target.elements.addInput.value; handleAdd('grade', null, val); e.target.elements.addInput.value = ''; }}
        style={{ display: 'flex', gap: 6, marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)' }}
      >
        <input
          name="addInput"
          type="text"
          placeholder="+ Yeni Sınıf Ekle (Örn: 4. Sınıf)"
          style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none' }}
        />
        <button
          type="submit"
          style={{ padding: '0.55rem 0.85rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', border: 'none', color: 'white', fontWeight: 900, cursor: 'pointer' }}
        >
          <Plus size={16} />
        </button>
      </form>
    </div>
  );

  const renderSubjectColumn = () => (
    <div style={{
      background: 'var(--color-surface)',
      border: '1.5px solid var(--color-border)',
      borderRadius: '1.25rem',
      padding: '1.15rem',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 460,
      height: '100%',
      boxSizing: 'border-box',
      boxShadow: '0 4px 16px -2px rgba(0, 0, 0, 0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0284c7', fontWeight: 900, fontSize: '0.85rem', textTransform: 'uppercase' }}>
          <BookOpen size={18} /> 2. Dersler
        </div>
        {selectedGrade && (
          <span style={{ fontSize: '0.7rem', fontWeight: 900, background: 'rgba(2, 132, 199, 0.15)', color: '#0284c7', padding: '0.15rem 0.55rem', borderRadius: 99, border: '1px solid rgba(2, 132, 199, 0.3)' }}>
            {filteredSubjects.length} Ders
          </span>
        )}
      </div>

      {selectedGrade ? (
        <>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', minHeight: 280, maxHeight: 420, paddingRight: 4 }}>
            {filteredSubjects.length === 0 ? (
              <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontStyle: 'italic', margin: 'auto', textAlign: 'center' }}>Bu sınıfa ait henüz ders eklenmemiş.</p>
            ) : (
              filteredSubjects.map(subject => {
                const unitCount = data.units.filter(u => u.subjectId === subject.id).length;
                const isActive = selectedSubject === subject.id;
                return (
                  <div
                    key={subject.id}
                    onClick={() => {
                      setSelectedSubject(subject.id);
                      setSelectedUnit(null);
                      setMobileStep('unit');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '0.85rem',
                      background: isActive ? 'linear-gradient(135deg, #0284c7, #0ea5e9)' : 'var(--color-surface-hover)',
                      border: isActive ? '1.5px solid #0369a1' : '1px solid var(--color-border)',
                      color: isActive ? '#ffffff' : 'var(--color-text)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? '0 4px 14px rgba(2, 132, 199, 0.25)' : 'none'
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{subject.name}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, background: isActive ? 'rgba(0,0,0,0.2)' : 'var(--color-surface)', color: isActive ? '#ffffff' : 'var(--color-text-secondary)', padding: '0.15rem 0.45rem', borderRadius: 99, border: isActive ? 'none' : '1px solid var(--color-border)' }}>
                        {unitCount} Ünite
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditModal({ open: true, type: 'subjects', typeLabel: 'Ders', id: subject.id, name: subject.name });
                        }}
                        style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Dersi Düzenle"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteItem('subjects', subject.id); }}
                        style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Dersi Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                      <ArrowRight size={14} color={isActive ? '#ffffff' : 'var(--color-text-muted)'} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); const val = e.target.elements.addInput.value; handleAdd('subject', selectedGrade, val); e.target.elements.addInput.value = ''; }}
            style={{ display: 'flex', gap: 6, marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)' }}
          >
            <input
              name="addInput"
              type="text"
              placeholder="+ Ders ekle (Örn: Matematik)"
              style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none' }}
            />
            <button
              type="submit"
              style={{ padding: '0.55rem 0.85rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg,#0284c7,#0ea5e9)', border: 'none', color: 'white', fontWeight: 900, cursor: 'pointer' }}
            >
              <Plus size={16} />
            </button>
          </form>
        </>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem' }}>
          <ArrowRight size={24} style={{ opacity: 0.3, marginBottom: 8 }} />
          <p style={{ fontSize: '0.8rem', margin: 0 }}>Lütfen soldan bir sınıf seçin.</p>
        </div>
      )}
    </div>
  );

  const renderUnitColumn = () => (
    <div style={{
      background: 'var(--color-surface)',
      border: '1.5px solid var(--color-border)',
      borderRadius: '1.25rem',
      padding: '1.15rem',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 460,
      height: '100%',
      boxSizing: 'border-box',
      boxShadow: '0 4px 16px -2px rgba(0, 0, 0, 0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8b5cf6', fontWeight: 900, fontSize: '0.85rem', textTransform: 'uppercase' }}>
          <Layers size={18} /> 3. Üniteler
        </div>
        {selectedSubject && (
          <span style={{ fontSize: '0.7rem', fontWeight: 900, background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', padding: '0.15rem 0.55rem', borderRadius: 99, border: '1px solid rgba(139, 92, 246, 0.3)' }}>
            {filteredUnits.length} Ünite
          </span>
        )}
      </div>

      {selectedSubject ? (
        <>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', minHeight: 280, maxHeight: 420, paddingRight: 4 }}>
            {filteredUnits.length === 0 ? (
              <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontStyle: 'italic', margin: 'auto', textAlign: 'center' }}>Bu derse ait henüz ünite eklenmemiş.</p>
            ) : (
              filteredUnits.map(unit => {
                const topicCount = data.topics.filter(t => t.unitId === unit.id).length;
                const isActive = selectedUnit === unit.id;
                return (
                  <div
                    key={unit.id}
                    onClick={() => {
                      setSelectedUnit(unit.id);
                      setMobileStep('topic');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '0.85rem',
                      background: isActive ? 'linear-gradient(135deg, #7c3aed, #8b5cf6)' : 'var(--color-surface-hover)',
                      border: isActive ? '1.5px solid #6d28d9' : '1px solid var(--color-border)',
                      color: isActive ? '#ffffff' : 'var(--color-text)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? '0 4px 14px rgba(124, 58, 237, 0.25)' : 'none'
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{unit.name}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, background: isActive ? 'rgba(0,0,0,0.2)' : 'var(--color-surface)', color: isActive ? '#ffffff' : 'var(--color-text-secondary)', padding: '0.15rem 0.45rem', borderRadius: 99, border: isActive ? 'none' : '1px solid var(--color-border)' }}>
                        {topicCount} Konu
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditModal({ open: true, type: 'units', typeLabel: 'Ünite', id: unit.id, name: unit.name });
                        }}
                        style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Üniteyi Düzenle"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteItem('units', unit.id); }}
                        style={{ background: 'none', border: 'none', color: isActive ? '#ffffff' : 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Üniteyi Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                      <ArrowRight size={14} color={isActive ? '#ffffff' : 'var(--color-text-muted)'} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); const val = e.target.elements.addInput.value; handleAdd('unit', selectedSubject, val); e.target.elements.addInput.value = ''; }}
            style={{ display: 'flex', gap: 6, marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)' }}
          >
            <input
              name="addInput"
              type="text"
              placeholder="+ Ünite ekle (Örn: 1. Ünite - Çarpanlar)"
              style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none' }}
            />
            <button
              type="submit"
              style={{ padding: '0.55rem 0.85rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg,#7c3aed,#8b5cf6)', border: 'none', color: 'white', fontWeight: 900, cursor: 'pointer' }}
            >
              <Plus size={16} />
            </button>
          </form>
        </>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem' }}>
          <ArrowRight size={24} style={{ opacity: 0.3, marginBottom: 8 }} />
          <p style={{ fontSize: '0.8rem', margin: 0 }}>Lütfen soldan bir ders seçin.</p>
        </div>
      )}
    </div>
  );

  const renderTopicColumn = () => (
    <div style={{
      background: 'var(--color-surface)',
      border: '1.5px solid var(--color-border)',
      borderRadius: '1.25rem',
      padding: '1.15rem',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 460,
      height: '100%',
      boxSizing: 'border-box',
      boxShadow: '0 4px 16px -2px rgba(0, 0, 0, 0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f43f5e', fontWeight: 900, fontSize: '0.85rem', textTransform: 'uppercase' }}>
          <FileText size={18} /> 4. Konular
        </div>
        {selectedUnit && (
          <span style={{ fontSize: '0.7rem', fontWeight: 900, background: 'rgba(244, 63, 94, 0.15)', color: '#f43f5e', padding: '0.15rem 0.55rem', borderRadius: 99, border: '1px solid rgba(244, 63, 94, 0.3)' }}>
            {filteredTopics.length} Konu
          </span>
        )}
      </div>

      {selectedUnit ? (
        <>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', minHeight: 280, maxHeight: 420, paddingRight: 4 }}>
            {filteredTopics.length === 0 ? (
              <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontStyle: 'italic', margin: 'auto', textAlign: 'center' }}>Bu üniteye ait henüz konu eklenmemiş.</p>
            ) : (
              filteredTopics.map(topic => (
                <div
                  key={topic.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '0.85rem',
                    background: 'var(--color-surface-hover)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, lineHeight: 1.3 }}>{topic.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      onClick={() => setEditModal({ open: true, type: 'topics', typeLabel: 'Konu', id: topic.id, name: topic.name })}
                      style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      title="Konuyu Düzenle"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      onClick={() => deleteItem('topics', topic.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', padding: 2, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      title="Konuyu Sil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); const val = e.target.elements.addInput.value; handleAdd('topic', selectedUnit, val); e.target.elements.addInput.value = ''; }}
            style={{ display: 'flex', gap: 6, marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)' }}
          >
            <input
              name="addInput"
              type="text"
              placeholder="+ Konu ekle (virgülle çoklu)"
              style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none' }}
            />
            <button
              type="submit"
              style={{ padding: '0.55rem 0.85rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg,#f43f5e,#e11d48)', border: 'none', color: 'white', fontWeight: 900, cursor: 'pointer' }}
            >
              <Plus size={16} />
            </button>
          </form>
        </>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem' }}>
          <ArrowRight size={24} style={{ opacity: 0.3, marginBottom: 8 }} />
          <p style={{ fontSize: '0.8rem', margin: 0 }}>Lütfen soldan bir ünite seçin.</p>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* ACTION & BREADCRUMB BAR */}
      <div style={{
        background: 'var(--color-surface)',
        border: '1.5px solid var(--color-border)',
        borderRadius: '1.25rem',
        padding: '0.85rem 1.15rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 900, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            📍 Yol:
          </span>
          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: selectedGrade ? '#3b82f6' : 'var(--color-text-muted)', background: selectedGrade ? 'rgba(59, 130, 246, 0.15)' : 'var(--color-surface-hover)', padding: '0.2rem 0.55rem', borderRadius: '0.5rem', border: selectedGrade ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid var(--color-border)' }}>
            {currentGradeObj?.name || 'Sınıf Seçin'}
          </span>
          {selectedGrade && (
            <>
              <ChevronRight size={13} color="var(--color-text-muted)" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: selectedSubject ? '#0284c7' : 'var(--color-text-muted)', background: selectedSubject ? 'rgba(2, 132, 199, 0.15)' : 'var(--color-surface-hover)', padding: '0.2rem 0.55rem', borderRadius: '0.5rem', border: selectedSubject ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid var(--color-border)' }}>
                {currentSubjectObj?.name || 'Ders Seçin'}
              </span>
            </>
          )}
          {selectedSubject && (
            <>
              <ChevronRight size={13} color="var(--color-text-muted)" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: selectedUnit ? '#8b5cf6' : 'var(--color-text-muted)', background: selectedUnit ? 'rgba(139, 92, 246, 0.15)' : 'var(--color-surface-hover)', padding: '0.2rem 0.55rem', borderRadius: '0.5rem', border: selectedUnit ? '1px solid rgba(139, 92, 246, 0.3)' : '1px solid var(--color-border)' }}>
                {currentUnitObj?.name || 'Ünite Seçin'}
              </span>
            </>
          )}
        </div>

        <button
          onClick={() => setJsonModal(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '0.45rem 0.85rem',
            borderRadius: '0.75rem',
            background: 'rgba(59, 130, 246, 0.15)',
            border: '1.5px solid rgba(59, 130, 246, 0.35)',
            color: '#3b82f6',
            fontSize: '0.76rem',
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.15s'
          }}
        >
          <FileJson size={15} /> Toplu JSON Ekle
        </button>
      </div>

      {/* MOBILE STEP WIZARD BAR (NATIVE APP EXPERIENCE) */}
      <div className="admin-mobile-flex" style={{ gap: '0.45rem', overflowX: 'auto', paddingBottom: '0.25rem', scrollbarWidth: 'none' }}>
        <button
          onClick={() => setMobileStep('grade')}
          className={`admin-step-pill ${mobileStep === 'grade' ? 'active' : selectedGrade ? 'completed' : ''}`}
        >
          <FolderTree size={14} />
          <span>1. Sınıflar</span>
          {currentGradeObj && <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>({currentGradeObj.name})</span>}
        </button>
        
        <button
          onClick={() => selectedGrade && setMobileStep('subject')}
          disabled={!selectedGrade}
          className={`admin-step-pill ${mobileStep === 'subject' ? 'active' : selectedSubject ? 'completed' : ''}`}
          style={{ opacity: selectedGrade ? 1 : 0.45 }}
        >
          <BookOpen size={14} />
          <span>2. Dersler</span>
          {currentSubjectObj && <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>({currentSubjectObj.name})</span>}
        </button>

        <button
          onClick={() => selectedSubject && setMobileStep('unit')}
          disabled={!selectedSubject}
          className={`admin-step-pill ${mobileStep === 'unit' ? 'active' : selectedUnit ? 'completed' : ''}`}
          style={{ opacity: selectedSubject ? 1 : 0.45 }}
        >
          <Layers size={14} />
          <span>3. Üniteler</span>
          {currentUnitObj && <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>({currentUnitObj.name})</span>}
        </button>

        <button
          onClick={() => selectedUnit && setMobileStep('topic')}
          disabled={!selectedUnit}
          className={`admin-step-pill ${mobileStep === 'topic' ? 'active' : ''}`}
          style={{ opacity: selectedUnit ? 1 : 0.45 }}
        >
          <FileText size={14} />
          <span>4. Konular</span>
        </button>
      </div>

      {/* MOBILE SINGLE-STEP DRILLDOWN VIEW */}
      <div className="admin-mobile-only">
        {mobileStep === 'grade' && renderGradeColumn()}
        {mobileStep === 'subject' && (
          <div>
            <button
              onClick={() => setMobileStep('grade')}
              style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: '0.75rem', background: 'none', border: 'none', color: '#3b82f6', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer', padding: 0 }}
            >
              ‹ Sınıf Seçimine Dön ({currentGradeObj?.name})
            </button>
            {renderSubjectColumn()}
          </div>
        )}
        {mobileStep === 'unit' && (
          <div>
            <button
              onClick={() => setMobileStep('subject')}
              style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: '0.75rem', background: 'none', border: 'none', color: '#0284c7', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer', padding: 0 }}
            >
              ‹ Ders Seçimine Dön ({currentSubjectObj?.name})
            </button>
            {renderUnitColumn()}
          </div>
        )}
        {mobileStep === 'topic' && (
          <div>
            <button
              onClick={() => setMobileStep('unit')}
              style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: '0.75rem', background: 'none', border: 'none', color: '#8b5cf6', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer', padding: 0 }}
            >
              ‹ Ünite Seçimine Dön ({currentUnitObj?.name})
            </button>
            {renderTopicColumn()}
          </div>
        )}
      </div>

      {/* DESKTOP 4-COLUMN MILLER HIERARCHY GRID */}
      <div className="admin-desktop-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '1rem', alignItems: 'stretch', width: '100%', minWidth: 0 }}>
        {renderGradeColumn()}
        {renderSubjectColumn()}
        {renderUnitColumn()}
        {renderTopicColumn()}
      </div>

      {/* MODAL: MÜFREDAT ELEMANINI DÜZENLE */}
      <Modal
        isOpen={editModal.open}
        onClose={() => setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' })}
        title={`${editModal.typeLabel} Düzenle`}
        icon={Edit}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!editModal.name.trim()) return;
            await updateItem(editModal.type, editModal.id, editModal.name.trim());
            setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' });
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text-secondary)] uppercase mb-1.5">
              {editModal.typeLabel} Adı
            </label>
            <input
              type="text"
              value={editModal.name}
              onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
              autoFocus
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm font-bold outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' })}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] text-xs font-extrabold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black shadow-md shadow-indigo-500/25 cursor-pointer"
            >
              Kaydet
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: TOPLU JSON MÜFREDAT YÜKLE */}
      <Modal
        isOpen={jsonModal}
        onClose={() => setJsonModal(false)}
        title="Toplu JSON Müfredat Ekle"
        subtitle="Sınıf, Ders, Ünite ve Konu hiyerarşisini JSON formatında içe aktarın."
        icon={FileJson}
        iconGradient="from-sky-500 to-cyan-600"
        maxWidth="max-w-2xl"
        footer={(
          <>
            <button
              type="button"
              onClick={() => setJsonModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] text-xs font-extrabold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleJsonImport}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 text-white text-xs font-black shadow-md shadow-sky-500/25 cursor-pointer"
            >
              İçe Aktar
            </button>
          </>
        )}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap bg-[var(--color-surface-hover)] px-3 py-2 rounded-xl border border-[var(--color-border)]">
            <span className="text-[11px] font-extrabold text-[var(--color-text-muted)] uppercase">JSON Şablonu</span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setJsonText(buildDersligCurriculumImportJson())}
                className="text-xs px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-500 font-extrabold cursor-pointer"
              >
                Derslig 5. Sınıf (Tüm Bölümler)
              </button>
              <button
                type="button"
                onClick={() => setJsonText('[\n  {\n    "grade": "5. Sınıf",\n    "subjects": [\n      {\n        "name": "Matematik",\n        "units": [\n          {\n            "name": "1. Ünite - Doğal Sayılar",\n            "topics": [\n              "Doğal Sayıların Okunuşu ve Yazılışı",\n              "Milyonlar Bölüğü"\n            ]\n          }\n        ]\n      }\n    ]\n  }\n]')}
                className="text-xs px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-500 font-extrabold cursor-pointer"
              >
                Örnek Şablonu Doldur
              </button>
            </div>
          </div>

          <textarea
            rows={10}
            placeholder="Buraya JSON yapıştırın..."
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] font-mono text-xs outline-none resize-none focus:border-sky-500"
          />
        </div>
      </Modal>

    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   2. KULLANICI YÖNETİMİ & ONAYLAR COMPONENT (PRO TABLE & FILTERS)
═══════════════════════════════════════════════════════════ */
function UserManager() {
  const { users, addUser, updateUser, deleteUser } = useUser();
  const { data: curData } = useCurriculum();
  
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userFilter, setUserFilter] = useState('all'); // 'all', 'student', 'teacher', 'admin', 'pending'
  const [searchQuery, setSearchQuery] = useState('');
  
  const [formData, setFormData] = useState({ name: '', email: '', password: '123456', role: 'student', gradeId: '', teacherId: '', isApproved: true });

  const teachers = users.filter(u => u.role === 'teacher');
  const pendingTeachers = users.filter(u => u.role === 'teacher' && u.isApproved === false);

  const handleApproveTeacher = async (user) => {
    const updated = { ...user, isApproved: true };
    await updateUser(user.id, updated);
    await dbAddUser(updated);
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUserId(user.id);
      const matchedGrade = curData?.grades?.find(g => String(g.id) === String(user.gradeId) || String(g.id) === String(user.classId))
        || curData?.grades?.find(g => g.name === user.gradeId || g.name === user.grade || g.name === user.className);
      setFormData({
        name: user.name || '',
        email: user.email || '',
        password: user.password || '123456',
        role: user.role || 'student',
        gradeId: matchedGrade ? matchedGrade.id : (user.gradeId || curData?.grades?.[0]?.id || ''),
        teacherId: user.teacherId || '',
        isApproved: user.isApproved !== undefined ? user.isApproved : true
      });
    } else {
      setEditingUserId(null);
      setFormData({ 
        name: '', 
        email: '', 
        password: Math.random().toString(36).slice(-6), 
        role: 'student', 
        gradeId: curData?.grades?.[0]?.id || '', 
        teacherId: '', 
        isApproved: true 
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name) return;

    const selectedGradeId = formData.gradeId || curData?.grades?.[0]?.id || 'g1';
    const gradeObj = curData?.grades?.find(g => String(g.id) === String(selectedGradeId) || g.name === selectedGradeId);
    const gradeName = gradeObj ? gradeObj.name : selectedGradeId;

    const userPayload = {
      ...formData,
      gradeId: selectedGradeId,
      classId: selectedGradeId,
      grade: gradeName
    };

    if (editingUserId) {
      await updateUser(editingUserId, userPayload);
      await dbAddUser({ id: editingUserId, ...userPayload });
    } else {
      const newUser = await addUser(userPayload);
      if (newUser) await dbAddUser({ ...newUser, ...userPayload });
    }
    setShowModal(false);
  };

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      if (userFilter === 'student' && user.role !== 'student') return false;
      if (userFilter === 'teacher' && user.role !== 'teacher') return false;
      if (userFilter === 'admin' && user.role !== 'admin') return false;
      if (userFilter === 'pending' && !(user.role === 'teacher' && user.isApproved === false)) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = user.name?.toLowerCase().includes(q);
        const matchEmail = user.email?.toLowerCase().includes(q);
        const matchGrade = user.grade?.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchGrade) return false;
      }

      return true;
    });
  }, [users, userFilter, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* PENDING TEACHER APPROVALS ALERT CARD */}
      {pendingTeachers.length > 0 && (
        <div style={{
          background: 'rgba(245, 158, 11, 0.12)',
          border: '1.5px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '1.25rem',
          padding: '1.25rem',
          boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.85rem' }}>
            <Clock size={22} color="#f59e0b" />
            <h3 style={{ margin: 0, color: '#f59e0b', fontWeight: 900, fontSize: '1rem' }}>
              Onay Bekleyen Öğretmen Kayıtları ({pendingTeachers.length})
            </h3>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
            {pendingTeachers.map(teacher => (
              <div key={teacher.id} style={{
                background: 'var(--color-surface)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '0.85rem',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
              }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--color-text)', fontSize: '0.88rem' }}>{teacher.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>📧 {teacher.email}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    onClick={() => handleApproveTeacher(teacher)}
                    style={{
                      padding: '0.4rem 0.85rem',
                      borderRadius: '0.65rem',
                      background: 'linear-gradient(135deg, #059669, #10b981)',
                      border: 'none',
                      color: 'white',
                      fontSize: '0.78rem',
                      fontWeight: 900,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <Check size={14} /> Onayla
                  </button>
                  <button
                    onClick={() => deleteUser(teacher.id)}
                    style={{
                      padding: '0.4rem',
                      borderRadius: '0.65rem',
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      cursor: 'pointer'
                    }}
                    title="Talebi Reddet ve Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FILTER & SEARCH TOOLBAR */}
      <div style={{
        background: 'var(--color-surface)',
        border: '1.5px solid var(--color-border)',
        borderRadius: '1.25rem',
        padding: '1rem 1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.85rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
      }}>
        {/* Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
          {[
            { id: 'all', label: `Tümü (${users.length})` },
            { id: 'student', label: `Öğrenciler (${users.filter(u => u.role === 'student').length})` },
            { id: 'teacher', label: `Öğretmenler (${teachers.length})` },
            { id: 'admin', label: `Yöneticiler (${users.filter(u => u.role === 'admin').length})` },
            { id: 'pending', label: `Onay Bekleyen (${pendingTeachers.length})` },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setUserFilter(f.id)}
              style={{
                padding: '0.4rem 0.85rem',
                borderRadius: '0.65rem',
                fontSize: '0.76rem',
                fontWeight: 800,
                border: 'none',
                background: userFilter === f.id ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'var(--color-surface-hover)',
                color: userFilter === f.id ? '#ffffff' : 'var(--color-text-secondary)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Search & Add */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', minWidth: 200 }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              placeholder="İsim veya e-posta ara..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2.2rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
          <button
            onClick={() => handleOpenModal()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '0.55rem 1.15rem',
              borderRadius: '0.75rem',
              background: 'linear-gradient(135deg, #f43f5e, #e11d48)',
              border: 'none',
              color: 'white',
              fontSize: '0.8rem',
              fontWeight: 900,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(244, 63, 94, 0.35)'
            }}
          >
            <UserPlus size={16} /> Yeni Kullanıcı Ekle
          </button>
        </div>
      </div>

      {/* MOBILE USER CARDS LIST (NATIVE APP EXPERIENCE) */}
      <div className="admin-mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {filteredUsers.map(user => {
          const roleBadge = user.role === 'admin' 
            ? { bg: 'rgba(239, 68, 68, 0.15)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.3)', label: 'Yönetici' }
            : user.role === 'teacher'
            ? { bg: 'rgba(59, 130, 246, 0.15)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)', label: 'Öğretmen' }
            : { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)', label: 'Öğrenci' };

          const userGradeObj = curData?.grades?.find(g => String(g.id) === String(user.gradeId) || String(g.id) === String(user.classId))
            || curData?.grades?.find(g => g.name === user.gradeId || g.name === user.grade || g.name === user.className);
          const currentGradeVal = userGradeObj ? userGradeObj.id : (user.gradeId || '');

          return (
            <div key={user.id} className="admin-user-card">
              {/* Card Header: Avatar, Name, Role, Actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: roleBadge.bg, color: roleBadge.text, border: `1.5px solid ${roleBadge.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.9rem', flexShrink: 0 }}>
                    {user.name?.charAt(0) || 'U'}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 900, color: 'var(--color-text)', fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.email}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <span style={{ padding: '0.2rem 0.55rem', borderRadius: 99, fontSize: '0.7rem', fontWeight: 900, background: roleBadge.bg, color: roleBadge.text, border: `1px solid ${roleBadge.border}` }}>
                    {roleBadge.label}
                  </span>
                  <button
                    onClick={() => handleOpenModal(user)}
                    style={{ padding: '0.35rem', borderRadius: '0.5rem', background: 'var(--color-surface-hover)', border: '1px solid var(--color-border)', color: 'var(--color-text)', cursor: 'pointer' }}
                    title="Düzenle"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={() => deleteUser(user.id)}
                    style={{ padding: '0.35rem', borderRadius: '0.5rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', cursor: 'pointer' }}
                    title="Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Student Selectors (Grade & Teacher) */}
              {user.role === 'student' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: 'var(--color-surface-hover)', padding: '0.55rem', borderRadius: '0.75rem', border: '1px solid var(--color-border)' }}>
                  <div>
                    <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--color-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 2 }}>Sınıf:</span>
                    <select
                      value={currentGradeVal}
                      onChange={async (e) => {
                        const newGradeId = e.target.value;
                        const gradeObj = curData?.grades?.find(g => String(g.id) === String(newGradeId));
                        const gradeName = gradeObj ? gradeObj.name : newGradeId;
                        const updated = { ...user, gradeId: newGradeId, classId: newGradeId, grade: gradeName, className: gradeName };
                        await updateUser(user.id, updated);
                        await dbAddUser(updated);
                      }}
                      style={{ width: '100%', padding: '0.35rem 0.45rem', borderRadius: '0.5rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: 'var(--color-surface)', color: 'var(--color-text)', fontWeight: 800, outline: 'none' }}
                    >
                      <option value="">— Sınıf Seçin</option>
                      {curData.grades.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--color-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 2 }}>Öğretmen:</span>
                    <select
                      value={user.teacherId || ''}
                      onChange={async (e) => {
                        const updated = { ...user, teacherId: e.target.value || null };
                        await updateUser(user.id, updated);
                        await dbAddUser(updated);
                      }}
                      style={{ width: '100%', padding: '0.35rem 0.45rem', borderRadius: '0.5rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: user.teacherId ? 'var(--color-surface)' : 'rgba(245, 158, 11, 0.15)', color: user.teacherId ? 'var(--color-text)' : '#f59e0b', fontWeight: 800, outline: 'none' }}
                    >
                      <option value="">— Atanmamış</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.id}>👨‍🏫 {t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Card Footer: Password & Teacher Approval */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.35rem', borderTop: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', fontWeight: 700 }}>Şifre:</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '0.15rem 0.5rem', borderRadius: '0.45rem', fontFamily: 'monospace' }}>
                    🔑 {user.password || '123456'}
                  </span>
                </div>

                {user.role === 'teacher' && user.isApproved === false && (
                  <button
                    onClick={() => handleApproveTeacher(user)}
                    style={{ padding: '0.35rem 0.85rem', borderRadius: '0.65rem', background: 'linear-gradient(135deg, #059669, #10b981)', border: 'none', color: 'white', fontSize: '0.76rem', fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Check size={14} /> Onayla
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredUsers.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--color-text-muted)', background: 'var(--color-surface)', borderRadius: '1rem', border: '1px solid var(--color-border)' }}>
            <Users size={32} style={{ opacity: 0.3, margin: '0 auto 0.5rem auto' }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem' }}>Seçilen kriterlere uygun kullanıcı bulunamadı.</p>
          </div>
        )}
      </div>

      {/* DESKTOP USERS GLASS TABLE */}
      <div className="admin-desktop-only" style={{
        background: 'var(--color-surface)',
        border: '1.5px solid var(--color-border)',
        borderRadius: '1.25rem',
        boxShadow: '0 4px 20px -2px rgba(0,0,0,0.03)',
        overflowX: 'auto',
        padding: 0
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '950px' }}>
          <thead>
            <tr style={{ borderBottom: '1.5px solid var(--color-border)', background: 'var(--color-surface-hover)' }}>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Kullanıcı</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>E-Posta / Kullanıcı Adı</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Rol</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Sınıfı</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Bağlı Öğretmen</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Giriş Şifresi</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Durum</th>
              <th style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', textAlign: 'right' }}>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(user => {
              const roleBadge = user.role === 'admin' 
                ? { bg: 'rgba(239, 68, 68, 0.15)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.3)', label: 'Yönetici' }
                : user.role === 'teacher'
                ? { bg: 'rgba(59, 130, 246, 0.15)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)', label: 'Öğretmen' }
                : { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)', label: 'Öğrenci' };

              return (
                <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)', transition: 'background 0.15s' }}>
                  {/* User Initial + Name */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: roleBadge.bg, color: roleBadge.text, border: `1px solid ${roleBadge.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.85rem', flexShrink: 0 }}>
                        {user.name?.charAt(0) || 'U'}
                      </div>
                      <span style={{ fontWeight: 800, color: 'var(--color-text)', fontSize: '0.88rem' }}>{user.name}</span>
                    </div>
                  </td>

                  {/* Email */}
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--color-text-secondary)', fontSize: '0.82rem', fontWeight: 600 }}>
                    {user.email}
                  </td>

                  {/* Role */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <span style={{ display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: 99, fontSize: '0.72rem', fontWeight: 900, background: roleBadge.bg, color: roleBadge.text, border: `1px solid ${roleBadge.border}` }}>
                      {roleBadge.label}
                    </span>
                  </td>

                  {/* Grade Selector (Student) */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {user.role === 'student' ? (() => {
                      const userGradeObj = curData?.grades?.find(g => String(g.id) === String(user.gradeId) || String(g.id) === String(user.classId))
                        || curData?.grades?.find(g => g.name === user.gradeId || g.name === user.grade || g.name === user.className);
                      const currentGradeVal = userGradeObj ? userGradeObj.id : (user.gradeId || '');
                      return (
                        <select
                          value={currentGradeVal}
                          onChange={async (e) => {
                            const newGradeId = e.target.value;
                            const gradeObj = curData?.grades?.find(g => String(g.id) === String(newGradeId));
                            const gradeName = gradeObj ? gradeObj.name : newGradeId;
                            const updated = { ...user, gradeId: newGradeId, classId: newGradeId, grade: gradeName, className: gradeName };
                            await updateUser(user.id, updated);
                            await dbAddUser(updated);
                          }}
                          style={{ padding: '0.35rem 0.6rem', borderRadius: '0.55rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: currentGradeVal ? 'rgba(59, 130, 246, 0.15)' : 'var(--color-surface-hover)', color: currentGradeVal ? '#3b82f6' : 'var(--color-text-muted)', fontWeight: 800, cursor: 'pointer', outline: 'none' }}
                        >
                          <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>— Sınıf Seçin</option>
                          {curData.grades.map(g => (
                            <option key={g.id} value={g.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>{g.name}</option>
                          ))}
                        </select>
                      );
                    })() : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                  </td>

                  {/* Assigned Teacher (Student) */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {user.role === 'student' ? (
                      <select
                        value={user.teacherId || ''}
                        onChange={async (e) => {
                          const updated = { ...user, teacherId: e.target.value || null };
                          await updateUser(user.id, updated);
                          await dbAddUser(updated);
                        }}
                        style={{ padding: '0.35rem 0.6rem', borderRadius: '0.55rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: user.teacherId ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: user.teacherId ? '#3b82f6' : '#f59e0b', fontWeight: 800, cursor: 'pointer', outline: 'none' }}
                      >
                        <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>— Atanmamış</option>
                        {teachers.map(t => (
                          <option key={t.id} value={t.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>👨‍🏫 {t.name}</option>
                        ))}
                      </select>
                    ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                  </td>

                  {/* Password Pill */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 900, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '0.2rem 0.55rem', borderRadius: '0.45rem', fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Key size={11} /> {user.password || '123456'}
                    </span>
                  </td>

                  {/* Status (Teacher Approval) */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {user.role === 'teacher' ? (
                      user.isApproved !== false ? (
                        <span style={{ color: '#10b981', fontWeight: 800, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={14} /> Onaylı
                        </span>
                      ) : (
                        <span style={{ color: '#f59e0b', fontWeight: 800, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={14} /> Bekliyor
                        </span>
                      )
                    ) : (
                      <span style={{ color: '#10b981', fontWeight: 800, fontSize: '0.78rem' }}>Aktif</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        onClick={() => handleOpenModal(user)}
                        style={{ padding: '0.35rem', borderRadius: '0.5rem', background: 'var(--color-surface-hover)', border: '1px solid var(--color-border-input)', color: 'var(--color-text)', cursor: 'pointer' }}
                        title="Düzenle"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => deleteUser(user.id)}
                        style={{ padding: '0.35rem', borderRadius: '0.5rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', cursor: 'pointer' }}
                        title="Kullanıcıyı Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--color-text-muted)' }}>
                  <Users size={40} style={{ opacity: 0.3, margin: '0 auto 0.75rem auto' }} />
                  <p style={{ margin: 0, fontWeight: 700 }}>Seçilen kriterlere uygun kullanıcı bulunamadı.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL: KULLANICI EKLE / DÜZENLE */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingUserId ? 'Kullanıcıyı Düzenle' : 'Yeni Kullanıcı Ekle'}
        icon={UserPlus}
        iconGradient="from-rose-500 to-pink-600"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">Ad Soyad</label>
            <input
              type="text"
              placeholder="Örn: Ahmet Yılmaz"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none focus:border-rose-500"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">E-Posta / Kullanıcı Adı</label>
            <input
              type="text"
              placeholder="Örn: ahmet@okul.com"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none focus:border-rose-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">Rol</label>
              <select
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value, gradeId: e.target.value === 'student' ? formData.gradeId : '', teacherId: e.target.value === 'student' ? formData.teacherId : '' })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none cursor-pointer"
              >
                <option value="student" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Öğrenci</option>
                <option value="teacher" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Öğretmen</option>
                <option value="admin" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Yönetici (Admin)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">Giriş Şifresi</label>
              <input
                type="text"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-500 text-sm font-extrabold outline-none"
                required
              />
            </div>
          </div>

          {formData.role === 'student' && (
            <>
              <div>
                <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">Sınıfı</label>
                <select
                  value={formData.gradeId}
                  onChange={e => setFormData({ ...formData, gradeId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none cursor-pointer"
                  required
                >
                  <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Sınıf Seçiniz</option>
                  {curData.grades.map(g => <option key={g.id} value={g.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>{g.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[var(--color-text-secondary)] uppercase mb-1">Bağlı Öğretmen</label>
                <select
                  value={formData.teacherId}
                  onChange={e => setFormData({ ...formData, teacherId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-sm outline-none cursor-pointer"
                >
                  <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Bağlı Öğretmen Seçiniz (Opsiyonel)</option>
                  {teachers.map(t => <option key={t.id} value={t.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>{t.name} ({t.email})</option>)}
                </select>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] text-xs font-extrabold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-black shadow-md shadow-rose-500/25 cursor-pointer"
            >
              Kaydet
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   3. ÖĞRETMEN & ÖĞRENCİ EŞLEŞMELERİ COMPONENT (PRO MATRIX CARDS)
═══════════════════════════════════════════════════════════ */
function TeacherStudentMatrix() {
  const { users, updateUser } = useUser();
  const { data: curData } = useCurriculum();
  const { submissions = [] } = useEvaluation();
  const [searchQ, setSearchQ] = useState('');

  const teachers = useMemo(() => users.filter(u => u.role === 'teacher'), [users]);
  const students = useMemo(() => users.filter(u => u.role === 'student'), [users]);

  const handleAssignTeacher = async (studentId, teacherId) => {
    const student = users.find(u => u.id === studentId);
    if (student) {
      const updated = { ...student, teacherId: teacherId || null };
      await updateUser(studentId, updated);
      await dbAddUser(updated);
    }
  };

  const getGradeName = (gradeId) => {
    const grade = curData.grades.find(g => String(g.id) === String(gradeId) || g.name === gradeId);
    return grade ? grade.name : '—';
  };

  const unassignedStudents = useMemo(() => {
    return students.filter(s => !s.teacherId || !teachers.some(t => t.id === s.teacherId));
  }, [students, teachers]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* HEADER & SEARCH BAR */}
      <div style={{
        background: 'var(--color-surface)',
        border: '1.5px solid var(--color-border)',
        borderRadius: '1.25rem',
        padding: '1.25rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users color="var(--color-primary)" size={22} /> Öğretmen & Öğrenci Eşleşme Dağılımı
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            Hangi öğretmenin hangi öğrencileri olduğunu görün ve anlık olarak öğrenci aktarımı yapın.
          </p>
        </div>
        <div style={{ position: 'relative', minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            placeholder="Öğrenci veya öğretmen ara..."
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
            style={{ width: '100%', padding: '0.55rem 0.75rem 0.55rem 2.2rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.82rem', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* UNASSIGNED STUDENTS ALERT CARD */}
      {unassignedStudents.length > 0 && (
        <div style={{
          background: 'rgba(245, 158, 11, 0.12)',
          border: '1.5px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '1.25rem',
          padding: '1.25rem',
          boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚠️ Henüz Öğretmeni Atanmamış Öğrenciler ({unassignedStudents.length})
            </h4>
          </div>
          
          {/* MOBILE UNASSIGNED CARDS */}
          <div className="admin-mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {unassignedStudents.map(std => (
              <div key={std.id} style={{ background: 'var(--color-surface)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: '0.85rem', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, color: 'var(--color-text)', fontSize: '0.88rem' }}>{std.name}</span>
                  <span style={{ fontSize: '0.72rem', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', padding: '0.15rem 0.5rem', borderRadius: 99, fontWeight: 800 }}>
                    {getGradeName(std.gradeId)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                  <span>{std.email}</span>
                  <span style={{ fontWeight: 900, color: '#f59e0b', fontFamily: 'monospace' }}>🔑 {std.password || '123456'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 4, borderTop: '1px dashed rgba(245, 158, 11, 0.3)' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#f59e0b' }}>Öğretmen Ata:</span>
                  <select
                    value=""
                    onChange={e => handleAssignTeacher(std.id, e.target.value)}
                    style={{ flex: 1, padding: '0.35rem 0.55rem', borderRadius: '0.55rem', border: '1px solid rgba(245, 158, 11, 0.35)', fontSize: '0.75rem', background: 'var(--color-surface)', fontWeight: 800, color: '#f59e0b', cursor: 'pointer', outline: 'none' }}
                  >
                    <option value="">Öğretmen Seçiniz...</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>👨‍🏫 {t.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP UNASSIGNED TABLE */}
          <div className="admin-desktop-only" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(245, 158, 11, 0.35)', background: 'rgba(245, 158, 11, 0.2)' }}>
                  <th style={{ padding: '0.65rem 0.85rem', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Öğrenci Adı</th>
                  <th style={{ padding: '0.65rem 0.85rem', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Sınıfı</th>
                  <th style={{ padding: '0.65rem 0.85rem', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>E-Posta</th>
                  <th style={{ padding: '0.65rem 0.85rem', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Şifre</th>
                  <th style={{ padding: '0.65rem 0.85rem', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', textAlign: 'right' }}>Öğretmen Ata</th>
                </tr>
              </thead>
              <tbody>
                {unassignedStudents.map(std => (
                  <tr key={std.id} style={{ borderBottom: '1px solid rgba(245, 158, 11, 0.2)' }}>
                    <td style={{ padding: '0.65rem 0.85rem', fontWeight: 800, color: 'var(--color-text)', fontSize: '0.85rem' }}>{std.name}</td>
                    <td style={{ padding: '0.65rem 0.85rem', color: '#3b82f6', fontSize: '0.78rem', fontWeight: 700 }}>{getGradeName(std.gradeId)}</td>
                    <td style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-secondary)', fontSize: '0.78rem' }}>{std.email}</td>
                    <td style={{ padding: '0.65rem 0.85rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '0.15rem 0.45rem', borderRadius: 4, fontFamily: 'monospace', border: '1px solid rgba(245, 158, 11, 0.35)' }}>
                        🔑 {std.password || '123456'}
                      </span>
                    </td>
                    <td style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>
                      <select
                        value=""
                        onChange={e => handleAssignTeacher(std.id, e.target.value)}
                        style={{ padding: '0.35rem 0.65rem', borderRadius: '0.55rem', border: '1px solid rgba(245, 158, 11, 0.35)', fontSize: '0.75rem', background: 'var(--color-surface)', fontWeight: 800, color: '#f59e0b', cursor: 'pointer', outline: 'none' }}
                      >
                        <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Öğretmen Seçiniz...</option>
                        {teachers.map(t => (
                          <option key={t.id} value={t.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>👨‍🏫 {t.name}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TEACHER CARDS GRID */}
      {teachers.length === 0 ? (
        <div style={{
          background: 'var(--color-surface)',
          border: '1.5px dashed var(--color-border-input)',
          borderRadius: '1.25rem',
          padding: '3rem 1.5rem',
          textAlign: 'center',
          color: 'var(--color-text-muted)',
          fontWeight: 700
        }}>
          Sistemde henüz kayıtlı öğretmen bulunmuyor.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {teachers.map(teacher => {
            const teacherStudents = students.filter(s => s.teacherId === teacher.id && (!searchQ || s.name.toLowerCase().includes(searchQ.toLowerCase()) || s.email.toLowerCase().includes(searchQ.toLowerCase())));
            
            if (searchQ && teacherStudents.length === 0 && !teacher.name.toLowerCase().includes(searchQ.toLowerCase())) {
              return null;
            }

            return (
              <div key={teacher.id} style={{
                background: 'var(--color-surface)',
                border: '1.5px solid var(--color-border)',
                borderRadius: '1.25rem',
                padding: '1.25rem 1.5rem',
                boxShadow: '0 4px 16px -2px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem', boxShadow: '0 4px 14px rgba(99,102,241,0.25)' }}>
                      {teacher.name?.charAt(0) || 'Ö'}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: 'var(--color-text)' }}>{teacher.name}</h4>
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>📧 {teacher.email}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 900, background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '0.3rem 0.85rem', borderRadius: 99 }}>
                      🎓 {teacherStudents.length} Bağlı Öğrenci
                    </span>
                  </div>
                </div>

                {teacherStudents.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontStyle: 'italic', margin: '0.5rem 0' }}>Bu öğretmene henüz bağlı öğrenci bulunmuyor.</p>
                ) : (
                  <>
                    {/* MOBILE TEACHER STUDENTS LIST */}
                    <div className="admin-mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {teacherStudents.map(std => {
                        const solvedCount = submissions.filter(sub => sub.studentId === std.id).length;
                        return (
                          <div key={std.id} style={{ background: 'var(--color-surface-hover)', borderRadius: '0.85rem', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', border: '1px solid var(--color-border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontWeight: 800, color: 'var(--color-text)', fontSize: '0.85rem' }}>{std.name}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: '0.7rem', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', padding: '0.15rem 0.45rem', borderRadius: 99, fontWeight: 800 }}>
                                  {getGradeName(std.gradeId)}
                                </span>
                                <span style={{ fontSize: '0.7rem', fontWeight: 900, color: solvedCount > 0 ? '#10b981' : 'var(--color-text-muted)', background: 'var(--color-surface)', padding: '0.15rem 0.45rem', borderRadius: 99, border: '1px solid var(--color-border)' }}>
                                  {solvedCount} Sınav
                                </span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                              <span>{std.email}</span>
                              <span style={{ fontWeight: 800, color: '#f59e0b', fontFamily: 'monospace' }}>🔑 {std.password || '123456'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 4, borderTop: '1px solid var(--color-border)' }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>Öğretmeni Değiştir:</span>
                              <select
                                value={std.teacherId || ''}
                                onChange={e => handleAssignTeacher(std.id, e.target.value)}
                                style={{ flex: 1, padding: '0.35rem 0.5rem', borderRadius: '0.5rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: 'var(--color-surface)', color: 'var(--color-text)', fontWeight: 700, outline: 'none' }}
                              >
                                {teachers.map(t => (
                                  <option key={t.id} value={t.id}>👨‍🏫 {t.name}</option>
                                ))}
                                <option value="">Atanmamış Yap</option>
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* DESKTOP TEACHER STUDENTS TABLE */}
                    <div className="admin-desktop-only" style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '750px' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-hover)' }}>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Öğrenci Adı</th>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Sınıfı</th>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>E-Posta</th>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Giriş Şifresi</th>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>Çözülen Sınav</th>
                            <th style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-muted)', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', textAlign: 'right' }}>Öğretmeni Değiştir</th>
                          </tr>
                        </thead>
                        <tbody>
                          {teacherStudents.map(std => {
                            const solvedCount = submissions.filter(sub => sub.studentId === std.id).length;
                            return (
                              <tr key={std.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '0.65rem 0.85rem', fontWeight: 800, color: 'var(--color-text)', fontSize: '0.85rem' }}>{std.name}</td>
                                <td style={{ padding: '0.65rem 0.85rem' }}>
                                  <span style={{ fontSize: '0.72rem', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', padding: '0.2rem 0.55rem', borderRadius: 99, fontWeight: 800, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                                    {getGradeName(std.gradeId)}
                                  </span>
                                </td>
                                <td style={{ padding: '0.65rem 0.85rem', color: 'var(--color-text-secondary)', fontSize: '0.78rem' }}>{std.email}</td>
                                <td style={{ padding: '0.65rem 0.85rem' }}>
                                  <span style={{ fontSize: '0.72rem', fontWeight: 800, background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '0.15rem 0.45rem', borderRadius: 4, fontFamily: 'monospace', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                    🔑 {std.password || '123456'}
                                  </span>
                                </td>
                                <td style={{ padding: '0.65rem 0.85rem', fontWeight: 900, color: solvedCount > 0 ? '#10b981' : 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                                  {solvedCount}
                                </td>
                                <td style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>
                                  <select
                                    value={std.teacherId || ''}
                                    onChange={e => handleAssignTeacher(std.id, e.target.value)}
                                    style={{ padding: '0.35rem 0.6rem', borderRadius: '0.55rem', border: '1px solid var(--color-border-input)', fontSize: '0.75rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 700, cursor: 'pointer', outline: 'none' }}
                                  >
                                    {teachers.map(t => (
                                      <option key={t.id} value={t.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>👨‍🏫 {t.name}</option>
                                    ))}
                                    <option value="" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>Atanmamış Yap</option>
                                  </select>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

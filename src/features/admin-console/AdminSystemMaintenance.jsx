import React from 'react';
import { CheckCircle2, Database, Download, Layers, RefreshCw, ShieldCheck, Upload, UploadCloud } from 'lucide-react';

/**
 * Modular Admin System Health & Data Operations Panel.
 * Separates backup/sync/architecture diagnostics cleanly out of monolithic AdminDashboard JSX.
 */
export default function AdminSystemMaintenance({
  stats,
  isSyncing = false,
  onSyncSupabase,
  onDownloadBackup,
  onOpenFileUpload,
  onOpenPasteModal,
  onOpenStudio,
  onOpenOperations,
  onOpenTeacherWorkspace
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text-muted)]">
            <ShieldCheck size={15} className="text-emerald-500" /> Sistem Durumu
          </div>
          <div className="mt-2 flex items-center gap-2 text-lg font-black text-emerald-500">
            <CheckCircle2 size={18} /> Çalışıyor
          </div>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            Merkezi Workspace &amp; Modüler Hub Mimarisi Aktif
          </p>
        </div>

        <div className="rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text-muted)]">
            <Database size={15} className="text-indigo-500" /> Kullanıcı &amp; Rol Havuzu
          </div>
          <div className="mt-2 text-lg font-black text-[var(--color-text)]">
            {stats.usersCount} Hesap
          </div>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            {stats.studentsCount} Öğrenci · {stats.teachersCount} Öğretmen
          </p>
        </div>

        <div className="rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text-muted)]">
            <Layers size={15} className="text-violet-500" /> Müfredat Kapsamı
          </div>
          <div className="mt-2 text-lg font-black text-[var(--color-text)]">
            {stats.gradesCount} Sınıf · {stats.subjectsCount} Ders
          </div>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            {stats.unitsCount} Ünite · {stats.topicsCount} Konu
          </p>
        </div>

        <div className="rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text-muted)]">
            <RefreshCw size={15} className="text-sky-500" /> Ölçme &amp; Değerlendirme
          </div>
          <div className="mt-2 text-lg font-black text-[var(--color-text)]">
            {stats.submissionsCount} Kayıt
          </div>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            Onay bekleyen öğretmen: {stats.pendingTeachersCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
          <h3 className="text-sm font-black text-[var(--color-text)]">Veri Yedekleme &amp; Bulut Senkronizasyonu</h3>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            Tüm müfredat, kullanıcı, ödev ve sınav sonuçlarını JSON olarak yedekleyin veya Supabase ile eşitleyin.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onDownloadBackup}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-sm"
            >
              <Download size={14} /> Tam Yedek İndir (.JSON)
            </button>
            <button
              type="button"
              onClick={onOpenFileUpload}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3.5 py-2 text-xs font-extrabold text-sky-600 dark:text-sky-300"
            >
              <Upload size={14} /> Dosyadan Geri Yükle
            </button>
            <button
              type="button"
              onClick={onOpenPasteModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              JSON Yapıştır / SQL Çek
            </button>
            <button
              type="button"
              onClick={onSyncSupabase}
              disabled={isSyncing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-60"
            >
              <UploadCloud size={14} /> {isSyncing ? 'Aktarılıyor...' : "Supabase'e Aktar"}
            </button>
          </div>
        </div>

        <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
          <h3 className="text-sm font-black text-[var(--color-text)]">Birleşik Yönetim Merkezleri</h3>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            Dağınık sayfalar yerine alan bazlı konsollara doğrudan geçiş yapın.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenTeacherWorkspace}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/12 px-3.5 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300"
            >
              Öğrenci Çalışma Alanı
            </button>
            <button
              type="button"
              onClick={onOpenOperations}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-2 text-xs font-extrabold text-rose-600 dark:text-rose-300"
            >
              Operasyon &amp; Onay Merkezi
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/12 px-3.5 py-2 text-xs font-extrabold text-cyan-700 dark:text-cyan-300"
            >
              İçerik &amp; Müfredat Stüdyosu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

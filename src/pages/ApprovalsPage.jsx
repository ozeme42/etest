import React from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { EmptyState, PageHeader, PageShell, StatCard } from '../components/v2';
import ManualTestModal from '../components/ManualTestModal';
import {
  APPROVAL_SUBJECT_THEMES,
  useApprovalsCenter,
} from '../features/teacher-ops/hooks/useApprovalsCenter';

export default function ApprovalsPage() {
  const a = useApprovalsCenter();

  const statusPills = [
    {
      id: 'pending',
      label: '⏳ Onay Bekleyenler',
      count:
        a.activeMainTab === 'manual_tests'
          ? a.pendingManualTests.length
          : a.pendingManualMocks.length,
    },
    {
      id: 'approved',
      label: '✓ Onaylananlar',
      count:
        a.activeMainTab === 'manual_tests'
          ? a.enrichedManualTests.filter((t) => t.isApproved).length
          : a.enrichedManualMocks.filter((m) => m.isApproved).length,
    },
    {
      id: 'rejected',
      label: '❌ Reddedilenler',
      count:
        a.activeMainTab === 'manual_tests'
          ? a.enrichedManualTests.filter((t) => t.isRejected).length
          : a.enrichedManualMocks.filter((m) => m.isRejected).length,
    },
    {
      id: 'all',
      label: 'Tümü',
      count:
        a.activeMainTab === 'manual_tests'
          ? a.enrichedManualTests.length
          : a.enrichedManualMocks.length,
    },
  ];

  return (
    <PageShell maxWidth="max-w-7xl">
      {a.manualModalData.isOpen && (
        <ManualTestModal
          isOpen={a.manualModalData.isOpen}
          initialData={a.manualModalData.data}
          onClose={() => a.setManualModalData({ isOpen: false, data: null })}
          onSaved={() => a.setManualModalData({ isOpen: false, data: null })}
        />
      )}

      <PageHeader
        title="Onay Merkezi"
        subtitle="Öğrencilerinizin girdiği manuel test ve manuel deneme sınavı sonuçlarını inceleyip onaylayın"
        icon="🛡️"
        iconGradient="from-violet-600 via-purple-600 to-fuchsia-600"
        backTo={a.isAdmin ? '/admin' : '/teacher'}
        backLabel={a.isAdmin ? 'Yönetim Paneli' : 'Öğretmen Paneli'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => a.setManualModalData({ isOpen: true, data: null })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-black shadow-md shadow-indigo-500/25 hover:opacity-95 cursor-pointer"
            >
              <Plus size={15} /> Manuel Test Ekle
            </button>
            <button
              type="button"
              onClick={() => a.refreshSubmissions && a.refreshSubmissions(true)}
              disabled={a.isSyncing}
              title="Yenile & Senkronize Et"
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center hover:border-indigo-400 cursor-pointer"
            >
              <RefreshCw size={15} className={a.isSyncing ? 'animate-spin' : ''} />
            </button>
          </div>
        }
      />

      {/* 4 KPI StatCards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard
          label="Bekleyen Manuel Test"
          value={a.pendingManualTests.length}
          icon="📝"
          tone="violet"
        />
        <StatCard
          label="Bekleyen Deneme"
          value={a.pendingManualMocks.length}
          icon="📊"
          tone="amber"
        />
        <StatCard
          label="Toplam Onaylanan"
          value={a.totalApprovedCount}
          icon="✅"
          tone="emerald"
        />
        <StatCard
          label="Toplam Kayıt"
          value={a.enrichedManualTests.length + a.enrichedManualMocks.length}
          icon="🗂️"
          tone="sky"
        />
      </div>

      {/* Main Tabs & Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-3.5 sm:p-4 shadow-sm mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => a.setActiveMainTab('manual_tests')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                a.activeMainTab === 'manual_tests'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen size={15} /> Manuel Test Onayları ({a.pendingManualTests.length})
            </button>

            <button
              type="button"
              onClick={() => a.setActiveMainTab('manual_mocks')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                a.activeMainTab === 'manual_mocks'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <BarChart3 size={15} /> Manuel Deneme Onayları ({a.pendingManualMocks.length})
            </button>

            <button
              type="button"
              onClick={() => a.setActiveMainTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                a.activeMainTab === 'history'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 size={15} /> Onay Geçmişi ({a.totalApprovedCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Öğrenci, kitap veya deneme ara..."
                value={a.search}
                onChange={(e) => a.setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {a.activeMainTab === 'manual_tests' && (
              <select
                value={a.subjectFilter}
                onChange={(e) => a.setSubjectFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="all">Tüm Dersler</option>
                {Object.keys(APPROVAL_SUBJECT_THEMES).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}

            <select
              value={a.studentFilter}
              onChange={(e) => a.setStudentFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="all">Tüm Öğrenciler</option>
              {a.studentUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sub-filters & Batch approve */}
        {a.activeMainTab !== 'history' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {statusPills.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => a.setStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    a.statusFilter === pill.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {pill.label} ({pill.count})
                </button>
              ))}
            </div>

            {a.activeMainTab === 'manual_tests' &&
              a.pendingManualTests.length > 0 &&
              a.statusFilter === 'pending' && (
                <button
                  type="button"
                  onClick={a.handleBatchApproveTests}
                  disabled={a.isBatchApproving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck size={15} />
                  {a.isBatchApproving
                    ? 'Onaylanıyor...'
                    : `Tüm Testleri Onayla (${a.pendingManualTests.length})`}
                </button>
              )}

            {a.activeMainTab === 'manual_mocks' &&
              a.pendingManualMocks.length > 0 &&
              a.statusFilter === 'pending' && (
                <button
                  type="button"
                  onClick={a.handleBatchApproveMocks}
                  disabled={a.isBatchApproving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-black shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck size={15} />
                  {a.isBatchApproving
                    ? 'Onaylanıyor...'
                    : `Tüm Denemeleri Onayla (${a.pendingManualMocks.length})`}
                </button>
              )}
          </div>
        )}
      </div>

      {/* Content Grid */}
      {a.displayedList.length === 0 ? (
        <EmptyState
          icon="✨"
          title={
            a.activeMainTab === 'manual_tests'
              ? a.statusFilter === 'pending'
                ? 'Onay Bekleyen Manuel Test Bulunmuyor'
                : 'Filtreye Uygun Manuel Test Bulunamadı'
              : a.activeMainTab === 'manual_mocks'
              ? a.statusFilter === 'pending'
                ? 'Onay Bekleyen Manuel Deneme Bulunmuyor'
                : 'Filtreye Uygun Deneme Bulunamadı'
              : 'Onay Geçmişinde Kayıt Bulunamadı'
          }
          description={
            a.statusFilter === 'pending'
              ? 'Tebrikler! İncelenmeyi bekleyen hiçbir sonuç bulunmuyor.'
              : 'Arama ve filtre kriterlerinize uygun kayıt bulunamadı.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {a.displayedList.map((item) => {
            const isMock = item.itemType === 'mock';
            const dateStr =
              item.dateObj && !Number.isNaN(item.dateObj.getTime())
                ? item.dateObj.toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Belirtilmedi';
            const subConf =
              APPROVAL_SUBJECT_THEMES[item.subject] || APPROVAL_SUBJECT_THEMES['Genel Testler'];
            const isBusy = a.processingId === item.id;

            return (
              <div
                key={item.id}
                className={`relative overflow-hidden rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3 transition-opacity ${
                  item.isPending
                    ? isMock
                      ? 'border-amber-400/70'
                      : 'border-violet-400/70'
                    : 'border-slate-200 dark:border-slate-700'
                } ${isBusy ? 'opacity-60' : ''}`}
              >
                {item.isPending && (
                  <div
                    className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${
                      isMock ? 'from-amber-400 to-orange-500' : 'from-violet-500 to-fuchsia-500'
                    }`}
                  />
                )}

                <div className="space-y-3">
                  {/* Student & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-black shrink-0 ${
                          isMock
                            ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                            : 'bg-gradient-to-br from-indigo-500 to-violet-600'
                        }`}
                      >
                        {item.studentName?.charAt(0) || 'Ö'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-slate-800 dark:text-slate-100 truncate">
                          {item.studentName || 'Öğrenci'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                          <Calendar size={11} />
                          <span>{dateStr}</span>
                          {item.studentGrade && <span>• {item.studentGrade}. Sınıf</span>}
                        </div>
                      </div>
                    </div>

                    {item.isPending ? (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border shrink-0 ${
                          isMock
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                            : 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30'
                        }`}
                      >
                        ⏳ Bekliyor
                      </span>
                    ) : item.isRejected ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-black shrink-0">
                        ❌ Reddedildi
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-black shrink-0">
                        ✓ Onaylandı
                      </span>
                    )}
                  </div>

                  {/* Title & Book */}
                  <div>
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-50 leading-snug">
                      {item.testTitle || (isMock ? 'Genel Deneme Sınavı' : 'Manuel Test')}
                    </h4>
                    {item.bookTitle && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
                        <BookOpen size={12} className="text-indigo-500 shrink-0" />
                        <span className="truncate">{item.bookTitle}</span>
                        {item.unitTopic && <span className="truncate">• 📌 {item.unitTopic}</span>}
                      </div>
                    )}
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-1.5">
                    {isMock ? (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[11px] font-extrabold">
                        📊 Genel Deneme
                      </span>
                    ) : (
                      <>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                          📝 {item.totalQuestions} Soru
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${subConf.badgeCls}`}
                        >
                          {subConf.icon} {item.subject}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Metrics Grid */}
                  {!isMock ? (
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-1.5">
                        <div className="text-[10px] font-black text-emerald-600">DOĞRU</div>
                        <div className="text-sm font-black text-emerald-600">{item.correctCount || 0}</div>
                      </div>
                      <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 py-1.5">
                        <div className="text-[10px] font-black text-rose-500">YANLIŞ</div>
                        <div className="text-sm font-black text-rose-500">{item.wrongCount || 0}</div>
                      </div>
                      <div className="rounded-xl bg-slate-500/10 border border-slate-500/20 py-1.5">
                        <div className="text-[10px] font-black text-slate-500">BOŞ</div>
                        <div className="text-sm font-black text-slate-500">{item.emptyCount || 0}</div>
                      </div>
                      <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 py-1.5">
                        <div className="text-[10px] font-black text-sky-600">NET</div>
                        <div className="text-sm font-black text-sky-600">
                          {item.totalNet ??
                            ((item.correctCount || 0) - (item.wrongCount || 0) / 4).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    item.scores &&
                    Object.keys(item.scores).length > 0 && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-2.5">
                        <div className="text-[10px] font-black uppercase text-slate-400 mb-1.5">
                          Ders Bazlı Netler
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.entries(item.scores).map(([sName, sc]) => {
                            const netVal =
                              sc?.net ??
                              ((Number(sc?.d) || 0) - (Number(sc?.y) || 0) / 3).toFixed(2);
                            return (
                              <div
                                key={sName}
                                className="flex items-center justify-between px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                              >
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                  {sName}
                                </span>
                                <span className="font-black text-sky-600 dark:text-sky-400 shrink-0">
                                  {netVal}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )
                  )}

                  {item.rejectedReason && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400">
                      ⚠️ Neden: {item.rejectedReason}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-[10px] font-black uppercase text-slate-400">TOPLAM NET</div>
                    <div className="text-base font-black text-sky-600 dark:text-sky-400">
                      {item.totalNet ?? 0} Net
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => a.handleApproveItem(item)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-sm cursor-pointer"
                        >
                          <Check size={14} /> Onayla
                        </button>
                        <button
                          type="button"
                          onClick={() => a.handleRejectItem(item)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-extrabold cursor-pointer"
                        >
                          <X size={14} /> Reddet
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => a.handleApproveItem(item)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold cursor-pointer"
                      >
                        <Check size={13} /> Yeniden Onayla
                      </button>
                    )}

                    {!isMock && (
                      <button
                        type="button"
                        onClick={() => a.setManualModalData({ isOpen: true, data: item })}
                        title="Düzenle"
                        className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => a.handleDeleteItem(item)}
                      title="Sil"
                      className="p-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}

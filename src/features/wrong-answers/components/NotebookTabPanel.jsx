import React from 'react';
import { Camera, Plus, Search, CheckCircle2, Clock, Trash2, ZoomIn } from 'lucide-react';
import { SUBJECT_CONFIG, getSubjectBadge, isErrorResolved } from '../domain/wrongAnswersSelectors';
import { PaginationBar } from './PaginationBar';
import { EmptyState } from '../../../components/v2';

export function NotebookTabPanel({
  studentErrors = [],
  paginatedNotebookErrors = [],
  selectedSubject,
  setSelectedSubject,
  notebookStatusFilter,
  setNotebookStatusFilter,
  notebookSearchQuery,
  setNotebookSearchQuery,
  notebookPage,
  setNotebookPage,
  totalNotebookPages,
  totalNotebookCount,
  notebookPageSize,
  setNotebookPageSize,
  onOpenAddModal,
  onViewError,
  onToggleResolved,
  onDeleteError
}) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Camera size={18} />
          </div>
          <div>
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
              Görsel Hata Defterim ({studentErrors.length})
            </h3>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              Takıldığın veya yanlış yaptığın soruların fotoğrafını çek, çözüm ipucunu kaydet
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
        >
          <Plus size={14} /> Hata Fotoğrafı Ekle
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'active', label: '⏳ Çözülecek' },
            { id: 'resolved', label: '✅ Pekiştirildi' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setNotebookStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                notebookStatusFilter === f.id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
              }`}
            >
              {f.label}
            </button>
          ))}

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold outline-none cursor-pointer"
          >
            {Object.entries(SUBJECT_CONFIG).map(([k, cfg]) => (
              <option key={k} value={k}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative md:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="text"
            placeholder="Konu, not veya hata nedeni ara..."
            value={notebookSearchQuery}
            onChange={(e) => setNotebookSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Grid */}
      {paginatedNotebookErrors.length === 0 ? (
        <EmptyState
          icon={<Camera size={28} className="text-rose-500" />}
          title="Hata Defterinde Kayıt Bulunamadı"
          description="Yanlış yaptığın bir sorunun fotoğrafını çekerek kendi kişisel tekrar arşivini oluştur."
          action={
            <button
              type="button"
              onClick={() => onOpenAddModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus size={14} /> Hata Fotoğrafı Ekle
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {paginatedNotebookErrors.map((err) => {
            const badge = getSubjectBadge(err.subject);
            const resolved = isErrorResolved(err);
            return (
              <div
                key={err.id}
                onClick={() => onViewError(err)}
                className="group bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-indigo-400/60 rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all"
              >
                <div className="relative h-40 bg-[var(--color-surface)] border-b border-[var(--color-border)] flex items-center justify-center overflow-hidden">
                  {err.imageUrl ? (
                    <img
                      src={err.imageUrl}
                      alt={err.testTitle || 'Soru'}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="text-3xl opacity-40">📸</span>
                  )}
                  <span className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-slate-900/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn size={14} />
                  </span>
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${badge.pillClass}`}
                  >
                    {err.subject || 'Genel'}
                  </span>
                </div>

                <div className="p-3.5 flex flex-col gap-2 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        resolved
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {resolved ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                      {resolved ? 'Pekiştirildi' : 'Çözülecek'}
                    </span>
                    {err.questionNo && (
                      <span className="text-[11px] font-extrabold text-[var(--color-text-muted)]">
                        Soru #{err.questionNo}
                      </span>
                    )}
                  </div>

                  <h4 className="m-0 text-xs sm:text-sm font-extrabold text-[var(--color-text)] truncate">
                    {err.testTitle || 'Ödev / Deneme Sorusu'}
                  </h4>

                  {err.reason && (
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate">
                      {err.reason}
                    </span>
                  )}

                  {err.note && (
                    <p className="m-0 text-[11px] text-[var(--color-text-muted)] line-clamp-2">
                      {err.note}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 mt-auto border-t border-[var(--color-border)]">
                    <button
                      type="button"
                      onClick={(e) => onToggleResolved(err, e)}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                        resolved
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {resolved ? 'Geri Al' : 'Pekiştirildi'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onDeleteError(err.id, e)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationBar
        current={notebookPage}
        total={totalNotebookPages}
        totalCount={totalNotebookCount}
        pageSize={notebookPageSize}
        onPageSizeChange={setNotebookPageSize}
        onPageChange={setNotebookPage}
        label="soru"
      />
    </div>
  );
}

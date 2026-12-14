import React from 'react';
import {
  Play,
  Calendar,
  AlertTriangle,
  CheckSquare,
  Square,
  Trash2,
  LayoutGrid,
  List,
  ArrowUpDown,
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  Edit3,
} from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import { getBookColorObj } from '../domain/readingSelectors';
import CircularProgressRing from './CircularProgressRing';

export default function ToReadQueueTabPanel({
  books = [],
  totalToReadPages = 0,
  cumulativeRanges,
  duplicateCount = 0,
  viewMode,
  setViewMode,
  isSelectMode,
  setIsSelectMode,
  selectedBookIds,
  setSelectedBookIds,
  draggedBookId,
  dragOverBookId,
  isDark,
  isMobile = false,
  onOpenAdd,
  onOpenBulk,
  onOpenReorder,
  onOpenSchedule,
  onOpenEdit,
  onDeleteBook,
  onCleanDuplicates,
  onSelectAll,
  onToggleSelect,
  onDeleteSelected,
  onStartReading,
  onMoveBookOrder,
  onSetBookOrderRank,
  onPromptOrderRank,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) {
  if (books.length === 0) {
    return (
      <EmptyState
        icon="⏳"
        title="Okunacaklar listen boş"
        description="Gelecekte okumayı planladığın kitapları buraya ekleyerek sıraya dizebilir ve çalışma planına aktarabilirsin."
        actionLabel="+ Tek Kitap Ekle"
        onAction={() => onOpenAdd('to_read')}
        secondaryActionLabel="⚡ Toplu Kitap Ekle"
        onSecondaryAction={onOpenBulk}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Okuma Sırası = Okuma Planı Bilgilendirme Kartı */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-transparent p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-indigo-500 to-violet-500 text-white">
              ✨ Okuma Sırası = Okuma Planı
            </span>
            <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-300">
              Toplam {books.length} Kitap • {totalToReadPages.toLocaleString('tr-TR')} Sayfa
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-sm font-extrabold text-slate-900 dark:text-white">
            <span className="text-slate-600 dark:text-slate-300">Sırada İlk Okunacak:</span>
            <span className="text-pink-600 dark:text-pink-400 font-black">
              👑 #1 {books[0].title}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              ({books[0].totalPages} sf.)
            </span>
            {!isSelectMode && (
              <button
                type="button"
                onClick={() => onStartReading(books[0].id)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-extrabold cursor-pointer hover:brightness-105"
              >
                <Play size={10} fill="white" /> Hemen Başla
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            💡 Kitapları sıraya dizdiğinde okuma planın otomatik oluşur; sürükleyerek veya oklarla sıralayıp tek tıkla haftalık programa aktarabilirsin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenSchedule(books.map((b) => b.id))}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-md shadow-emerald-500/25 hover:brightness-105 shrink-0 cursor-pointer"
        >
          <Calendar size={15} /> 🚀 Bu Sırayla Plana Aktar
        </button>
      </div>

      {/* Mükerrer Kitap Bildirimi */}
      {duplicateCount > 0 && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
            <AlertTriangle size={16} className="text-amber-500 shrink-0" />
            <span>
              Listede <strong>{duplicateCount}</strong> adet yinelenen (kopya) kitap tespit edildi.
            </span>
          </div>
          <button
            type="button"
            onClick={onCleanDuplicates}
            className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-black hover:bg-amber-600 cursor-pointer"
          >
            🧹 Yinelenenleri Temizle ({duplicateCount})
          </button>
        </div>
      )}

      {/* Araç Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-black text-slate-900 dark:text-white m-0">
            ⏳ Okunacak Kitaplar
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
            {books.length} Kitap
          </span>
          {isSelectMode && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-pink-500/15 text-pink-600 dark:text-pink-300">
              {selectedBookIds.size} seçildi
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSelectMode ? (
            <>
              <button
                type="button"
                onClick={onSelectAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {selectedBookIds.size === books.length ? <CheckSquare size={14} /> : <Square size={14} />}
                {selectedBookIds.size === books.length ? 'Seçimi Kaldır' : 'Tümünü Seç'}
              </button>

              {selectedBookIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenSchedule(Array.from(selectedBookIds))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  <Calendar size={14} /> Seçilenleri Plana Ekle ({selectedBookIds.size})
                </button>
              )}

              <button
                type="button"
                disabled={selectedBookIds.size === 0}
                onClick={onDeleteSelected}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
              >
                <Trash2 size={14} /> Seçilenleri Sil ({selectedBookIds.size})
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSelectMode(false);
                  setSelectedBookIds(new Set());
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-500 dark:text-slate-400 cursor-pointer"
              >
                ✕ Vazgeç
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsSelectMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <CheckSquare size={14} /> Çoklu Seç / Sil
              </button>

              <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    viewMode === 'grid'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid size={13} /> Dairesel
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    viewMode === 'table'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <List size={13} /> Tablo
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenReorder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold cursor-pointer"
              >
                <ArrowUpDown size={14} /> ⚡ Kolay Sırala ({books.length})
              </button>

              <button
                type="button"
                onClick={onOpenBulk}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold cursor-pointer"
              >
                ⚡ Toplu Ekle
              </button>

              <button
                type="button"
                onClick={() => onOpenAdd('to_read')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Plus size={14} /> Yeni Ekle
              </button>
            </>
          )}
        </div>
      </div>

      {/* Grid / Tablo */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
          {books.map((book, idx) => {
            const rankInfo = cumulativeRanges.get(book.id) || {
              rank: idx + 1,
              startPage: 1,
              endPage: book.totalPages || 0,
            };
            const colorObj = getBookColorObj(book.color);
            const isFirst = rankInfo.rank === 1;
            const isSelected = selectedBookIds.has(book.id);
            const isDragOver = dragOverBookId === book.id && draggedBookId !== book.id;

            return (
              <div
                key={book.id}
                draggable={!isSelectMode}
                onDragStart={(e) => onDragStart(e, book.id)}
                onDragOver={(e) => onDragOver(e, book.id)}
                onDrop={(e) => onDrop(e, book.id)}
                onDragEnd={onDragEnd}
                onClick={() => {
                  if (isSelectMode) onToggleSelect(book.id);
                }}
                className={`relative rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col items-center text-center transition-all ${
                  isDragOver
                    ? 'border-2 border-dashed border-indigo-500 scale-[1.02] shadow-lg shadow-indigo-500/25'
                    : isSelected
                    ? 'border-2 border-pink-500 bg-pink-500/5 shadow-md'
                    : isFirst
                    ? 'border-2 border-amber-400/60 bg-white/95 dark:bg-slate-900/85 shadow-md'
                    : 'border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 shadow-sm'
                } ${isSelectMode ? 'cursor-pointer' : 'cursor-grab'} ${
                  draggedBookId === book.id ? 'opacity-45' : ''
                }`}
              >
                {/* Sıra ve Seçim Üst Şerit */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1 z-10">
                  <div className="flex items-center gap-1">
                    {isSelectMode ? (
                      <span className="p-1 rounded-lg bg-slate-100 dark:bg-white/10 text-pink-500">
                        {isSelected ? <CheckSquare size={15} /> : <Square size={15} />}
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPromptOrderRank(book, rankInfo.rank);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black cursor-pointer ${
                            isFirst
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                              : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                          }`}
                          title="Sıra numarası girmek için tıkla"
                        >
                          {isFirst ? '👑 #1' : `#${rankInfo.rank}`}
                        </button>
                        <select
                          value={rankInfo.rank}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => onSetBookOrderRank(book.id, parseInt(e.target.value, 10))}
                          className="text-[11px] font-extrabold px-1 py-0.5 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                          title="Sırayı değiştir"
                        >
                          {books.map((_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {i + 1}.
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>

                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-extrabold"
                    style={{ background: colorObj.light, color: colorObj.bg }}
                  >
                    {book.category || 'Roman'}
                  </span>
                </div>

                {/* Dairesel Kitap Özeti */}
                <div className="mt-7 mb-2.5 sm:mb-3">
                  <CircularProgressRing
                    pct={0}
                    size={isMobile ? 92 : 128}
                    stroke={isMobile ? 7 : 8}
                    color={colorObj.bg}
                    trackColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)'}
                    glow={false}
                  >
                    <div
                      className="w-full h-full rounded-full flex flex-col items-center justify-center"
                      style={{
                        background: isDark
                          ? `radial-gradient(circle, ${colorObj.light} 0%, rgba(15,23,42,0.75) 100%)`
                          : `radial-gradient(circle, ${colorObj.light} 0%, #ffffff 100%)`,
                      }}
                    >
                      <span className="text-xl leading-none">⏳</span>
                      <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                        {book.totalPages}
                      </span>
                      <span className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                        sayfa
                      </span>
                    </div>
                  </CircularProgressRing>
                </div>

                <div className="w-full mb-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white line-clamp-2 min-h-[2.4em] m-0">
                    {book.title}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                    {book.author ? `✍️ ${book.author}` : '—'}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[11px] font-extrabold mb-3">
                  Plan Aralığı: {rankInfo.startPage.toLocaleString('tr-TR')}–
                  {rankInfo.endPage.toLocaleString('tr-TR')}. sf
                </div>

                {!isSelectMode && (
                  <div className="w-full mt-auto space-y-2">
                    <button
                      type="button"
                      onClick={() => onStartReading(book.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-extrabold shadow-sm hover:brightness-105 cursor-pointer"
                    >
                      <Play size={12} fill="white" /> Okumaya Başla
                    </button>

                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveBookOrder(book.id, -1)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Yukarı Taşı"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === books.length - 1}
                          onClick={() => onMoveBookOrder(book.id, 1)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Aşağı Taşı"
                        >
                          <ArrowDown size={12} />
                        </button>
                        {!isFirst && (
                          <button
                            type="button"
                            onClick={() => onSetBookOrderRank(book.id, 1)}
                            className="p-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 cursor-pointer"
                            title="1. Sıraya Al"
                          >
                            <ArrowUpToLine size={12} />
                          </button>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(book)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 cursor-pointer"
                          title="Düzenle"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`"${book.title}" kitabını silmek istiyor musunuz?`)) {
                              onDeleteBook(book.id);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Sıra</th>
                <th className="py-3 px-3">Kitap &amp; Yazar</th>
                <th className="py-3 px-3 hidden sm:table-cell">Sayfa</th>
                <th className="py-3 px-3 hidden md:table-cell">Plan Aralığı</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-sm">
              {books.map((book, idx) => {
                const rankInfo = cumulativeRanges.get(book.id) || {
                  rank: idx + 1,
                  startPage: 1,
                  endPage: book.totalPages || 0,
                };
                const colorObj = getBookColorObj(book.color);
                const isFirst = rankInfo.rank === 1;
                return (
                  <tr
                    key={book.id}
                    draggable={!isSelectMode}
                    onDragStart={(e) => onDragStart(e, book.id)}
                    onDragOver={(e) => onDragOver(e, book.id)}
                    onDrop={(e) => onDrop(e, book.id)}
                    onDragEnd={onDragEnd}
                    className={`hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition ${
                      dragOverBookId === book.id && draggedBookId !== book.id
                        ? 'bg-indigo-500/10'
                        : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5">
                        {isSelectMode ? (
                          <button
                            type="button"
                            onClick={() => onToggleSelect(book.id)}
                            className="text-pink-500 cursor-pointer"
                          >
                            {selectedBookIds.has(book.id) ? (
                              <CheckSquare size={16} />
                            ) : (
                              <Square size={16} />
                            )}
                          </button>
                        ) : (
                          <GripVertical size={14} className="text-slate-400 cursor-grab" />
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-black ${
                            isFirst
                              ? 'bg-amber-500 text-white'
                              : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                          }`}
                        >
                          {isFirst ? '👑 1' : `#${rankInfo.rank}`}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {book.title}
                        </span>
                        <span
                          className="text-[11px] px-2 py-0.5 rounded-md font-extrabold"
                          style={{ background: colorObj.light, color: colorObj.bg }}
                        >
                          {book.category || 'Roman'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {book.author || 'Yazar belirtilmedi'}
                      </div>
                    </td>
                    <td className="py-3 px-3 hidden sm:table-cell text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      {book.totalPages} sf.
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell text-xs font-bold text-indigo-600 dark:text-indigo-300">
                      {rankInfo.startPage.toLocaleString('tr-TR')}–
                      {rankInfo.endPage.toLocaleString('tr-TR')} sf.
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onStartReading(book.id)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Başla
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveBookOrder(book.id, -1)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === books.length - 1}
                          onClick={() => onMoveBookOrder(book.id, 1)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(book)}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`"${book.title}" kitabını silmek istiyor musunuz?`)) {
                              onDeleteBook(book.id);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

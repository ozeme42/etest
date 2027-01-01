import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarPlus, Layers, Sparkles } from 'lucide-react';
import { PageShell, PageHeader } from '../components/v2';
import { showToast } from '../components/ui/Toast';
import { useCoachData } from '../features/study-coach/hooks/useCoachData';
import CoachPlanView from '../features/study-coach/components/CoachPlanView';
import { COACH_THRESHOLD_PCT } from '../features/study-coach/domain/coachPlan';
import { collectPendingScheduleEntries } from '../features/study-coach/domain/coachTransfer';
import {
  buildCoachSchedule,
  COACH_PLAN_PERIODS
} from '../features/study-coach/domain/coachSchedule';
import './CoachManagementPage.css';

export default function CoachManagementPage() {
  const navigate = useNavigate();
  const coach = useCoachData({ thresholdPct: COACH_THRESHOLD_PCT });
  const {
    plan,
    schoolTrack,
    bookTrack,
    readingTrack,
    activeRoadmap,
    isAssignedRoadmap,
    coachQueue,
    readingTask,
    transferredKeys
  } = coach;

  const [period, setPeriod] = useState('day');
  const stats = plan.stats;

  const schedule = useMemo(
    () => buildCoachSchedule(coachQueue, { period, readingTask }),
    [coachQueue, period, readingTask]
  );

  const pendingScheduleEntries = useMemo(
    () => collectPendingScheduleEntries(schedule, transferredKeys),
    [schedule, transferredKeys]
  );

  const handleStudied = (item) => {
    coach.markTopicStudied(item.topicKey);
    showToast(
      item.hasTests
        ? `"${item.topicName}" çalışıldı. Sıradaki adım: test çöz.`
        : `"${item.topicName}" tamamlandı.`,
      'success'
    );
  };

  const handleRemediated = (item) => {
    coach.markTopicRemediated(item.topicKey);
    showToast(`"${item.topicName}" tekrar edildi. Telafi testi sırada.`, 'success');
  };

  const handleOpenTest = (test) => {
    if (!test?.route) {
      showToast('Bu test için bağlantı bulunamadı.', 'error');
      return;
    }
    navigate(test.route, { state: { from: '/student/koc' } });
  };

  const handleOpenRoadmap = () => {
    navigate('/student/konu-takibi');
  };

  const handleOpenSchool = () => {
    navigate('/student/meb-curriculum');
  };

  const handleStudiedSchool = (item) => {
    if (!item?.topicKey) return;
    coach.markMebTopicStudied(item.topicKey, true);
    showToast(`"${item.title}" okul konusu çalışıldı olarak işaretlendi.`, 'success');
  };

  const handleOpenBookTest = (item) => {
    if (!item?.route) {
      showToast('Bu test için bağlantı bulunamadı.', 'error');
      return;
    }
    navigate(item.route, { state: { from: '/student/koc' } });
  };

  const handleOpenBook = (item) => {
    if (!item?.bookId) return;
    navigate(`/student/books/${encodeURIComponent(item.bookId)}`);
  };

  const handleOpenReading = (item) => {
    if (item?.bookId && !item.isStarted && coach.startReadingBook) {
      coach.startReadingBook(item.bookId);
    }
    navigate('/student/reading');
  };

  const handleAddToPlan = async (item, day) => {
    const ymd = day?.key || '';
    const res = await coach.addToWeeklyPlan(item, ymd);
    if (res?.error) {
      showToast('Görev ana sayfa planına aktarılamadı.', 'error');
      return;
    }
    if (!res?.added) {
      showToast('Bu görev zaten ana sayfadaki planda.', 'info');
      return;
    }
    const label = item?.title || item?.topicName || 'Görev';
    const dayLabel = day?.isToday ? 'bugünün' : `${day?.relativeLabel || 'seçilen günün'}`;
    showToast(`"${label}" ${dayLabel} planına aktarıldı.`, 'success');
  };

  const handleAddScheduleToPlan = async () => {
    if (pendingScheduleEntries.length === 0) {
      showToast('Bu planda aktarılacak yeni görev yok.', 'info');
      return;
    }
    const res = await coach.addManyToWeeklyPlan(pendingScheduleEntries);
    if (res?.error) {
      showToast('Görevler ana sayfa planına aktarılamadı.', 'error');
      return;
    }
    if (res.addedCount > 0) {
      const scopeLabel = period === 'day' ? 'günün' : period === 'week' ? 'haftanın' : 'ayın';
      showToast(
        `${scopeLabel} ${res.addedCount} görevi plana aktarıldı${res.skippedCount > 0 ? `, ${res.skippedCount} görev zaten plandaydı` : ''}.`,
        'success'
      );
      return;
    }
    showToast('Görünen görevler zaten ana sayfa planında.', 'info');
  };

  const bulkTransferLabel =
    period === 'day' ? 'Günü plana aktar' : period === 'week' ? 'Haftayı plana aktar' : 'Ayı plana aktar';
  const pendingTransferCount = pendingScheduleEntries.length;

  const handleOpenFocus = (item) => {
    if (!item) return;
    const title = item.topicName || item.title || '';
    navigate('/study-room', {
      state: {
        autoStartTask: {
          id: `coach_${item.track || 'roadmap'}_${item.topicKey || item.id}`,
          title,
          subject: item.subject?.name || '',
          topic: title,
          unit: item.unitName || '',
          taskType: 'konu',
          source: 'coach'
        }
      }
    });
  };

  const handlers = {
    onStudied: handleStudied,
    onRemediated: handleRemediated,
    onOpenTest: handleOpenTest,
    onOpenRoadmap: handleOpenRoadmap,
    onOpenSchool: handleOpenSchool,
    onStudiedSchool: handleStudiedSchool,
    onOpenBookTest: handleOpenBookTest,
    onOpenBook: handleOpenBook,
    onOpenReading: handleOpenReading,
    onOpenFocus: handleOpenFocus,
    onAddToPlan: handleAddToPlan
  };

  const sourceCards = [
    {
      key: 'school',
      emoji: '🏫',
      label: 'Okul Konuları',
      value:
        schoolTrack.totalCount > 0
          ? `${schoolTrack.studiedCount}/${schoolTrack.totalCount} konu`
          : 'Plan hazır değil',
      hint:
        schoolTrack.totalCount === 0
          ? 'MEB haftalık planı yükleniyor'
          : schoolTrack.currentWeekCount > 0
            ? `Bu hafta ${schoolTrack.currentWeekCount} konu var`
            : schoolTrack.overdueCount > 0
              ? `${schoolTrack.overdueCount} konu geride`
              : `${schoolTrack.remainingCount} konu kaldı`,
      pct: schoolTrack.progressPct,
      path: '/student/meb-curriculum'
    },
    {
      key: 'roadmap',
      emoji: '🗺️',
      label: `Yol Haritası${activeRoadmap && !isAssignedRoadmap ? ' (örnek)' : ''}`,
      value:
        stats.totalTopics > 0
          ? `${stats.doneCount}/${stats.totalTopics} konu`
          : 'Yol haritası yok',
      hint:
        stats.totalTopics === 0
          ? 'Atandığında plana eklenir'
          : stats.gapCount > 0
            ? `${stats.gapCount} eksik öncelikli`
            : activeRoadmap?.title || `${stats.queueCount} konu sırada`,
      pct: stats.progressPct,
      path: '/student/konu-takibi'
    },
    {
      key: 'questionBank',
      emoji: '📚',
      label: 'Soru Bankası',
      value:
        bookTrack.bookCount > 0
          ? `${bookTrack.solvedTests}/${bookTrack.totalTests} test`
          : 'Atanmış kitap yok',
      hint:
        bookTrack.bookCount > 0
          ? `${bookTrack.bookCount} kitap • ${bookTrack.completedBooks} bitti`
          : 'Öğretmen atadığında görünür',
      pct: bookTrack.progressPct,
      path: '/student/books'
    },
    {
      key: 'reading',
      emoji: '📖',
      label: 'Okuma Kitapları',
      value:
        readingTrack.totalBooks > 0
          ? `${readingTrack.completedCount}/${readingTrack.totalBooks} kitap`
          : 'Kitap eklenmedi',
      hint: readingTrack.current
        ? `Sırada: ${readingTrack.current.title}`
        : readingTrack.totalBooks > 0
          ? 'Tüm kitaplar okundu'
          : 'Okuma listene kitap ekle',
      pct: readingTrack.progressPct,
      path: '/student/reading',
      title: readingTrack.current?.title || ''
    }
  ];

  const hasWork = coachQueue.length > 0 || Boolean(readingTask);
  const hasAnyTrack =
    stats.totalTopics > 0 ||
    schoolTrack.totalCount > 0 ||
    bookTrack.bookCount > 0 ||
    readingTrack.totalBooks > 0;

  const actions = (
    <>
      <button
        type="button"
        className="coach-header-btn"
        onClick={() => navigate('/student/konu-takibi')}
      >
        <Layers size={15} aria-hidden="true" />
        Konu Takibim
      </button>
      <button
        type="button"
        className="coach-header-btn is-primary"
        onClick={() => navigate('/study-room')}
      >
        <BookOpen size={15} aria-hidden="true" />
        Çalışma Odası
      </button>
    </>
  );

  return (
    <PageShell maxWidth="max-w-4xl">
      <PageHeader
        title="Koç Yönetimi"
        subtitle="Okul konuların, yol haritan, soru bankaların ve okuma kitapların tek planda; günlük, haftalık ve aylık plan ilerlemene göre kendiliğinden güncellenir."
        icon="🧭"
        iconGradient="from-violet-500 to-indigo-600 shadow-indigo-500/30"
        actions={actions}
      />

      <section className="coach-sources" aria-label="Takip edilen kaynaklar">
        {sourceCards.map((card) => (
          <button
            key={card.key}
            type="button"
            className={`coach-source-card source-${card.key}`}
            onClick={() => navigate(card.path)}
            title={card.title || card.label}
          >
            <span className="coach-source-top">
              <span className="coach-source-emoji" aria-hidden="true">
                {card.emoji}
              </span>
              <span className="coach-source-label">{card.label}</span>
            </span>
            <strong className="coach-source-value">{card.value}</strong>
            <span className="coach-source-hint">{card.hint}</span>
            <span className="coach-source-bar" aria-hidden="true">
              <span
                style={{
                  width: `${Math.max(0, Math.min(100, Number(card.pct) || 0))}%`
                }}
              />
            </span>
          </button>
        ))}
      </section>

      <section className="coach-board">
        <div className="coach-board-head">
          <div className="coach-board-title-wrap">
            <h2>Çalışma Planı</h2>
            <p>
              Günde {schedule.dailySize} görev{readingTask ? ' + 1 okuma' : ''} · İlerledikçe
              otomatik güncellenir
            </p>
          </div>
          <div className="coach-period-tabs" role="tablist" aria-label="Plan dönemi">
            {COACH_PLAN_PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={period === p.key}
                className={`coach-period-tab ${period === p.key ? 'is-active' : ''}`}
                onClick={() => setPeriod(p.key)}
              >
                <strong>{p.label}</strong>
                <span>{p.hint}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="coach-board-strip">
          <span>{coachQueue.length} görev sırada</span>
          {stats.gapCount > 0 && (
            <span className="is-rose">{stats.gapCount} açık eksik</span>
          )}
          {stats.totalTopics === 0 && (
            <span>Yol haritası atanmamış</span>
          )}
          {readingTask && <span>Her gün okuma</span>}
          <button
            type="button"
            className="coach-bulk-transfer"
            onClick={handleAddScheduleToPlan}
            disabled={pendingTransferCount === 0}
            title={
              pendingTransferCount > 0
                ? `${pendingTransferCount} görevi tek seferde ana sayfa planına aktar`
                : 'Bu görünümdeki görevlerin tümü plana aktarıldı'
            }
          >
            <CalendarPlus size={14} aria-hidden="true" />
            {pendingTransferCount > 0 ? bulkTransferLabel : 'Tümü planda'}
            {pendingTransferCount > 0 && (
              <strong aria-label={`${pendingTransferCount} yeni görev`}>{pendingTransferCount}</strong>
            )}
          </button>
        </div>

        {hasWork ? (
          <>
            <CoachPlanView
              schedule={schedule}
              handlers={handlers}
              transferredKeys={transferredKeys}
            />
            {schedule.remainingCount > 0 && (
              <p className="coach-plan-more">
                Sırada {schedule.remainingCount} görev daha var; tamamladıkça sonraki günlere
                kayar.
              </p>
            )}
          </>
        ) : (
          <div className={`coach-empty-card ${hasAnyTrack ? 'is-success' : ''}`}>
            <div className={`coach-empty-icon ${hasAnyTrack ? 'is-success' : ''}`}>
              <Sparkles size={30} aria-hidden="true" />
            </div>
            <h2>{hasAnyTrack ? 'Sıradaki iş kalmadı 🎉' : 'Henüz takip edilecek iş yok'}</h2>
            <p>
              {hasAnyTrack
                ? 'Okul konuların, yol haritan, soru bankaların ve okuma kitapların tamam. Yeni bir iş eklendiğinde plan otomatik güncellenir.'
                : 'Okul konuların, yol haritan, atanmış soru bankaları ve okuma kitapların eklendiğinde koç planı otomatik hazırlanır.'}
            </p>
          </div>
        )}
      </section>
    </PageShell>
  );
}

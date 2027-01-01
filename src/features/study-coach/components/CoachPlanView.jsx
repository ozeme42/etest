import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Headphones,
  PlayCircle,
  RotateCcw
} from 'lucide-react';
import { buildCoachTaskRefKey } from '../domain/coachTransfer';

function RowShell({ item, title, onOpenTitle, meta, actions }) {
  return (
    <li className={`coach-plan-row track-${item.track || 'roadmap'}`}>
      <span className="coach-plan-emoji" aria-hidden="true">
        {item.subject?.emoji || item.subjectEmoji || '📚'}
      </span>
      <div className="coach-plan-main">
        <div className="coach-plan-title-row">
          {title ? (
            <button type="button" className="coach-plan-title" onClick={onOpenTitle}>
              {title}
            </button>
          ) : (
            <span className="coach-plan-title">{item.title}</span>
          )}
          {item.sourceLabel && (
            <span
              className={`coach-source-tag tone-${item.sourceTone || 'indigo'}`}
              title="Kaynak"
            >
              Kaynak: {item.sourceLabel}
            </span>
          )}
          <span className={`coach-stage-badge tone-${item.stageTone}`}>
            {item.track === 'roadmap' && item.isGap ? (
              <AlertTriangle size={12} aria-hidden="true" />
            ) : null}
            {item.stageBadge}
          </span>
        </div>
        <div className="coach-plan-meta">{meta}</div>
      </div>
      <div className="coach-plan-actions">{actions}</div>
    </li>
  );
}

function FocusButton({ item, onOpenFocus }) {
  if (!onOpenFocus || !item?.subject?.name) return null;
  const label = item.title || item.topicName || 'görev';
  return (
    <button
      type="button"
      className="coach-plan-icon-btn"
      onClick={() => onOpenFocus(item)}
      title="Çalışma Odası'nda bu göreve odaklan"
      aria-label={`${label} görevine odaklan`}
    >
      <Headphones size={15} aria-hidden="true" />
    </button>
  );
}

function TransferButton({ item, day, handlers, isTransferred }) {
  if (!handlers?.onAddToPlan) return null;
  return (
    <button
      type="button"
      className={`coach-plan-btn is-ghost coach-transfer-btn ${isTransferred ? 'is-added' : ''}`}
      disabled={Boolean(isTransferred)}
      onClick={() => handlers.onAddToPlan(item, day)}
      title={
        isTransferred
          ? 'Bu görev ana sayfadaki planda'
          : 'Bu görevi ana sayfadaki günlük plana aktar'
      }
    >
      {isTransferred ? (
        <CheckCircle2 size={14} aria-hidden="true" />
      ) : (
        <CalendarPlus size={14} aria-hidden="true" />
      )}
      {isTransferred ? 'Planda' : 'Plana aktar'}
    </button>
  );
}

function RoadmapRow({ item, handlers, day, isTransferred }) {
  const metaParts = [item.subject?.name, item.unitName].filter(Boolean);
  if (item.totalTests > 0) metaParts.push(`${item.solvedTests}/${item.totalTests} test`);

  const meta = (
    <>
      <span>{metaParts.join(' • ')}</span>
      {item.evaluationPct !== null && item.evaluationPct !== undefined && (
        <span className={item.isGap ? 'is-rose' : 'is-emerald'}>
          Son test %{item.evaluationPct}
        </span>
      )}
    </>
  );

  const actions = (
    <>
      <TransferButton
        item={item}
        day={day}
        handlers={handlers}
        isTransferred={isTransferred}
      />
      {item.stage === 'study' && (
        <button
          type="button"
          className="coach-plan-btn is-primary"
          onClick={() => handlers.onStudied(item)}
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          Çalıştım
        </button>
      )}
      {item.stage === 'remediate' && (
        <button
          type="button"
          className="coach-plan-btn is-warn"
          onClick={() => handlers.onRemediated(item)}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Tekrar ettim
        </button>
      )}
      {item.stage === 'practice' && item.nextTest && (
        <button
          type="button"
          className="coach-plan-btn is-primary"
          onClick={() => handlers.onOpenTest(item.nextTest, item)}
        >
          <PlayCircle size={14} aria-hidden="true" />
          {item.isGap ? 'Telafi testini çöz' : 'Testi çöz'}
        </button>
      )}
      <FocusButton item={item} onOpenFocus={handlers.onOpenFocus} />
    </>
  );

  return (
    <RowShell
      item={item}
      title={item.topicName}
      onOpenTitle={() => handlers.onOpenRoadmap(item)}
      meta={meta}
      actions={actions}
    />
  );
}

function SchoolRow({ item, handlers, day, isTransferred }) {
  const meta = (
    <>
      <span>
        {[item.subjectName, item.unitName].filter(Boolean).join(' • ')}
      </span>
      {item.weekLabel && (
        <span className={item.isOverdue ? 'is-rose' : ''}>{item.weekLabel}</span>
      )}
    </>
  );

  const actions = (
    <>
      <TransferButton
        item={item}
        day={day}
        handlers={handlers}
        isTransferred={isTransferred}
      />
      <button
        type="button"
        className="coach-plan-btn is-primary"
        onClick={() => handlers.onStudiedSchool(item)}
      >
        <CheckCircle2 size={14} aria-hidden="true" />
        Çalıştım
      </button>
      <FocusButton item={item} onOpenFocus={handlers.onOpenFocus} />
    </>
  );

  return (
    <RowShell
      item={item}
      title={item.title}
      onOpenTitle={() => handlers.onOpenSchool(item)}
      meta={meta}
      actions={actions}
    />
  );
}

function QuestionBankRow({ item, handlers, day, isTransferred }) {
  const meta = (
    <>
      <span>
        {[item.bookTitle, item.subjectName, item.unitName]
          .filter(Boolean)
          .join(' • ')}
      </span>
      {item.questionCount > 0 && <span>{item.questionCount} soru</span>}
    </>
  );

  const actions = (
    <>
      <TransferButton
        item={item}
        day={day}
        handlers={handlers}
        isTransferred={isTransferred}
      />
      {item.bookId && (
        <button
          type="button"
          className="coach-plan-btn is-ghost"
          onClick={() => handlers.onOpenBook(item)}
        >
          Kitabı aç
        </button>
      )}
      <button
        type="button"
        className="coach-plan-btn is-primary"
        onClick={() => handlers.onOpenBookTest(item)}
      >
        <PlayCircle size={14} aria-hidden="true" />
        Testi çöz
      </button>
    </>
  );

  return (
    <RowShell
      item={item}
      title={item.title}
      onOpenTitle={() => handlers.onOpenBookTest(item)}
      meta={meta}
      actions={actions}
    />
  );
}

function ReadingRow({ item, handlers, day, isTransferred }) {
  const meta = (
    <>
      <span>
        {['Okuma', `${item.currentPage}/${item.totalPages} sayfa`, item.author]
          .filter(Boolean)
          .join(' • ')}
      </span>
      {item.progressPct > 0 && <span className="is-emerald">%{item.progressPct}</span>}
    </>
  );

  const actions = (
    <>
      <TransferButton
        item={item}
        day={day}
        handlers={handlers}
        isTransferred={isTransferred}
      />
      <button
        type="button"
        className="coach-plan-btn is-primary"
        onClick={() => handlers.onOpenReading(item)}
      >
        <PlayCircle size={14} aria-hidden="true" />
        {item.isStarted ? 'Okumaya devam et' : 'Okumaya başla'}
      </button>
    </>
  );

  return (
    <RowShell
      item={item}
      title={item.title}
      onOpenTitle={() => handlers.onOpenReading(item)}
      meta={meta}
      actions={actions}
    />
  );
}

function PlanRow({ item, handlers, day, transferredKeys }) {
  if (!item) return null;
  const isTransferred = Boolean(
    transferredKeys && transferredKeys.has?.(buildCoachTaskRefKey(item))
  );
  const shared = { item, handlers, day, isTransferred };
  if (item.track === 'school') return <SchoolRow {...shared} />;
  if (item.track === 'questionBank') return <QuestionBankRow {...shared} />;
  if (item.track === 'reading') return <ReadingRow {...shared} />;
  return <RoadmapRow {...shared} />;
}

function DayBlock({
  day,
  showHeader = true,
  compact = false,
  handlers,
  transferredKeys
}) {
  if (!day) return null;
  return (
    <section
      className={`coach-day ${day.isToday ? 'is-today' : ''} ${compact ? 'is-compact' : ''}`}
    >
      {showHeader && (
        <div className="coach-day-head">
          <div className="coach-day-title">
            <strong>{day.relativeLabel}</strong>
            <span>{day.dateLabel}</span>
          </div>
          <span className="coach-day-count">{day.items.length} görev</span>
        </div>
      )}
      {day.items.length > 0 ? (
        <ul className="coach-plan-list">
          {day.items.map((item) => (
            <PlanRow
              key={item.id}
              item={item}
              day={day}
              handlers={handlers}
              transferredKeys={transferredKeys}
            />
          ))}
        </ul>
      ) : (
        <p className="coach-day-empty">Bu gün için planlanan görev yok.</p>
      )}
    </section>
  );
}

function WeekBlock({ week, defaultOpen, handlers, transferredKeys }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  return (
    <section className={`coach-week ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="coach-week-head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="coach-week-title">
          <strong>{week.label}</strong>
          <span>{week.rangeLabel}</span>
        </div>
        <div className="coach-week-subjects">
          {week.subjectSummary.map((s) => (
            <span key={s.id} className="coach-week-subj" title={s.name}>
              <span aria-hidden="true">{s.emoji}</span>
              {s.count}
            </span>
          ))}
        </div>
        <span className="coach-week-count">{week.items.length} görev</span>
        <ChevronDown size={16} className="coach-week-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="coach-week-body">
          {week.items.length === 0 ? (
            <p className="coach-day-empty">Bu hafta için planlanan görev yok.</p>
          ) : (
            week.days.map((day) => (
              <DayBlock
                key={day.key}
                day={day}
                compact
                handlers={handlers}
                transferredKeys={transferredKeys}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
}

export default function CoachPlanView({ schedule, handlers, transferredKeys }) {
  if (!schedule) return null;

  if (schedule.period === 'day') {
    return (
      <div className="coach-plan-body">
        <DayBlock
          day={schedule.days[0]}
          showHeader
          handlers={handlers}
          transferredKeys={transferredKeys}
        />
      </div>
    );
  }

  if (schedule.period === 'week') {
    return (
      <div className="coach-plan-body is-week">
        {schedule.days.map((day) => (
          <DayBlock
            key={day.key}
            day={day}
            showHeader
            handlers={handlers}
            transferredKeys={transferredKeys}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="coach-plan-body is-month">
      {schedule.weeks.map((week) => (
        <WeekBlock
          key={week.key}
          week={week}
          defaultOpen={week.index === 0}
          handlers={handlers}
          transferredKeys={transferredKeys}
        />
      ))}
    </div>
  );
}

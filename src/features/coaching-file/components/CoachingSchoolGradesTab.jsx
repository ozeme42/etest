import React from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { EXAM_TERMS } from '../domain/coachingSelectors';
import { CoachingCard, CoachingStat, CoachingTip, inputCls } from './CoachingPrimitives';

export default function CoachingSchoolGradesTab({
  schoolLevel,
  handleSwitchSchoolLevel,
  schoolSubjectsList,
  schoolGrades,
  handleGradeChange,
  customSubjects,
  newCustomSubjectName,
  setNewCustomSubjectName,
  handleAddCustomSubject,
  handleDeleteCustomSubject,
  onSave,
  isSaving,
}) {
  const allEntered = [];
  schoolSubjectsList.forEach((subj) => {
    EXAM_TERMS.forEach((t) => {
      const v = schoolGrades?.[subj]?.[t.key];
      if (v !== '' && v !== undefined && !Number.isNaN(Number(v))) {
        allEntered.push(Number(v));
      }
    });
  });

  const avgAll =
    allEntered.length > 0
      ? (allEntered.reduce((s, n) => s + n, 0) / allEntered.length).toFixed(1)
      : '—';
  const maxGrade = allEntered.length > 0 ? Math.max(...allEntered) : '—';

  return (
    <div className="mcf-stack">
      <CoachingTip>
        Okul yazılı notlarını 1. ve 2. dönem bazında kaydederek YBP/OBP gelişimini takip
        edebilirsin.
      </CoachingTip>

      <div className="mcf-stat-grid is-3">
        <CoachingStat label="Genel Ortalama" value={avgAll} icon="🎓" tone="indigo" />
        <CoachingStat label="En Yüksek Yazılı" value={maxGrade} icon="🌟" tone="emerald" />
        <CoachingStat
          label="Takip Edilen Ders"
          value={schoolSubjectsList.length}
          icon="📘"
          tone="sky"
        />
      </div>

      <CoachingCard
        emoji="✍️"
        title="Okul Yazılı Notu Matrisi"
        actions={
          <div className="mcf-segment is-compact" role="group" aria-label="Okul seviyesi">
            <button
              type="button"
              onClick={() => handleSwitchSchoolLevel('ortaokul')}
              className={`mcf-segment-btn ${schoolLevel === 'ortaokul' ? 'is-active' : ''}`}
            >
              Ortaokul
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSchoolLevel('lise')}
              className={`mcf-segment-btn ${schoolLevel === 'lise' ? 'is-active' : ''}`}
            >
              Lise
            </button>
          </div>
        }
      >
        <div className="mcf-grade-list">
          {schoolSubjectsList.map((subj) => {
            const vals = EXAM_TERMS.map((t) => schoolGrades?.[subj]?.[t.key]).filter(
              (v) => v !== '' && v !== undefined && !Number.isNaN(Number(v))
            );
            const subjAvg =
              vals.length > 0
                ? (vals.reduce((s, n) => s + Number(n), 0) / vals.length).toFixed(1)
                : '—';
            const isCustom = customSubjects.includes(subj);

            return (
              <div key={subj} className="mcf-grade-card">
                <div className="mcf-grade-head">
                  <div className="mcf-grade-name">
                    <strong>{subj}</strong>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomSubject(subj)}
                        className="mcf-icon-btn is-xs is-danger"
                        title="Seçmeli dersi sil"
                        aria-label={`${subj} dersini sil`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <span className="mcf-badge is-indigo">Ort. {subjAvg}</span>
                </div>

                <div className="mcf-grade-grid">
                  {EXAM_TERMS.map((t) => (
                    <label key={t.key} className="mcf-grade-cell" title={t.label}>
                      <span>{t.short}</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        inputMode="decimal"
                        aria-label={`${subj} ${t.label}`}
                        value={schoolGrades?.[subj]?.[t.key] ?? ''}
                        onChange={(e) => handleGradeChange(subj, t.key, e.target.value)}
                        placeholder="-"
                        className="mcf-input mcf-grade-input"
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mcf-grade-footer">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddCustomSubject();
            }}
            className="mcf-inline-form"
          >
            <input
              className={inputCls}
              value={newCustomSubjectName}
              onChange={(e) => setNewCustomSubjectName(e.target.value)}
              placeholder="Seçmeli / ek ders adı ekle..."
            />
            <button type="submit" className="mcf-btn is-soft">
              <Plus size={14} aria-hidden="true" /> Ders Ekle
            </button>
          </form>
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="mcf-btn is-primary"
          >
            <Save size={15} aria-hidden="true" />
            {isSaving ? 'Kaydediliyor...' : 'Yazılı Notlarını Kaydet'}
          </button>
        </div>
      </CoachingCard>
    </div>
  );
}

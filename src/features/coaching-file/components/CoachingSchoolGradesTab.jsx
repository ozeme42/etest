import React from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import StatCard from '../../../components/v2/StatCard';
import { EXAM_TERMS } from '../domain/coachingSelectors';
import { CoachingCard, CoachingTip, inputCls } from './CoachingPrimitives';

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
    <div className="space-y-4">
      <CoachingTip>
        Okul yazılı notlarını 1. ve 2. dönem bazında kaydederek YBP/OBP gelişimini takip edebilirsin.
      </CoachingTip>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Genel Ortalama" value={avgAll} icon="🎓" tone="indigo" />
        <StatCard label="En Yüksek Yazılı" value={maxGrade} icon="🌟" tone="emerald" />
        <StatCard label="Takip Edilen Ders" value={schoolSubjectsList.length} icon="📘" tone="sky" />
      </div>

      <CoachingCard
        emoji="✍️"
        title="Okul Yazılı Notu Matrisi"
        actions={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSwitchSchoolLevel('ortaokul')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                schoolLevel === 'ortaokul'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Ortaokul
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSchoolLevel('lise')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                schoolLevel === 'lise'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Lise
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-black uppercase text-slate-400">
                <th className="py-2.5 pr-3">Ders</th>
                {EXAM_TERMS.map((t) => (
                  <th key={t.key} className="py-2.5 text-center w-24">
                    {t.label}
                  </th>
                ))}
                <th className="py-2.5 text-center w-24">Ders Ort.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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
                  <tr key={subj} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-extrabold text-sm text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <span>{subj}</span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomSubject(subj)}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                            title="Seçmeli dersi sil"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                    {EXAM_TERMS.map((t) => (
                      <td key={t.key} className="py-2 px-1.5 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={schoolGrades?.[subj]?.[t.key] ?? ''}
                          onChange={(e) => handleGradeChange(subj, t.key, e.target.value)}
                          placeholder="-"
                          className="w-16 text-center px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                        />
                      </td>
                    ))}
                    <td className="py-2 text-center">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-black">
                        {subjAvg}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add Elective Subject */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddCustomSubject();
          }}
          className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-1 min-w-[220px] gap-2">
            <input
              className={inputCls}
              value={newCustomSubjectName}
              onChange={(e) => setNewCustomSubjectName(e.target.value)}
              placeholder="Seçmeli / ek ders adı ekle..."
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus size={14} /> Ders Ekle
            </button>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black shadow-md shadow-indigo-500/20 cursor-pointer disabled:opacity-60"
          >
            <Save size={15} /> {isSaving ? 'Kaydediliyor...' : 'Yazılı Notlarını Kaydet'}
          </button>
        </form>
      </CoachingCard>
    </div>
  );
}

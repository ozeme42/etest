import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  ListPlus,
  PencilRuler,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react';

export default function SetupStep1Subjects({
  gradeOptions,
  selectedGradeId,
  activeGradeInfo,
  gradeSavedNotice,
  onSelectGrade,
  topicPoolDraft,
  poolFeedback,
  gradeTree = [],
  onLoadGradeCurriculum,
  onLoadSingleGradeSubject,
  onClearAllSubjects,
  onAddCustomSubject,
  onRemoveSubject,
  onBulkAddTopics,
  onRemoveTopic
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [bulkUnitName, setBulkUnitName] = useState('');
  const [bulkTopicsText, setBulkTopicsText] = useState('');

  const currentSubj = topicPoolDraft[selectedIdx] || topicPoolDraft[0] || null;
  const effectiveIdx = currentSubj ? topicPoolDraft.indexOf(currentSubj) : 0;
  const totalTopics = topicPoolDraft.reduce((acc, s) => acc + (s.topics?.length || 0), 0);
  const gradeLabel = activeGradeInfo?.gradeLabel || 'Sınıf';

  return (
    <div className="ssu-section">
      <div className="ssu-intro">
        <span className="ssu-intro-ico is-indigo" aria-hidden="true">
          <PencilRuler size={20} />
        </span>
        <div className="ssu-intro-body">
          <span className="ssu-optional">İsteğe bağlı</span>
          <h2>Sınıfını ve derslerini dilediğin gibi seçebilirsin</h2>
          <p>
            Sınıfını seçersen MEB dersleri ve konuları hazır önerilir. İstersen sadece birkaç ders ekleyebilir,
            kendi özel dersini yazabilir ya da bu bölümü şimdilik boş bırakabilirsin.
          </p>
        </div>
      </div>

      <section className="ssu-card" aria-label="Sınıf seçimi">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <GraduationCap size={16} aria-hidden="true" />
              Sınıfın
            </h3>
            <p className="ssu-card-sub">
              Sınıfını değiştirirsen önerilen MEB dersleri de buna göre güncellenir.
            </p>
          </div>
          {gradeSavedNotice && (
            <span className="ssu-note is-ok">
              <CheckCircle2 size={13} aria-hidden="true" />
              {gradeSavedNotice}
            </span>
          )}
        </div>

        <div className="ssu-grade-grid" role="group" aria-label="Sınıf seçenekleri">
          {gradeOptions.map((g) => {
            const isSelected =
              String(selectedGradeId) === String(g.id) || activeGradeInfo?.gradeLabel === g.name;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGrade(g)}
                aria-pressed={isSelected}
                className={`ssu-grade${isSelected ? ' is-on' : ''}`}
              >
                {isSelected && <Check size={14} aria-hidden="true" />}
                <span>{g.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="ssu-card" aria-label="Dersler ve konular">
        <div className="ssu-card-head">
          <div>
            <h3 className="ssu-card-title">
              <BookOpen size={16} aria-hidden="true" />
              Derslerin &amp; konuların
            </h3>
            <p className="ssu-card-sub">
              Şu an <strong>{topicPoolDraft.length} ders</strong> · <strong>{totalTopics} konu</strong> ekli.
              MEB derslerini tek tıkla ekleyebilir veya kendi derslerini oluşturabilirsin.
            </p>
          </div>
          <div className="ssu-card-actions">
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(0);
                onLoadGradeCurriculum();
              }}
              className="ssu-btn is-indigo is-sm"
            >
              <Sparkles size={14} aria-hidden="true" />
              {gradeLabel} MEB derslerini ekle
            </button>
            {topicPoolDraft.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(0);
                  onClearAllSubjects();
                }}
                className="ssu-btn is-danger is-sm"
              >
                <Trash2 size={14} aria-hidden="true" />
                Tümünü temizle
              </button>
            )}
          </div>
        </div>

        {gradeTree.length > 0 && (
          <div className="ssu-suggest">
            <div className="ssu-suggest-title">
              <Sparkles size={13} aria-hidden="true" />
              İstersen {gradeLabel} müfredatından tek tek ekleyebilirsin
            </div>
            <div className="ssu-suggest-chips">
              {gradeTree.map((gSubj) => {
                const alreadyAdded = topicPoolDraft.some(
                  (p) => p.name.toLowerCase() === gSubj.name.toLowerCase()
                );
                const tCount = (gSubj.units || []).reduce((a, u) => a + (u.topics?.length || 0), 0);
                return (
                  <button
                    key={gSubj.name}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => onLoadSingleGradeSubject(gSubj)}
                    className={`ssu-schip${alreadyAdded ? ' is-added' : ''}`}
                    title={alreadyAdded ? `${gSubj.name} zaten listende` : `${gSubj.name} dersini ekle`}
                  >
                    {alreadyAdded ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                    <span>{gSubj.name}</span>
                    <span className="ssu-schip-count">{tCount}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {poolFeedback && (
          <div className="ssu-feedback" role="status">
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{poolFeedback}</span>
          </div>
        )}

        <div className="ssu-split">
          <div className="ssu-col">
            <form
              className="ssu-addsubject"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubjectName.trim()) return;
                onAddCustomSubject(newSubjectName.trim());
                setNewSubjectName('');
                setSelectedIdx(topicPoolDraft.length);
              }}
            >
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Kendi dersini yaz (Örn: Görsel Sanatlar)"
                aria-label="Yeni ders adı"
                className="ssu-input"
              />
              <button type="submit" className="ssu-btn is-indigo is-sm ssu-addsubject-btn">
                <Plus size={15} aria-hidden="true" />
                <span>Ekle</span>
              </button>
            </form>

            <div className="ssu-list">
              <div className="ssu-list-head">
                <span>Derslerin</span>
                <span>{topicPoolDraft.length} ders</span>
              </div>
              {topicPoolDraft.length === 0 ? (
                <div className="ssu-empty">
                  <div className="ssu-empty-title">Henüz ders eklemedin</div>
                  <p>
                    İstersen yukarıdaki MEB derslerinden birine dokunup ekleyebilir ya da kendi dersini
                    yazabilirsin. Bu bölümü sonraya da bırakabilirsin.
                  </p>
                </div>
              ) : (
                <div className="ssu-subj-list">
                  {topicPoolDraft.map((subj, idx) => {
                    const active = effectiveIdx === idx;
                    return (
                      <div
                        key={subj.id || subj.name}
                        className={`ssu-subj-row${active ? ' is-active' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedIdx(idx)}
                          className="ssu-subj-main"
                          aria-pressed={active}
                        >
                          <span className="ssu-subj-left">
                            <span
                              className="ssu-dot"
                              style={{ backgroundColor: subj.color || '#6366f1' }}
                              aria-hidden="true"
                            />
                            <span className="ssu-subj-name">{subj.name}</span>
                          </span>
                          <span className="ssu-subj-count">{subj.topics?.length || 0} konu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIdx(0);
                            onRemoveSubject(idx);
                          }}
                          aria-label={`${subj.name} dersini kaldır`}
                          className="ssu-iconbtn is-danger"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="ssu-col ssu-topic-panel">
            {currentSubj ? (
              <>
                <div className="ssu-topic-head">
                  <h4>
                    <span
                      className="ssu-dot"
                      style={{ backgroundColor: currentSubj.color || '#6366f1' }}
                      aria-hidden="true"
                    />
                    {currentSubj.name} · Konuları
                  </h4>
                  <span className="ssu-pill is-neutral">{(currentSubj.topics || []).length} konu</span>
                </div>

                <p className="ssu-helper-line">
                  <Lightbulb size={14} aria-hidden="true" />
                  <span>
                    Her satıra bir konu yazıp toplu ekleyebilirsin; istersen ünite ya da tema adı da verebilirsin.
                  </span>
                </p>

                <div className="ssu-topic-form">
                  <input
                    type="text"
                    value={bulkUnitName}
                    onChange={(e) => setBulkUnitName(e.target.value)}
                    placeholder="İsteğe bağlı ünite/tema adı (Örn: 2. Ünite)"
                    aria-label="Ünite veya tema adı"
                    className="ssu-input"
                  />
                  <textarea
                    rows={3}
                    value={bulkTopicsText}
                    onChange={(e) => setBulkTopicsText(e.target.value)}
                    placeholder={'Toplu konu yapıştırabilirsin (her satır 1 konu):\nKesirlerle Toplama\nOndalık Gösterim\nYüzdeler'}
                    aria-label="Konular"
                    className="ssu-textarea"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!bulkTopicsText.trim()) return;
                      onBulkAddTopics(effectiveIdx, bulkTopicsText, bulkUnitName);
                      setBulkTopicsText('');
                    }}
                    className="ssu-btn is-emerald is-sm is-block"
                  >
                    <ListPlus size={15} aria-hidden="true" />
                    Satırdaki konuları toplu ekle
                  </button>
                </div>

                <div className="ssu-list">
                  <div className="ssu-list-head">
                    <span>Eklediğin konular</span>
                    <span>{(currentSubj.topics || []).length} konu</span>
                  </div>
                  {(currentSubj.topics || []).length === 0 ? (
                    <div className="ssu-empty is-sm">
                      <p>
                        Bu derse henüz konu eklenmemiş. İstersen yukarıdan tek tek veya toplu olarak
                        ekleyebilirsin.
                      </p>
                    </div>
                  ) : (
                    <div className="ssu-topic-list">
                      {(currentSubj.topics || []).map((tp) => (
                        <div key={tp.id || tp.name} className="ssu-topic-row">
                          <div className="ssu-topic-info">
                            <span className="ssu-topic-name">{tp.name}</span>
                            {tp.unitName && <span className="ssu-topic-unit">{tp.unitName}</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveTopic(effectiveIdx, tp.id)}
                            aria-label={`${tp.name} konusunu sil`}
                            className="ssu-iconbtn is-danger is-sm"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="ssu-empty">
                <div className="ssu-empty-title">Konuları düzenlemek için bir ders seçebilirsin</div>
                <p>
                  Soldan bir ders eklediğinde ya da seçtiğinde konularını burada kolayca
                  düzenleyebilirsin.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

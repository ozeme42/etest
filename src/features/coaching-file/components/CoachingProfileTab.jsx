import React from 'react';
import { Save } from 'lucide-react';
import { CHALLENGE_OPTIONS } from '../domain/coachingSelectors';
import { CoachingCard, CoachingTip, inputCls, labelCls } from './CoachingPrimitives';

export default function CoachingProfileTab({
  personalInfo,
  updatePersonalInfo,
  toggleStudyChallenge,
  onSave,
  isSaving,
}) {
  const selectedChallenges = Array.isArray(personalInfo.studyChallenges)
    ? personalInfo.studyChallenges
    : [];

  return (
    <div className="mcf-stack">
      <CoachingTip>
        Kişisel bilgilerin ve öğrenme profilin, koçunla sana özel strateji ve çalışma programı oluştururken
        temel alınır.
      </CoachingTip>

      <div className="mcf-two-col">
        <CoachingCard emoji="🎓" title="Temel Öğrenci & Okul Bilgileri">
          <div className="mcf-fields">
            <div className="mcf-field">
              <label className={labelCls}>Ad Soyad</label>
              <input
                className={inputCls}
                value={personalInfo.fullName || ''}
                onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
                placeholder="Öğrenci adı soyadı"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Sınıf Düzeyi</label>
              <input
                className={inputCls}
                value={personalInfo.grade || ''}
                onChange={(e) => updatePersonalInfo('grade', e.target.value)}
                placeholder="Örn: 8. Sınıf"
              />
            </div>
            <div className="mcf-field is-wide">
              <label className={labelCls}>Okul Adı</label>
              <input
                className={inputCls}
                value={personalInfo.schoolName || ''}
                onChange={(e) => updatePersonalInfo('schoolName', e.target.value)}
                placeholder="Okuduğun okul"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Hedef Sınav</label>
              <select
                className={inputCls}
                value={personalInfo.targetExam || 'LGS'}
                onChange={(e) => updatePersonalInfo('targetExam', e.target.value)}
              >
                <option value="LGS">LGS</option>
                <option value="TYT">TYT</option>
                <option value="AYT">AYT</option>
                <option value="Okul Başarısı">Okul Başarısı</option>
              </select>
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Hedef Lise / Üniversite</label>
              <input
                className={inputCls}
                value={personalInfo.targetHighSchool || ''}
                onChange={(e) => updatePersonalInfo('targetHighSchool', e.target.value)}
                placeholder="Hayalindeki okul..."
              />
            </div>
          </div>
        </CoachingCard>

        <CoachingCard emoji="📞" title="İletişim & Veli Bilgileri">
          <div className="mcf-fields">
            <div className="mcf-field is-wide">
              <label className={labelCls}>Veli Adı Soyadı</label>
              <input
                className={inputCls}
                value={personalInfo.parentName || ''}
                onChange={(e) => updatePersonalInfo('parentName', e.target.value)}
                placeholder="Anne / Baba adı"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Veli Telefonu (WhatsApp Raporu için)</label>
              <input
                className={inputCls}
                value={personalInfo.parentPhone || ''}
                onChange={(e) => updatePersonalInfo('parentPhone', e.target.value)}
                placeholder="05XX XXX XX XX"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Öğrenci Telefonu</label>
              <input
                className={inputCls}
                value={personalInfo.studentPhone || ''}
                onChange={(e) => updatePersonalInfo('studentPhone', e.target.value)}
                placeholder="05XX XXX XX XX"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Günlük Çalışma Kapasitesi</label>
              <input
                className={inputCls}
                value={personalInfo.dailyStudyCapacity || ''}
                onChange={(e) => updatePersonalInfo('dailyStudyCapacity', e.target.value)}
                placeholder="Örn: 3 Saat / 120 Soru"
              />
            </div>
            <div className="mcf-field">
              <label className={labelCls}>Uyku Düzeni</label>
              <input
                className={inputCls}
                value={personalInfo.sleepSchedule || ''}
                onChange={(e) => updatePersonalInfo('sleepSchedule', e.target.value)}
                placeholder="Örn: 22:30 - 07:00"
              />
            </div>
          </div>
        </CoachingCard>
      </div>

      <CoachingCard emoji="🧠" title="Öğrenme Stili & Çalışma Profili">
        <div className="mcf-fields is-three">
          <div className="mcf-field">
            <label className={labelCls}>Öğrenme Stili</label>
            <select
              className={inputCls}
              value={personalInfo.studyStyle || ''}
              onChange={(e) => updatePersonalInfo('studyStyle', e.target.value)}
            >
              <option value="">Seçiniz</option>
              <option value="Görsel (Okuyarak & Şema Çizerek)">Görsel (Okuyarak &amp; Şema Çizerek)</option>
              <option value="İşitsel (Dinleyerek & Anlatarak)">İşitsel (Dinleyerek &amp; Anlatarak)</option>
              <option value="Kinestetik (Uygulama & Bol Soru Çözerek)">
                Kinestetik (Uygulama &amp; Bol Soru Çözerek)
              </option>
              <option value="Karma Stil">Karma Stil</option>
            </select>
          </div>
          <div className="mcf-field">
            <label className={labelCls}>En Güçlü Derslerim</label>
            <input
              className={inputCls}
              value={personalInfo.strongSubjects || ''}
              onChange={(e) => updatePersonalInfo('strongSubjects', e.target.value)}
              placeholder="Örn: Matematik, Fen Bilimleri"
            />
          </div>
          <div className="mcf-field">
            <label className={labelCls}>Gelişime Açık Derslerim</label>
            <input
              className={inputCls}
              value={personalInfo.weakSubjects || ''}
              onChange={(e) => updatePersonalInfo('weakSubjects', e.target.value)}
              placeholder="Örn: Paragraf, İnkılap"
            />
          </div>
        </div>

        <div className="mcf-chip-block">
          <label className={labelCls}>Çalışırken Zorlandığım Alanlar (Çoklu Seçim)</label>
          <div className="mcf-chip-wrap">
            {CHALLENGE_OPTIONS.map((ch) => {
              const active = selectedChallenges.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStudyChallenge(ch)}
                  className={`mcf-chip ${active ? 'is-active' : ''}`}
                >
                  {active ? '✓ ' : ''}
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      </CoachingCard>

      <CoachingCard emoji="📝" title="Koç Öğretmen Değerlendirme & Özel Notlar">
        <textarea
          rows={4}
          className={`${inputCls} mcf-textarea`}
          value={personalInfo.coachNotes || ''}
          onChange={(e) => updatePersonalInfo('coachNotes', e.target.value)}
          placeholder="Koç öğretmen notları, haftalık geri bildirimler ve özel uyarılar..."
        />
        <div className="mcf-form-actions">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="mcf-btn is-primary"
          >
            <Save size={15} aria-hidden="true" />
            {isSaving ? 'Kaydediliyor...' : 'Profili Kaydet'}
          </button>
        </div>
      </CoachingCard>
    </div>
  );
}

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
    <div className="space-y-4">
      <CoachingTip>
        Kişisel bilgilerin ve öğrenme profilin, koçunla sana özel strateji ve çalışma programı oluştururken temel alınır.
      </CoachingTip>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CoachingCard emoji="🎓" title="Temel Öğrenci & Okul Bilgileri">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Ad Soyad</label>
              <input
                className={inputCls}
                value={personalInfo.fullName || ''}
                onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
                placeholder="Öğrenci adı soyadı"
              />
            </div>
            <div>
              <label className={labelCls}>Sınıf Düzeyi</label>
              <input
                className={inputCls}
                value={personalInfo.grade || ''}
                onChange={(e) => updatePersonalInfo('grade', e.target.value)}
                placeholder="Örn: 8. Sınıf"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Okul Adı</label>
              <input
                className={inputCls}
                value={personalInfo.schoolName || ''}
                onChange={(e) => updatePersonalInfo('schoolName', e.target.value)}
                placeholder="Okuduğun okul"
              />
            </div>
            <div>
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
            <div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Veli Adı Soyadı</label>
              <input
                className={inputCls}
                value={personalInfo.parentName || ''}
                onChange={(e) => updatePersonalInfo('parentName', e.target.value)}
                placeholder="Anne / Baba adı"
              />
            </div>
            <div>
              <label className={labelCls}>Veli Telefonu (WhatsApp Raporu için)</label>
              <input
                className={inputCls}
                value={personalInfo.parentPhone || ''}
                onChange={(e) => updatePersonalInfo('parentPhone', e.target.value)}
                placeholder="05XX XXX XX XX"
              />
            </div>
            <div>
              <label className={labelCls}>Öğrenci Telefonu</label>
              <input
                className={inputCls}
                value={personalInfo.studentPhone || ''}
                onChange={(e) => updatePersonalInfo('studentPhone', e.target.value)}
                placeholder="05XX XXX XX XX"
              />
            </div>
            <div>
              <label className={labelCls}>Günlük Çalışma Kapasitesi</label>
              <input
                className={inputCls}
                value={personalInfo.dailyStudyCapacity || ''}
                onChange={(e) => updatePersonalInfo('dailyStudyCapacity', e.target.value)}
                placeholder="Örn: 3 Saat / 120 Soru"
              />
            </div>
            <div>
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-4">
          <div>
            <label className={labelCls}>Öğrenme Stili</label>
            <select
              className={inputCls}
              value={personalInfo.studyStyle || ''}
              onChange={(e) => updatePersonalInfo('studyStyle', e.target.value)}
            >
              <option value="">Seçiniz</option>
              <option value="Görsel (Okuyarak & Şema Çizerek)">Görsel (Okuyarak & Şema Çizerek)</option>
              <option value="İşitsel (Dinleyerek & Anlatarak)">İşitsel (Dinleyerek & Anlatarak)</option>
              <option value="Kinestetik (Uygulama & Bol Soru Çözerek)">Kinestetik (Uygulama & Bol Soru Çözerek)</option>
              <option value="Karma Stil">Karma Stil</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>En Güçlü Derslerim</label>
            <input
              className={inputCls}
              value={personalInfo.strongSubjects || ''}
              onChange={(e) => updatePersonalInfo('strongSubjects', e.target.value)}
              placeholder="Örn: Matematik, Fen Bilimleri"
            />
          </div>
          <div>
            <label className={labelCls}>Gelişime Açık Derslerim</label>
            <input
              className={inputCls}
              value={personalInfo.weakSubjects || ''}
              onChange={(e) => updatePersonalInfo('weakSubjects', e.target.value)}
              placeholder="Örn: Paragraf, İnkılap"
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Çalışırken Zorlandığım Alanlar (Çoklu Seçim)</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {CHALLENGE_OPTIONS.map((ch) => {
              const active = selectedChallenges.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleStudyChallenge(ch)}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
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
          className={inputCls}
          value={personalInfo.coachNotes || ''}
          onChange={(e) => updatePersonalInfo('coachNotes', e.target.value)}
          placeholder="Koç öğretmen notları, haftalık geri bildirimler ve özel uyarılar..."
        />
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-black shadow-md shadow-indigo-500/20 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
          >
            <Save size={16} />
            {isSaving ? 'Kaydediliyor...' : 'Profili Kaydet'}
          </button>
        </div>
      </CoachingCard>
    </div>
  );
}

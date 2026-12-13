import { canonicalSubjectKey } from '../utils/dersligPoolHelpers';

export const DERSLIG_6_OVERVIEW_URL = 'https://www.derslig.com/6-sinif';

export const MEB_6_WEEKLY_HOURS = {
  turkce: 5,
  matematik: 5,
  'fen-bilimleri': 4,
  'sosyal-bilgiler': 3,
  ingilizce: 3,
  'din-kulturu': 2
};

const SUBJECT_VISUALS_6 = {
  turkce: {
    id: 'turkce',
    name: 'Türkçe',
    emoji: '📖',
    gradient: 'from-rose-500 to-pink-600',
    tone: 'rose',
    url: 'https://www.derslig.com/6-sinif/turkce'
  },
  matematik: {
    id: 'matematik',
    name: 'Matematik',
    emoji: '📐',
    gradient: 'from-blue-500 to-indigo-600',
    tone: 'indigo',
    url: 'https://www.derslig.com/6-sinif/matematik'
  },
  'fen-bilimleri': {
    id: 'fen-bilimleri',
    name: 'Fen Bilimleri',
    emoji: '🧪',
    gradient: 'from-emerald-500 to-teal-600',
    tone: 'emerald',
    url: 'https://www.derslig.com/6-sinif/fen-bilimleri'
  },
  'sosyal-bilgiler': {
    id: 'sosyal-bilgiler',
    name: 'Sosyal Bilgiler',
    emoji: '🌍',
    gradient: 'from-amber-500 to-orange-600',
    tone: 'amber',
    url: 'https://www.derslig.com/6-sinif/sosyal-bilgiler'
  },
  ingilizce: {
    id: 'ingilizce',
    name: 'İngilizce',
    emoji: '🇬🇧',
    gradient: 'from-violet-500 to-purple-600',
    tone: 'violet',
    url: 'https://www.derslig.com/6-sinif/ingilizce'
  },
  'din-kulturu': {
    id: 'din-kulturu',
    name: 'Din Kültürü ve Ahlak Bilgisi',
    emoji: '🕌',
    gradient: 'from-cyan-500 to-sky-600',
    tone: 'sky',
    url: 'https://www.derslig.com/6-sinif/din-kulturu-ve-ahlak-bilgisi'
  }
};

const SUBJECT_ORDER_6 = ['turkce', 'matematik', 'fen-bilimleri', 'sosyal-bilgiler', 'ingilizce', 'din-kulturu'];

const trSort = (a, b) =>
  String(a?.name || a || '')
    .trim()
    .localeCompare(String(b?.name || b || '').trim(), 'tr', { numeric: true, sensitivity: 'base' });

function assignProportionalUnitHours(units, subjectId) {
  const annualHours = (MEB_6_WEEKLY_HOURS[subjectId] || 3) * 37;
  const totalTopics = units.reduce((sum, u) => sum + Math.max(1, u.topics.length), 0) || 1;
  return units.map((u) => ({
    ...u,
    hours: Math.max(6, Math.round((Math.max(1, u.topics.length) / totalTopics) * annualHours))
  }));
}

/**
 * Snapshot of the 6. Sınıf curriculum stored in Supabase (grades/subjects/units/topics)
 * used as fallback before DB hydration completes.
 */
const DB_FALLBACK_UNITS_BY_SUBJECT = {
  turkce: [
    { id: 'db6_tr_1', name: '1. Dönem - Biçim ve Yapı Bilgisi', topics: ['Ek Fiil', 'Kök ve Ekler'] },
    {
      id: 'db6_tr_2',
      name: '2. Ünite - Sözcükte Anlam',
      topics: [
        'Çok Anlamlılık',
        'Deyimler ve Atasözleri',
        'Eş Anlamlı ve Yakın Anlamlı Kelimeler',
        'Eş Sesli (Sesteş) Sözcükler',
        'Gerçek, Mecaz ve Terim Anlam',
        'Söz Öbeği',
        'Zıt (Karşıt) Anlamlı Sözcükler'
      ]
    },
    { id: 'db6_tr_3', name: '3. Ünite - Tamlamalar', topics: ['İsim Tamlaması', 'Sıfat Tamlaması'] },
    {
      id: 'db6_tr_4',
      name: '4. Ünite - Cümlede Anlam',
      topics: [
        'Amaç-Sonuç Cümleleri',
        'Cümle Yorumlama',
        'Cümlede Anlam İlişkileri (Eş, Yakın ve Zıt Anlamlı Cümleler)',
        'Karşılaştırma Cümleleri',
        'Koşul-Sonuç (Şart-Sonuç) Cümleleri',
        'Neden-Sonuç Cümleleri',
        'Örtülü Anlam',
        'Öznel ve Nesnel Yargılı Cümleler'
      ]
    },
    {
      id: 'db6_tr_5',
      name: '5. Ünite - Parçada ve Paragrafta Anlam',
      topics: [
        'Ana Düşünce ve Yardımcı Düşünce',
        'Anahtar Sözcükler',
        'Düşünceyi Geliştirme Yolları',
        'Hikâye Unsurları',
        'Konu ve Başlık',
        'Metin İçi Karşılaştırma',
        'Metnin Bölümleri',
        'Şiir Bilgisi'
      ]
    },
    {
      id: 'db6_tr_6',
      name: '6. Ünite - Söz Grupları ve Edat-Bağlaç-Ünlem',
      topics: ['Edat, Bağlaç, Ünlem Kullanımı', 'Söz Gruplarında Anlam']
    },
    {
      id: 'db6_tr_7',
      name: '7. Ünite - Yazım Kuralları',
      topics: [
        "'de', 'ki' ve 'mi' Yazımı",
        'Birleşik Sözcüklerin Yazımı',
        'Büyük Harflerin Yazımı',
        'Kısaltmaların Yazımı',
        'Sayıların Yazımı',
        'Yazımı Karıştırılan Sözcükler'
      ]
    },
    {
      id: 'db6_tr_8',
      name: '8. Ünite - Noktalama İşaretleri',
      topics: [
        'Eğik Çizgi',
        'İki Nokta',
        'Kesme İşareti',
        'Kısa Çizgi',
        'Köşeli Ayraç',
        'Nokta',
        'Soru ve Ünlem İşareti',
        'Uzun Çizgi',
        'Virgül',
        'Yay Ayraç'
      ]
    },
    { id: 'db6_tr_9', name: '9. Ünite - Metin Türleri', topics: ['Fabl', 'Hikâye', 'Makale', 'Masal', 'Şiir'] }
  ],
  matematik: [
    {
      id: 'db6_mat_1',
      name: '1. Ünite - Doğal Sayılarla İşlemler, Çarpanlar ve Katlar, Kümeler',
      topics: ['Çarpanlar ve Katlar', 'Doğal Sayılarla İşlemler', 'Kümeler']
    },
    {
      id: 'db6_mat_2',
      name: '2. Ünite - Tam Sayılar, Kesirlerle İşlemler',
      topics: ['Kesirlerle İşlemler', 'Tam Sayılar']
    },
    { id: 'db6_mat_3', name: '3. Ünite - Ondalık Gösterim, Oran', topics: ['Ondalık Gösterim', 'Oran'] },
    {
      id: 'db6_mat_4',
      name: '4. Ünite - Cebirsel İfadeler, Veri Toplama ve Değerlendirme, Veri Analizi',
      topics: ['Cebirsel İfadeler', 'Veri Analizi', 'Veri Toplama ve Değerlendirme']
    },
    { id: 'db6_mat_5', name: '5. Ünite - Açılar, Alan Ölçme', topics: ['Açılar', 'Alan Ölçme'] },
    {
      id: 'db6_mat_6',
      name: '6. Ünite - Çember, Geometrik Cisimler, Sıvı Ölçme',
      topics: ['Çember', 'Geometrik Cisimler', 'Sıvı Ölçme']
    }
  ],
  'fen-bilimleri': [
    { id: 'db6_fen_1', name: '1. Ünite - Güneş Sistemi ve Tutulmalar', topics: ['Güneş Sistemi', 'Güneş ve Ay Tutulmaları'] },
    {
      id: 'db6_fen_2',
      name: '2. Ünite - Kuvvetin Etkisinde Hareket',
      topics: ['Bileşke Kuvvet', 'Sabit Süratli ve Sabit Hızlı Hareket']
    },
    {
      id: 'db6_fen_3',
      name: '3. Ünite - Canlılarda Sistemler',
      topics: ['Bitki ve Hayvanlarda Üreme, Büyüme ve Gelişme', 'Denetleyici ve Düzenleyici Sistemler']
    },
    {
      id: 'db6_fen_4',
      name: '4. Ünite - Işığın Yansıması ve Renkler',
      topics: ['Aynalar', 'Işığın Soğurulması', 'Işığın Yansıması']
    },
    {
      id: 'db6_fen_5',
      name: '5. Ünite - Maddenin Ayırt Edici Özellikleri',
      topics: ['Genleşme ve Büzülme', 'Maddenin Hâl Değişim Noktaları', 'Yoğunluk']
    },
    {
      id: 'db6_fen_6',
      name: '6. Ünite - Elektriğin İletimi ve Direnç',
      topics: ['Elektriğin İletimi', 'Elektriksel Direnç ve Bağlı Olduğu Faktörler']
    },
    {
      id: 'db6_fen_7',
      name: '7. Ünite - Sürdürülebilir Yaşam ve Etkileşim',
      topics: ['Biyoçeşitlilik', 'İnsan ve Çevre Etkileşimi']
    }
  ],
  'sosyal-bilgiler': [
    {
      id: 'db6_sos_1',
      name: '1. Ünite - Bir Arada Yaşamak',
      topics: ['Gruplar ve Roller', 'Kültürel Bağlar ve Millî Değerler', 'Toplumsal Sorunlara Çözüm Önerileri']
    },
    {
      id: 'db6_sos_2',
      name: "2. Ünite - Orta Asya'dan Anadolu'ya",
      topics: [
        "İslamiyet'in Kabulüyle Türklerin Sosyal ve Kültürel Hayatlarında Meydana Gelen Değişimler",
        "Türkistan'da Kurulan İlk Türk Devletlerinin Medeniyetimize Katkıları",
        'VII-XIII. Yüzyıllar Arasında İslam Medeniyetinin İnsanlığın Ortak Mirasına Katkıları',
        "XI-XIII. Yüzyıllar Arasında Meydana Gelen Askerî Mücadelelerin Anadolu'nun Türkleşmesi ve İslamlaşmasına Katkıları"
      ]
    },
    {
      id: 'db6_sos_3',
      name: '3. Ünite - Yaşadığımız Yer',
      topics: [
        'Ülkemizin Doğal ve Beşerî Çevre Özellikleri Arasındaki İlişki',
        'Ülkemizin Türk Dünyasıyla Kültürel İş Birlikleri',
        'Ülkemizin, Kıtaların ve Okyanusların Konum Özellikleri'
      ]
    },
    { id: 'db6_sos_4', name: '4. Ünite - Bilim ve Toplum Hayatı', topics: ['Bilimin ve Teknolojinin Toplum Hayatına Etkileri'] },
    {
      id: 'db6_sos_5',
      name: '5. Ünite - Ülkemizin Kaynakları',
      topics: ['Ülkemizin Doğal Kaynakları ve Ekonomik Faaliyetlere Etkisi']
    },
    {
      id: 'db6_sos_6',
      name: '6. Ünite - Yaşayan Demokrasi',
      topics: [
        'Demokrasinin Temel İlkeleri (Millî Egemenlik, Çoğulculuk)',
        'Dijital Çağda Vatandaşlık',
        'Temel Haklar ve Katılım'
      ]
    },
    {
      id: 'db6_sos_7',
      name: '7. Ünite - Ülkemiz ve Dünya',
      topics: ['Ekonomik Yaşamın Unsurları (Üretim, Dağıtım, Pazarlama, Tüketim)', 'Uluslararası İlişkiler']
    }
  ],
  ingilizce: [
    { id: 'db6_ing_1', name: '1. Ünite - Life', topics: ['Hayatla İlgili Temel İfadeler'] },
    { id: 'db6_ing_2', name: '2. Ünite - Yummy Breakfast', topics: ['Kahvaltı ve Yiyeceklerle İlgili İfadeler'] },
    { id: 'db6_ing_3', name: '3. Ünite - Down Town', topics: ['Şehir Merkezi ve Yer Tarifleri'] },
    { id: 'db6_ing_4', name: '4. Ünite - Weather and Emotions', topics: ['Hava Durumu ve Duygular'] },
    { id: 'db6_ing_5', name: '5. Ünite - At The Fair', topics: ['Fuar ve Eğlence Etkinlikleri'] },
    { id: 'db6_ing_6', name: '6. Ünite - Vacation', topics: ['Tatil ve Meslekler'] },
    { id: 'db6_ing_7', name: '7. Ünite - Holidays', topics: ['Bayramlar ve Tatiller'] },
    { id: 'db6_ing_8', name: '8. Ünite - Bookworms', topics: ['Kitaplar ve Okuma Alışkanlıkları'] },
    { id: 'db6_ing_9', name: '9. Ünite - Saving The Planet', topics: ['Çevre ve Gezegeni Koruma'] },
    { id: 'db6_ing_10', name: '10. Ünite - Democracy', topics: ['Demokrasi ile İlgili Temel İfadeler'] }
  ],
  'din-kulturu': [
    {
      id: 'db6_din_1',
      name: "1. Ünite - Allah'ın (c.c.) Elçileri: Peygamberler",
      topics: [
        'Bir Dua Tanıyorum: Kunut Duaları ve Anlamları',
        'Bir Peygamber Tanıyorum: Hz. Âdem (a.s.)',
        'İlahi Kitaplar',
        'Peygamberler İnsanlar İçin En Güzel Örnektir',
        'Peygamberlerin Özellikleri ve Görevleri',
        'Vahiy ve Vahyin Gönderiliş Amacı'
      ]
    },
    {
      id: 'db6_din_2',
      name: '2. Ünite - Ramazan ve Oruç',
      topics: [
        'Bir Dua Tanıyorum: İftar Duası',
        'Orucun Bireysel ve Toplumsal Hayata Kazandırdıkları',
        'Oruç İbadeti ve Önemi',
        "Ramazan Ayının Kur'an Ayı Oluşu"
      ]
    },
    {
      id: 'db6_din_3',
      name: '3. Ünite - Ahlaki Davranışlar',
      topics: ['Adap ve Nezaket', 'Doğru Sözlü Olmak', 'Merhamet', 'Vatan Sevgisi']
    },
    {
      id: 'db6_din_4',
      name: "4. Ünite - Hz. Muhammed'in (s.a.v.) Daveti",
      topics: [
        'Bir Sure Tanıyorum: Nasr Suresi ve Anlamı',
        'Dini Bayramlar, Önemli Gün ve Geceler',
        'Hicret',
        'Medine Dönemi',
        'Mekke Dönemi',
        'Toplumumuzu Birleştiren Temel Değerler'
      ]
    },
    {
      id: 'db6_din_5',
      name: '5. Ünite - Kültürümüzdeki Dinî Motifler',
      topics: ['Dinin Türk-İslam Kültürüne Etkileri', 'Edebiyat ve Musiki (Ezan, İlahi, Mevlit vb.)', 'Gelenekler']
    }
  ]
};

function wrapUnitsAsSubject(canonId, rawUnits, baseMeta) {
  const meta = baseMeta || SUBJECT_VISUALS_6[canonId] || {
    id: canonId,
    name: canonId,
    emoji: '📘',
    gradient: 'from-indigo-500 to-violet-600',
    tone: 'indigo',
    url: DERSLIG_6_OVERVIEW_URL
  };
  const withHours = assignProportionalUnitHours(
    rawUnits.map((u) => ({
      id: String(u.id),
      name: String(u.name || '').trim(),
      url: u.url || meta.url,
      topics: Array.isArray(u.topics) && u.topics.length > 0 ? u.topics : [String(u.name || '').trim()]
    })),
    canonId
  );

  return {
    ...meta,
    themes: [
      {
        id: `${canonId}_g6_units`,
        name: `${meta.name} · 6. Sınıf Üniteleri`,
        units: withHours
      }
    ]
  };
}

export const DERSLIG_6_FALLBACK_SUBJECTS = SUBJECT_ORDER_6.map((canonId) =>
  wrapUnitsAsSubject(canonId, DB_FALLBACK_UNITS_BY_SUBJECT[canonId] || [])
);

/**
 * Dynamically builds the 6. Sınıf curriculum tree from Supabase `curData`
 * (falling back to the verified 6. Sınıf DB snapshot while hydrating).
 */
export function buildGrade6SubjectsFromDb(curData) {
  const grades = curData?.grades || [];
  const grade6 = grades.find((g) => /\b6\b|6\s*\.?\s*s[ıi]n[ıi]f/i.test(String(g?.name || '')));
  if (!grade6) {
    return DERSLIG_6_FALLBACK_SUBJECTS;
  }

  const dbSubjects = (curData?.subjects || []).filter((s) => String(s.gradeId) === String(grade6.id));
  if (dbSubjects.length === 0) {
    return DERSLIG_6_FALLBACK_SUBJECTS;
  }

  const dbUnits = curData?.units || [];
  const dbTopics = curData?.topics || [];
  const subjectsByCanon = new Map();

  dbSubjects.forEach((s) => {
    const canonId = canonicalSubjectKey(s.name) || s.id;
    const rawUnits = dbUnits
      .filter((u) => String(u.subjectId) === String(s.id))
      .sort(trSort)
      .map((u) => {
        const topics = dbTopics
          .filter((t) => String(t.unitId) === String(u.id))
          .sort(trSort)
          .map((t) => String(t.name || '').trim())
          .filter(Boolean);
        return {
          id: String(u.id),
          name: String(u.name || '').trim(),
          topics: topics.length > 0 ? topics : [String(u.name || '').trim()]
        };
      });

    if (rawUnits.length > 0) {
      const baseMeta = SUBJECT_VISUALS_6[canonId]
        ? { ...SUBJECT_VISUALS_6[canonId], name: s.name || SUBJECT_VISUALS_6[canonId].name }
        : {
            id: canonId,
            name: s.name,
            emoji: '📘',
            gradient: 'from-indigo-500 to-violet-600',
            tone: 'indigo',
            url: DERSLIG_6_OVERVIEW_URL
          };
      subjectsByCanon.set(canonId, wrapUnitsAsSubject(canonId, rawUnits, baseMeta));
    }
  });

  if (subjectsByCanon.size === 0) {
    return DERSLIG_6_FALLBACK_SUBJECTS;
  }

  const ordered = [];
  SUBJECT_ORDER_6.forEach((id) => {
    if (subjectsByCanon.has(id)) {
      ordered.push(subjectsByCanon.get(id));
      subjectsByCanon.delete(id);
    } else if (DB_FALLBACK_UNITS_BY_SUBJECT[id]) {
      ordered.push(wrapUnitsAsSubject(id, DB_FALLBACK_UNITS_BY_SUBJECT[id]));
    }
  });
  subjectsByCanon.forEach((extraSubj) => ordered.push(extraSubj));

  return ordered;
}

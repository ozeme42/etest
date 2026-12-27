import { DERSLIG_5_SUBJECTS } from './derslig5Curriculum';

/**
 * 2026-2027 MEB Resmi Çalışma Takvimi (Ortaokul 5. Sınıf - Türkiye Yüzyılı Maarif Modeli)
 * - 1. Dönem Başlangıcı: 14 Eylül 2026
 * - 1. Dönem Ara Tatili: 16-20 Kasım 2026
 * - Yarıyıl Tatili (15 Tatil): 25 Ocak - 5 Şubat 2027 (2 hafta)
 * - 2. Dönem Başlangıcı: 8 Şubat 2027
 * - 2. Dönem Ara Tatili ve Ramazan Bayramı: 8-12 Mart 2027
 * - Kurban Bayramı ve 19 Mayıs: 15-19 Mayıs 2027 (20-21 Mayıs ders günleri)
 * - Okulların Kapanışı: 25 Haziran 2027
 */
export const MEB_2026_2027_CALENDAR_META = {
  academicYear: '2026-2027',
  term1Start: '2026-09-14',
  term1BreakStart: '2026-11-16',
  term1BreakEnd: '2026-11-20',
  term1End: '2027-01-22',
  semesterBreakStart: '2027-01-25',
  semesterBreakEnd: '2027-02-05',
  term2Start: '2027-02-08',
  term2BreakStart: '2027-03-08',
  term2BreakEnd: '2027-03-12',
  academicEnd: '2027-06-25'
};

export const MEB_5_WEEKLY_HOURS = {
  turkce: 6,
  matematik: 5,
  'fen-bilimleri': 4,
  ingilizce: 3,
  'sosyal-bilgiler': 3,
  'din-kulturu': 2
};

const MONTHS_SHORT_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function toYMD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatWeekRange(mon, fri) {
  const sameMonth = mon.getMonth() === fri.getMonth();
  if (sameMonth) {
    return `${mon.getDate()}–${fri.getDate()} ${MONTHS_SHORT_TR[fri.getMonth()]} ${fri.getFullYear()}`;
  }
  return `${mon.getDate()} ${MONTHS_SHORT_TR[mon.getMonth()]} – ${fri.getDate()} ${MONTHS_SHORT_TR[fri.getMonth()]} ${fri.getFullYear()}`;
}

const HOLIDAY_MONDAYS = {
  '2026-11-16': { title: '1. Dönem Ara Tatili', term: 1 },
  '2027-01-25': { title: 'Yarıyıl Tatili (1. Hafta)', term: 1 },
  '2027-02-01': { title: 'Yarıyıl Tatili (2. Hafta)', term: 1 },
  '2027-03-08': { title: '2. Dönem Ara Tatili ve Ramazan Bayramı', term: 2 }
};

export const MEB_5_WEEK_NOTES = {
  7: { note: '29 Ekim', rowType: 'normal' },
  9: { note: '1. Yazılı · 10 Kasım', rowType: 'exam' },
  15: { note: 'Yılbaşı', rowType: 'normal' },
  16: { note: '2. Yazılı', rowType: 'exam' },
  18: { note: '1. Dönem Sonu', rowType: 'normal' },
  19: { note: '2. Dönem Başlangıcı', rowType: 'normal' },
  23: { note: '18 Mart', rowType: 'normal' },
  26: { note: '1. Yazılı', rowType: 'exam' },
  28: { note: '23 Nisan', rowType: 'normal' },
  32: { note: 'Kurban B. · 19 Mayıs', rowType: 'normal' },
  35: { note: '2. Yazılı', rowType: 'exam' },
  37: { note: 'Son Hafta', rowType: 'social' }
};

// Exact 37 instructional weeks (weekNo 1..37) -> [turkce, matematik, fen-bilimleri, ingilizce, sosyal-bilgiler, din-kulturu]
// Each entry references { u: unitId, i: topicIdx, th: displayTheme, sub: displaySubtopic }
export const MEB_5_OFFICIAL_WEEKLY_PLAN = {
  1: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 0, th: 'Oyun Dünyası', sub: 'Akıcı okuma, tahminde bulunma, geleneksel çocuk oyunları ve söz varlığı' },
    matematik: { u: 'mat_u_temel_geometrik', i: 0, th: 'Geometrik Şekiller', sub: 'Temel geometrik çizimler ve inşalar (nokta, doğru, ışın, doğru parçası)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 0, th: 'Gökyüzündeki Komşularımız', sub: 'Gökyüzündeki komşumuz: Güneş’in özellikleri ve yapısı' },
    ingilizce: { u: 'ing_u_oryantasyon', i: 0, th: 'Oryantasyon', sub: 'Tanışma, sınıf içi yönergeler ve 5. sınıf İngilizceye hazırlık' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 0, th: 'Birlikte Yaşamak', sub: 'Gruplar ve roller (aile, okul ve arkadaş gruplarındaki roller)' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 0, th: 'Allah İnancı', sub: 'Evrendeki mükemmel düzen' }
  },
  2: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 1, th: 'Oyun Dünyası', sub: 'Metnin yüzey anlamı, anahtar kelimeler, sokak ve kelime oyunları' },
    matematik: { u: 'mat_u_temel_geometrik', i: 1, th: 'Geometrik Şekiller', sub: 'Temel geometrik çizimler ve inşalar (çember, dikme ve paralellik)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 1, th: 'Gökyüzündeki Komşularımız', sub: 'Güneş’in dönme hareketi ve boyut karşılaştırmaları' },
    ingilizce: { u: 'ing_u_oryantasyon', i: 1, th: 'Tekrar (Revision)', sub: '4. sınıf temel kelime ve yapıların tekrarı' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 1, th: 'Birlikte Yaşamak', sub: 'Kültürel özelliklere saygı ve birlikte yaşama kültürü' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 1, th: 'Allah İnancı', sub: 'Allah’ın varlığı ve birliği' }
  },
  3: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 2, th: 'Oyun Dünyası', sub: 'Görselle iletilen anlam, gerçek/mecaz anlam ve oyun kuralları' },
    matematik: { u: 'mat_u_acilarin_olcusu', i: 0, th: 'Geometrik Şekiller', sub: 'Açı ölçme (açı çeşitleri ve açıölçer ile çizim)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 2, th: 'Gökyüzündeki Komşularımız', sub: 'Güneş ile ilgili modelleme ve gözlem etkinlikleri' },
    ingilizce: { u: 'ing_u_oryantasyon', i: 2, th: 'Tekrar (Revision)', sub: 'Günlük ifadeler, sayılar ve temel kalıpların pekiştirilmesi' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 2, th: 'Birlikte Yaşamak', sub: 'Kültürel özelliklere saygı ve birlikte yaşama kültürü' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 2, th: 'Allah İnancı', sub: 'Allah’ın varlığı ve birliği' }
  },
  4: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 3, th: 'Oyun Dünyası', sub: 'Dijital eğitici oyunlar, kelime ve cümle yazma, yazım kuralları' },
    matematik: { u: 'mat_u_acilarin_olcusu', i: 1, th: 'Geometrik Şekiller', sub: 'Açı ölçme (komşu, tümler, bütünler ve ters açılar)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 3, th: 'Gökyüzündeki Komşularımız', sub: 'Gökyüzündeki komşumuz: Ay’ın özellikleri ve hareketleri' },
    ingilizce: { u: 'ing_u_school_life', i: 0, th: '1. Tema: School Life', sub: 'Okuldaki kişiler, yerler, kurallar; to be, kişi zamirleri' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 3, th: 'Birlikte Yaşamak', sub: 'Yardımlaşma ve dayanışma faaliyetlerinin toplumsal birliğe etkisi' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 3, th: 'Allah İnancı', sub: 'Allah’ın güzel isimleri (Esma-i Hüsna)' }
  },
  5: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 4, th: 'Oyun Dünyası', sub: 'Betimleme paragrafı yazma, hazırlıksız konuşma ve beden dili' },
    matematik: { u: 'mat_u_cokgenler', i: 0, th: 'Geometrik Şekiller', sub: 'Çokgenler ve çember (çokgenlerin temel elemanları)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 4, th: 'Gökyüzündeki Komşularımız', sub: 'Ay’ın evreleri ve gözlem modelleri' },
    ingilizce: { u: 'ing_u_school_life', i: 1, th: '1. Tema: School Life', sub: 'Okul kulüpleri, hobiler; imperatives, mustn’t/can’t' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 4, th: 'Birlikte Yaşamak', sub: 'Yardımlaşma ve dayanışma faaliyetlerinin toplumsal birliğe etkisi' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 4, th: 'Allah İnancı', sub: 'Allah’ın güzel isimleri (Esma-i Hüsna)' }
  },
  6: {
    turkce: { u: 'tr_u_oyun_dunyasi', i: 5, th: 'Oyun Dünyası / Atatürk’ü Tanımak', sub: '1. tema atölye değerlendirmesi; 2. temaya giriş' },
    matematik: { u: 'mat_u_cokgenler', i: 1, th: 'Geometrik Şekiller', sub: 'Çokgenler (üçgen çeşitleri ve açı özellikleri)' },
    'fen-bilimleri': { u: 'fen_u_gokyuzu', i: 5, th: 'Gökyüzündeki Komşularımız', sub: 'Dünya’mız, Güneş ve Ay’ın birbirine göre hareketleri' },
    ingilizce: { u: 'ing_u_school_life', i: 2, th: '1. Tema: School Life', sub: 'Ülkeler, millî günler ve kutlamalar; a/an/the, who/what' },
    'sosyal-bilgiler': { u: 'sos_u_birlikte_yasamak', i: 5, th: 'Birlikte Yaşamak / Evimiz Dünya', sub: 'Yardımlaşma ve dayanışma; yaşadığı ilin göreceli konumuna giriş' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 5, th: 'Allah İnancı', sub: 'Bir sure öğreniyorum: İhlas Suresi ve anlamı' }
  },
  7: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 0, th: 'Atatürk’ü Tanımak', sub: 'Atatürk’ün bireysel ve toplumsal yönleri, Cumhuriyet ve bayrak' },
    matematik: { u: 'mat_u_cokgenler', i: 2, th: 'Geometrik Şekiller', sub: 'Çokgenler (dörtgenlerin temel özellikleri)' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 0, th: 'Kuvveti Tanıyalım', sub: 'Kuvvet ve kuvvetin ölçülmesi (Newton birimi)' },
    ingilizce: { u: 'ing_u_school_life', i: 3, th: '1. Tema: School Life', sub: 'Do you like + -ing?; 1. tema genel tekrar ve değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 0, th: 'Evimiz Dünya', sub: 'Yaşadığı ilin göreceli konumu (yeryüzü şekilleri, komşu iller)' },
    'din-kulturu': { u: 'din_u_allah_inanci', i: 6, th: 'Allah İnancı', sub: 'Bir sure öğreniyorum: İhlas Suresi (tekrar ve değerlendirme)' }
  },
  8: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 1, th: 'Atatürk’ü Tanımak', sub: 'Şiirin biçim özellikleri, söz sanatları ve İstiklâl Marşı' },
    matematik: { u: 'mat_u_cokgenler', i: 3, th: 'Geometrik Şekiller', sub: 'Çokgenler ve çember (tema sonu değerlendirme)' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 1, th: 'Kuvveti Tanıyalım', sub: 'Dinamometre tasarlama ve kuvvet ölçüm deneyleri' },
    ingilizce: { u: 'ing_u_classroom_life', i: 0, th: '2. Tema: Classroom Life', sub: 'Sınıf kuralları ve dili, dersler; simple present, there is/are' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 1, th: 'Evimiz Dünya', sub: 'Yaşadığı ilde doğal ve beşerî çevredeki değişim' },
    'din-kulturu': { u: 'din_u_namaz', i: 0, th: 'Namaz', sub: 'Allah’ın huzurunda olmak: Namaz ibadetinin anlamı' }
  },
  9: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 2, th: 'Atatürk’ü Tanımak', sub: 'Hikâye unsurları, metnin bölümleri; Atatürk Haftası etkinlikleri' },
    matematik: { u: 'mat_u_dogal_sayilar', i: 0, th: 'Sayılar ve Nicelikler (1)', sub: 'Çok basamaklı doğal sayıları okuma ve yazma' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 2, th: 'Kuvveti Tanıyalım', sub: 'Kuvvetin ölçülmesi ve dinamometre uygulamaları' },
    ingilizce: { u: 'ing_u_school_life', i: 4, th: 'Okul Temelli Planlama', sub: '1. Dönem 1. Yazılı (12 Kasım Perşembe, School Life) ve tekrar' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 2, th: 'Evimiz Dünya', sub: 'Yaşadığı ilde doğal ve beşerî çevredeki değişim (neden-sonuç)' },
    'din-kulturu': { u: 'din_u_namaz', i: 1, th: 'Namaz', sub: 'Allah’ın huzurunda olmak: Namazın çeşitleri ve vakitleri' }
  },
  10: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 3, th: 'Atatürk’ü Tanımak', sub: 'Millî Mücadele metinleri, öyküleyici ve betimleyici paragraf' },
    matematik: { u: 'mat_u_dogal_sayilar', i: 1, th: 'Sayılar ve Nicelikler (1)', sub: 'Çok basamaklı sayılarda basamak ve bölük değerlerini çözümleme' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 3, th: 'Kuvveti Tanıyalım', sub: 'Kuvvetin ölçülmesi; kütle ve ağırlık ilişkisine giriş' },
    ingilizce: { u: 'ing_u_classroom_life', i: 1, th: '2. Tema: Classroom Life', sub: 'Haftalık ders programı, sınıf eşyaları; nesne zamirleri' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 3, th: 'Evimiz Dünya', sub: 'Yaşadığı ilde meydana gelebilecek afetlerin etkileri' },
    'din-kulturu': { u: 'din_u_namaz', i: 2, th: 'Namaz', sub: 'Namazın kılınışı (namazın hazırlık şartları)' }
  },
  11: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 4, th: 'Atatürk’ü Tanımak', sub: 'Bağlantı ifadeleri, isim ve fiil ayrımı, noktalama işaretleri' },
    matematik: { u: 'mat_u_dogal_sayilarda_islemler', i: 0, th: 'Sayılar ve Nicelikler (1)', sub: 'Doğal sayılarla toplama ve çıkarma içeren problem çözme' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 4, th: 'Kuvveti Tanıyalım', sub: 'Kütle ve ağırlık ilişkisi (gezegenlere göre ağırlık değişimi)' },
    ingilizce: { u: 'ing_u_classroom_life', i: 2, th: '2. Tema: Classroom Life', sub: 'Haftanın günleri, saatleri sorma ve söyleme (What time...?)' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 4, th: 'Evimiz Dünya', sub: 'Afetlerin etkilerini azaltmaya yönelik farkındalık etkinliği' },
    'din-kulturu': { u: 'din_u_namaz', i: 3, th: 'Namaz', sub: 'Namazın kılınışı (namazın içindeki farzlar ve rükünler)' }
  },
  12: {
    turkce: { u: 'tr_u_ataturku_tanimak', i: 5, th: 'Atatürk’ü Tanımak', sub: '2. tema atölye çalışması, yazma ve konuşma değerlendirmesi' },
    matematik: { u: 'mat_u_dogal_sayilarda_islemler', i: 1, th: 'Sayılar ve Nicelikler (1)', sub: 'Doğal sayılarla çarpma ve bölme içeren problem çözme' },
    'fen-bilimleri': { u: 'fen_u_kuvvet', i: 5, th: 'Kuvveti Tanıyalım', sub: 'Sürtünme kuvveti (günlük yaşamdaki olumlu ve olumsuz etkileri)' },
    ingilizce: { u: 'ing_u_classroom_life', i: 3, th: '2. Tema: Classroom Life', sub: 'Sınıf içi diyaloglar ve 2. tema değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 5, th: 'Evimiz Dünya', sub: 'Ülkemize kara sınırı olan komşu devletler' },
    'din-kulturu': { u: 'din_u_namaz', i: 4, th: 'Namaz', sub: 'Namazın kılınışı (vakit namazlarının uygulamalı kılınışı)' }
  },
  13: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 0, th: 'Duygularımı Tanıyorum', sub: 'Temel duygular, olumlu ve olumsuz duygular, hikâye unsurları' },
    matematik: { u: 'mat_u_dogal_sayilarda_islemler', i: 2, th: 'Sayılar ve Nicelikler (1)', sub: 'Doğal sayılarla dört işlem problemleri ve tahmin stratejileri' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 0, th: 'Canlıların Yapısına Yolculuk', sub: 'Hücre ve temel kısımları (hücre zarı, sitoplazma, çekirdek)' },
    ingilizce: { u: 'ing_u_personal_life', i: 0, th: '3. Tema: Personal Life', sub: 'Vücudun temel bölümleri ve fiziksel özellikler; simple present' },
    'sosyal-bilgiler': { u: 'sos_u_evimiz_dunya', i: 6, th: 'Evimiz Dünya', sub: 'Ülkemize kara sınırı olan komşu devletler (afiş ve sunum)' },
    'din-kulturu': { u: 'din_u_namaz', i: 5, th: 'Namaz', sub: 'Namazın insana kazandırdıkları' }
  },
  14: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 1, th: 'Duygularımı Tanıyorum', sub: 'Metinde derin anlam, duyguyu fark etme ve yönetme' },
    matematik: { u: 'mat_u_dogal_sayilarda_islemler', i: 3, th: 'Sayılar (1) / Geometrik Nicelikler', sub: 'Dört işlem problem çözme; dikdörtgenin çevre uzunluğuna giriş' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 1, th: 'Canlıların Yapısına Yolculuk', sub: 'Bitki ve hayvan hücresinin karşılaştırılması, organeller' },
    ingilizce: { u: 'ing_u_personal_life', i: 1, th: '3. Tema: Personal Life', sub: 'Kıyafetler ve görünüm; iyelik sıfatları (possessive adjectives)' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 0, th: 'Ortak Mirasımız', sub: 'Ortak miras ögeleri (somut ve somut olmayan kültürel miras)' },
    'din-kulturu': { u: 'din_u_namaz', i: 6, th: 'Namaz', sub: 'Namazın insana kazandırdıkları (toplumsal ve bireysel etkiler)' }
  },
  15: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 2, th: 'Duygularımı Tanıyorum', sub: 'Sınıflandırma, düşünceyi geliştirme yolları, duygular ve davranış' },
    matematik: { u: 'mat_u_geometrik_nicelikler', i: 0, th: 'Geometrik Nicelikler', sub: 'Dikdörtgenin çevre uzunluğu ve problemleri' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 2, th: 'Canlıların Yapısına Yolculuk', sub: 'Hücre–doku–organ–sistem–organizma ilişkisi' },
    ingilizce: { u: 'ing_u_personal_life', i: 2, th: '3. Tema: Personal Life', sub: 'Günlük rutinler ve etkinlikler; sıklık zarfları, How often...?' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 1, th: 'Ortak Mirasımız', sub: 'Ortak miras ögeleri ve UNESCO Dünya Mirası örnekleri' },
    'din-kulturu': { u: 'din_u_namaz', i: 7, th: 'Namaz', sub: 'Bir dua öğreniyorum: Tahiyyat Duası ve anlamı' }
  },
  16: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 3, th: 'Duygularımı Tanıyorum', sub: 'Öyküleyici metin yazma, yazım ve noktalama uygulamaları' },
    matematik: { u: 'mat_u_geometrik_nicelikler', i: 1, th: 'Geometrik Nicelikler', sub: 'Dikdörtgenin alanı ve birim kare ilişkisi' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 3, th: 'Canlıların Yapısına Yolculuk', sub: 'Destek ve hareket sistemi (iskelet ve kemik çeşitleri)' },
    ingilizce: { u: 'ing_u_personal_life', i: 3, th: '3. Tema: Personal Life', sub: 'Question tags; 3. tema tekrar ve 1. dönem 2. yazılı' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 2, th: 'Ortak Mirasımız', sub: 'Anadolu’nun ilk yerleşim yerlerinde sosyal hayat (Göbeklitepe, Çatalhöyük)' },
    'din-kulturu': { u: 'din_u_namaz', i: 8, th: 'Namaz', sub: 'Tahiyyat Duası ve 2. ünite değerlendirme' }
  },
  17: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 4, th: 'Duygularımı Tanıyorum', sub: 'Yaratıcı yazı ve yaratıcı konuşma etkinlikleri' },
    matematik: { u: 'mat_u_geometrik_nicelikler', i: 2, th: 'Geometrik Nicelikler', sub: 'Aynı çevreye sahip dikdörtgenlerin alan ilişkileri' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 4, th: 'Canlıların Yapısına Yolculuk', sub: 'Eklemler ve kas çeşitleri (çizgili, düz ve kalp kası)' },
    ingilizce: { u: 'ing_u_family_life', i: 0, th: '4. Tema: Family Life', sub: 'Aile bireylerinin rutinleri; present continuous (şimdiki zaman)' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 3, th: 'Ortak Mirasımız', sub: 'Anadolu’nun ilk yerleşim yerlerinde sosyal hayat (Çayönü, Hacılar)' },
    'din-kulturu': { u: 'din_u_kuran', i: 0, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in iç düzeni (ayet, sure, cüz kavramları)' }
  },
  18: {
    turkce: { u: 'tr_u_duygularimi_taniyorum', i: 5, th: 'Duygularımı Tanıyorum', sub: '3. tema atölye değerlendirmesi ve 1. dönem kapanış' },
    matematik: { u: 'mat_u_geometrik_nicelikler', i: 3, th: 'Geometrik Nicelikler', sub: 'Dikdörtgenin çevre ve alan problemleri (tema değerlendirme)' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 5, th: 'Canlıların Yapısına Yolculuk', sub: 'Destek ve hareket sisteminin sağlığı' },
    ingilizce: { u: 'ing_u_family_life', i: 1, th: '4. Tema: Family Life', sub: 'Aile hobileri ve etkinlikler; şimdiki zaman vs. geniş zaman' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 4, th: 'Ortak Mirasımız', sub: 'Mezopotamya ve Anadolu medeniyetlerinin ortak mirasa katkıları' },
    'din-kulturu': { u: 'din_u_kuran', i: 1, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in iç düzeni (tekrar ve değerlendirme)' }
  },  19: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 0, th: 'Geleneklerimiz', sub: 'Selamlaşma, bayramlar, misafirperverlik; metinde derin anlam' },
    matematik: { u: 'mat_u_kesirler', i: 0, th: 'Sayılar ve Nicelikler (2)', sub: 'Kesirlerin farklı gösterimleri (birim, basit, bileşik, tam sayılı)' },
    'fen-bilimleri': { u: 'fen_u_canlilar', i: 6, th: 'Canlıların Yapısına Yolculuk', sub: 'Destek ve hareket sistemi sağlığı (ünite değerlendirme)' },
    ingilizce: { u: 'ing_u_family_life', i: 2, th: '4. Tema: Family Life', sub: 'Aile etkinlikleri, boş zamanlar; question tags' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 5, th: 'Ortak Mirasımız', sub: 'Mezopotamya ve Anadolu medeniyetleri (Sümer, Babil, Asur, Hitit, Lidya, İyon)' },
    'din-kulturu': { u: 'din_u_kuran', i: 2, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in temel özellikleri' }
  },
  20: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 1, th: 'Geleneklerimiz', sub: 'Komşuluk ve mutfak kültürü; karşılaştırma ifadeleri' },
    matematik: { u: 'mat_u_kesirler', i: 1, th: 'Sayılar ve Nicelikler (2)', sub: 'Kesirlerin ondalık gösterimi ve yüzde gösterimiyle ilişkisi' },
    'fen-bilimleri': { u: 'fen_u_isik', i: 0, th: 'Işığın Dünyası', sub: 'Işığın her yönde doğrusal yayılması' },
    ingilizce: { u: 'ing_u_family_life', i: 3, th: '4. Tema: Family Life', sub: 'Aile yaşamı konuşma/yazma projeleri ve 4. tema değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_ortak_mirasimiz', i: 6, th: 'Ortak Mirasımız / Demokrasimiz', sub: 'Medeniyetlerin ortak mirasa katkısı; demokrasi ve cumhuriyetin temel nitelikleri' },
    'din-kulturu': { u: 'din_u_kuran', i: 3, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in temel özellikleri (insana yol göstericiliği)' }
  },
  21: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 2, th: 'Geleneklerimiz', sub: 'El sanatları, kaybolmaya yüz tutan meslekler; özetleme' },
    matematik: { u: 'mat_u_kesirler', i: 2, th: 'Sayılar ve Nicelikler (2)', sub: 'Denk kesirler, genişletme ve sadeleştirme' },
    'fen-bilimleri': { u: 'fen_u_isik', i: 1, th: 'Işığın Dünyası', sub: 'Madde ve ışık (saydam, yarı saydam, opak maddeler)' },
    ingilizce: { u: 'ing_u_neighbourhood', i: 0, th: '5. Tema: Neighbourhood & City', sub: 'Mahalle ve şehirdeki dinlenme/gezi yerleri; there is/are' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 0, th: 'Yaşayan Demokrasimiz', sub: 'Etkin vatandaşın özellikleri ve önemi' },
    'din-kulturu': { u: 'din_u_kuran', i: 4, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in ana konuları (inanç, ibadet, ahlak, kıssalar)' }
  },
  22: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 3, th: 'Geleneklerimiz', sub: 'Yorumlama, niteleyen ve belirten kelimeler, tanıtma paragrafı' },
    matematik: { u: 'mat_u_karsilastirma', i: 0, th: 'Sayılar ve Nicelikler (2)', sub: 'Kesirlerin farklı gösterimleri ve kesirleri karşılaştırmaya giriş' },
    'fen-bilimleri': { u: 'fen_u_isik', i: 2, th: 'Işığın Dünyası', sub: 'Madde ve ışık; tam gölgenin oluşumu' },
    ingilizce: { u: 'ing_u_neighbourhood', i: 1, th: '5. Tema: Neighbourhood & City', sub: 'Farklı ev türleri ve şehir özellikleri; iyelik eki (’s)' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 1, th: 'Yaşayan Demokrasimiz', sub: 'Etkin vatandaşın özellikleri ve toplumsal düzene etkisi' },
    'din-kulturu': { u: 'din_u_kuran', i: 5, th: 'Kur’an-ı Kerim', sub: 'Kur’an-ı Kerim’in ana konuları (muamelat ve sosyal hayat)' }
  },
  23: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 4, th: 'Geleneklerimiz', sub: 'Yazılı özet oluşturma ve karşılaştırma yapma' },
    matematik: { u: 'mat_u_karsilastirma', i: 1, th: 'Sayılar ve Nicelikler (2)', sub: 'Paydaları veya payları eşit kesirleri karşılaştırma ve sıralama' },
    'fen-bilimleri': { u: 'fen_u_isik', i: 3, th: 'Işığın Dünyası / Maddenin Doğası', sub: 'Tam gölge büyüklüğünü etkileyen değişkenler; maddenin tanecikli yapısına giriş' },
    ingilizce: { u: 'ing_u_neighbourhood', i: 2, th: '5. Tema: Neighbourhood & City', sub: 'Şehirleri ve mekânları karşılaştırma (comparatives)' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 2, th: 'Yaşayan Demokrasimiz', sub: 'Etkin vatandaşın özellikleri ve önemi (pekiştirme)' },
    'din-kulturu': { u: 'din_u_kuran', i: 6, th: 'Kur’an-ı Kerim', sub: 'Bir sure öğreniyorum: Kevser Suresi ve anlamı' }
  },
  24: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 5, th: 'Geleneklerimiz', sub: '4. tema atölye çalışması ve değerlendirme' },
    matematik: { u: 'mat_u_karsilastirma', i: 2, th: 'Sayılar ve Nicelikler (2)', sub: 'Kesir, ondalık ve yüzde gösterimlerini karşılaştırma' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 0, th: 'Maddenin Doğası', sub: 'Maddenin tanecikli yapısı (katı, sıvı, gaz tanecik hareketleri)' },
    ingilizce: { u: 'ing_u_neighbourhood', i: 3, th: '5. Tema: Neighbourhood & City', sub: 'Şehir tanıtım sunumları ve 5. tema değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 3, th: 'Yaşayan Demokrasimiz', sub: 'Temel insan hak ve sorumluluklarının önemi' },
    'din-kulturu': { u: 'din_u_kuran', i: 7, th: 'Kur’an-ı Kerim', sub: 'Kevser Suresi (tekrar ve ünite değerlendirme)' }
  },
  25: {
    turkce: { u: 'tr_u_geleneklerimiz', i: 6, th: 'Geleneklerimiz / İletişim', sub: '4. tema kapanış; 5. Tema İletişim ve Sosyal İlişkiler’e giriş' },
    matematik: { u: 'mat_u_karsilastirma', i: 3, th: 'Sayılar ve Nicelikler (2)', sub: 'Kesirlerin karşılaştırılması ve sayı doğrusunda gösterimi' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 1, th: 'Maddenin Doğası', sub: 'Isı ve sıcaklık kavramları arasındaki farklar' },
    ingilizce: { u: 'ing_u_world', i: 0, th: '6. Tema: Life in the World', sub: 'Temel yiyecek ve içecek türleri; countable/uncountable nouns' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 4, th: 'Yaşayan Demokrasimiz', sub: 'Temel hak ve sorumlulukların günlük yaşamdaki yeri' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 0, th: 'Peygamber Kıssaları', sub: 'Allah’ın elçileri: Peygamberler ve görevleri' }
  },
  26: {
    turkce: { u: 'tr_u_iletisim', i: 0, th: 'İletişim ve Sosyal İlişkiler', sub: 'Aile içi ve arkadaşlarla iletişim, olumlu dil kullanımı, empati' },
    matematik: { u: 'mat_u_veri_toplama', i: 0, th: 'İstatistiksel Araştırma', sub: 'Araştırma sorusu oluşturma ve kategorik veri toplama' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 2, th: 'Maddenin Doğası', sub: 'Isı alışverişi ve sıcaklık dengesi deneyleri' },
    ingilizce: { u: 'ing_u_world', i: 1, th: '6. Tema: Life in the World', sub: 'Restoranda sipariş verme; can for permission, have got/has got' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 5, th: 'Yaşayan Demokrasimiz', sub: 'İhtiyaç durumunda veya sorunların çözümünde başvurulabilecek kurumlar' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 1, th: 'Peygamber Kıssaları', sub: 'Peygamberlerin ortak özellikleri (sıdk, emanet, tebliğ, fetanet, ismet)' }
  },
  27: {
    turkce: { u: 'tr_u_iletisim', i: 1, th: 'İletişim ve Sosyal İlişkiler', sub: 'Beden dili, iletişim kazaları, söz sanatları' },
    matematik: { u: 'mat_u_veri_toplama', i: 1, th: 'İstatistiksel Araştırma', sub: 'Kategorik verileri sıklık tablosu ve sütun grafiği ile gösterme' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 3, th: 'Maddenin Doğası', sub: 'Maddenin hâl değişimi (erime, donma, buharlaşma, yoğuşma, süblimleşme)' },
    ingilizce: { u: 'ing_u_world', i: 2, th: 'Okul Temelli Planlama', sub: '2. Dönem 1. Yazılı değerlendirmesi ve okul temelli etkinlikler' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 6, th: 'Yaşayan Demokrasimiz', sub: 'Başvurulabilecek kurumlar (muhtarlık, belediye, kaymakamlık, dilekçe)' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 2, th: 'Peygamber Kıssaları', sub: 'Allah’ın elçileri: Peygamberler (pekiştirme)' }
  },
  28: {
    turkce: { u: 'tr_u_iletisim', i: 2, th: 'İletişim ve Sosyal İlişkiler', sub: 'Açık ve örtük ifadeler, karşılaştırma ve özetleme' },
    matematik: { u: 'mat_u_veri_toplama', i: 2, th: 'İstatistiksel Araştırma', sub: 'Kategorik veri dağılımlarını yorumlama ve çıkarım yapma' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 4, th: 'Maddenin Doğası', sub: 'Maddenin hâl değişimi; madde ve ısı (ısı iletkenliği)' },
    ingilizce: { u: 'ing_u_world', i: 3, th: '6. Tema: Life in the World', sub: 'Şehirdeki yemek festivalleri; How many...?; 6. tema değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_yasayan_demokrasimiz', i: 7, th: 'Demokrasimiz / Ekonomi', sub: 'Başvurulabilecek kurumlar; kaynakların verimli kullanımına giriş' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 3, th: 'Peygamber Kıssaları', sub: 'Kur’an-ı Kerim’den öğütler: Peygamber kıssaları' }
  },
  29: {
    turkce: { u: 'tr_u_iletisim', i: 3, th: 'İletişim ve Sosyal İlişkiler', sub: 'Sıralı-kronolojik metin yazma ve yorum yazma' },
    matematik: { u: 'mat_u_veri_toplama', i: 3, th: 'İstatistiksel Araştırma', sub: 'İstatistiksel araştırma sürecini tamamlama ve değerlendirme' },
    'fen-bilimleri': { u: 'fen_u_madde', i: 5, th: 'Maddenin Doğası', sub: 'Madde ve ısı (ısı iletimi, ısı yalıtımı ve binalarda enerji tasarrufu)' },
    ingilizce: { u: 'ing_u_nature', i: 0, th: '7. Tema: Life in Nature', sub: 'Hayvan türleri ve vahşi hayvanlar; can for ability' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 0, th: 'Hayatımızdaki Ekonomi', sub: 'Kaynakların verimli kullanımı ve Sıfır Atık (5D yaklaşımı)' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 4, th: 'Peygamber Kıssaları', sub: 'Kur’an-ı Kerim’den öğütler: Peygamber kıssalarından çıkarılacak dersler' }
  },
  30: {
    turkce: { u: 'tr_u_iletisim', i: 4, th: 'İletişim ve Sosyal İlişkiler', sub: '5. tema atölye çalışması ve tema sonu değerlendirme' },
    matematik: { u: 'mat_u_veri_toplama', i: 4, th: 'İstatistik / Cebirsel Düşünme', sub: 'Kategorik veri kapanışı; eşitliğin korunumu kavramı' },
    'fen-bilimleri': { u: 'fen_u_elektrik', i: 0, th: 'Yaşamımızdaki Elektrik', sub: 'Devre elemanlarının sembollerle gösterimi' },
    ingilizce: { u: 'ing_u_nature', i: 1, th: '7. Tema: Life in Nature', sub: 'Yaşam alanları (habitats) ve doğayı koruma; must, where' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 1, th: 'Hayatımızdaki Ekonomi', sub: 'Bütçe oluşturma (gelir-gider dengesi, ihtiyaç ve istekler)' },
    'din-kulturu': { u: 'din_u_peygamber_kissalari', i: 5, th: 'Peygamber Kıssaları', sub: 'Bir sure öğreniyorum: Kureyş Suresi ve anlamı' }
  },
  31: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 0, th: 'Sağlıklı Yaşıyorum', sub: 'Sağlıklı beslenme, düzenli uyku; bilgilendirici metinde önemli bilgiler' },
    matematik: { u: 'mat_u_cebirsel_dusunme', i: 0, th: 'İşlemlerle Cebirsel Düşünme', sub: 'Değişme, birleşme ve çarpmanın dağılma özellikleri' },
    'fen-bilimleri': { u: 'fen_u_elektrik', i: 1, th: 'Yaşamımızdaki Elektrik', sub: 'Basit elektrik devre şemaları çizme ve kurma' },
    ingilizce: { u: 'ing_u_nature', i: 2, th: '7. Tema: Life in Nature', sub: 'Hayvanları ve doğayı karşılaştırma (comparatives & superlatives)' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 2, th: 'Hayatımızdaki Ekonomi', sub: 'Bütçe oluşturma (bireysel ve aile bütçesi planlaması)' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 0, th: 'Mimarimizde Dinî Motifler', sub: 'Dinin mimarimize etkisi' }
  },
  32: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 1, th: 'Sağlıklı Yaşıyorum', sub: 'Egzersiz ve spor metinleri (20–21 Mayıs ders günleri)' },
    matematik: { u: 'mat_u_cebirsel_dusunme', i: 1, th: 'İşlemlerle Cebirsel Düşünme', sub: 'İşlem önceliği ve örüntülere giriş' },
    'fen-bilimleri': { u: 'fen_u_elektrik', i: 2, th: 'Yaşamımızdaki Elektrik', sub: 'Devre şemaları; ampul parlaklığını etkileyen değişkenler' },
    ingilizce: { u: 'ing_u_nature', i: 3, th: '7. Tema: Life in Nature', sub: '7. tema tekrar ve değerlendirme' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 3, th: 'Hayatımızdaki Ekonomi', sub: 'Yaşadığım ildeki ekonomik faaliyetler (tarım, sanayi, hizmet)' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 1, th: 'Mimarimizde Dinî Motifler', sub: 'Camileri tanıyalım (cami bölümleri: mihrap, minber, kürsü, şadırvan)' }
  },
  33: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 2, th: 'Sağlıklı Yaşıyorum', sub: 'İlk yardım, ergenlik dönemi ve ruhsal sağlık; metinde derin anlam' },
    matematik: { u: 'mat_u_cebirsel_dusunme', i: 2, th: 'İşlemlerle Cebirsel Düşünme', sub: 'Sayı ve şekil örüntüleri, kural bulma' },
    'fen-bilimleri': { u: 'fen_u_elektrik', i: 3, th: 'Yaşamımızdaki Elektrik', sub: 'Basit elektrik devresinde pil ve ampul sayısının parlaklığa etkisi' },
    ingilizce: { u: 'ing_u_universe', i: 0, th: '8. Tema: Universe & Future', sub: 'Dünya gezegeni ve doğa olayları; be going to (gelecek planları)' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 4, th: 'Hayatımızdaki Ekonomi', sub: 'Yaşadığım ildeki ekonomik faaliyetlerin sınıflandırılması' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 2, th: 'Mimarimizde Dinî Motifler', sub: 'Camileri tanıyalım (camilerin toplumsal ve kültürel işlevi)' }
  },
  34: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 3, th: 'Sağlıklı Yaşıyorum', sub: 'Hazırlıklı konuşma planlama ve sunma' },
    matematik: { u: 'mat_u_cebirsel_dusunme', i: 3, th: 'İşlemlerle Cebirsel Düşünme', sub: 'Temel aritmetik işlemler ve algoritma oluşturma' },
    'fen-bilimleri': { u: 'fen_u_surdurulebilir', i: 0, th: 'Sürdürülebilir Yaşam', sub: 'Evsel atıklar ve geri dönüşüm süreçleri' },
    ingilizce: { u: 'ing_u_universe', i: 1, th: '8. Tema: Universe & Future', sub: 'Tatil türleri, okul tatilleri ve gidilecek yerler' },
    'sosyal-bilgiler': { u: 'sos_u_hayatimizdaki_ekonomi', i: 5, th: 'Hayatımızdaki Ekonomi', sub: 'Yaşadığım ildeki ekonomik faaliyetler (sürdürülebilir kalkınma)' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 3, th: 'Mimarimizde Dinî Motifler', sub: 'Kültürümüzden cami örnekleri (Selimiye, Süleymaniye, Sultanahmet)' }
  },
  35: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 4, th: 'Sağlıklı Yaşıyorum', sub: 'Sözlü ve yazılı tartışma, gerekçeli görüş bildirme' },
    matematik: { u: 'mat_u_cebirsel_dusunme', i: 4, th: 'Cebirsel Düşünme / Olasılık', sub: 'Algoritma; öznel olasılık (imkânsız, az/eşit/çok olasılıklı, kesin)' },
    'fen-bilimleri': { u: 'fen_u_surdurulebilir', i: 1, th: 'Sürdürülebilir Yaşam', sub: 'Atık yönetimi, yeniden kullanım ve kaynak tasarrufu' },
    ingilizce: { u: 'ing_u_universe', i: 2, th: '8. Tema: Universe & Future', sub: 'Tatil etkinlikleri ve planları; 2. dönem 2. yazılı' },
    'sosyal-bilgiler': { u: 'sos_u_teknoloji', i: 0, th: 'Teknoloji ve Sosyal Bilimler', sub: 'Teknolojik gelişmelerin toplum hayatına etkileri' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 4, th: 'Mimarimizde Dinî Motifler', sub: 'Kültürümüzden cami örnekleri (Anadolu ve yakın çevre örnekleri)' }
  },
  36: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 5, th: 'Sağlıklı Yaşıyorum', sub: '6. tema atölye değerlendirmesi ve yıl sonu okuma-yazma özeti' },
    matematik: { u: 'mat_u_olasilik', i: 0, th: 'Veriden Olasılığa', sub: 'Öznel olasılık olaylarını sıralama ve değerlendirme' },
    'fen-bilimleri': { u: 'fen_u_surdurulebilir', i: 2, th: 'Sürdürülebilir Yaşam', sub: 'Sürdürülebilir yaşam projeleri ve yıl sonu değerlendirme' },
    ingilizce: { u: 'ing_u_universe', i: 3, th: '8. Tema: Universe & Future', sub: '8. tema kapanış, yaz tatili planları sunumu ve yıl sonu tekrarı' },
    'sosyal-bilgiler': { u: 'sos_u_teknoloji', i: 1, th: 'Teknoloji ve Sosyal Bilimler', sub: 'Teknolojik ürünlerin bilinçli kullanımı ve dijital ayak izi' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 5, th: 'Mimarimizde Dinî Motifler', sub: 'Kültürümüzden cami örnekleri (ünite ve yıl sonu değerlendirme)' }
  },
  37: {
    turkce: { u: 'tr_u_saglikli_yasiyorum', i: 6, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal, kültürel ve sportif etkinlikler' },
    matematik: { u: 'mat_u_olasilik', i: 1, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal etkinlik haftası' },
    'fen-bilimleri': { u: 'fen_u_surdurulebilir', i: 3, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal etkinlik haftası' },
    ingilizce: { u: 'ing_u_universe', i: 4, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal etkinlik haftası' },
    'sosyal-bilgiler': { u: 'sos_u_teknoloji', i: 2, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal etkinlik haftası' },
    'din-kulturu': { u: 'din_u_mimarimizde', i: 6, th: 'Sosyal Etkinlik Haftası', sub: 'Okul temelli planlama kapsamında sosyal etkinlik haftası' }
  }
};

export function buildMeb2026Calendar() {
  const weeks = [];
  const cursor = new Date(2026, 8, 14, 12, 0, 0);
  const endLimit = new Date(2027, 5, 25, 12, 0, 0);
  let instructionalWeek = 0;

  while (cursor <= endLimit) {
    const mon = new Date(cursor);
    const fri = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 4, 12, 0, 0);
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 12, 0, 0);
    const startYMD = toYMD(mon);
    const friYMD = toYMD(fri);
    const endYMD = toYMD(sun);
    const term = startYMD >= '2027-02-08' ? 2 : 1;
    const holidayInfo = HOLIDAY_MONDAYS[startYMD] || null;

    if (holidayInfo) {
      weeks.push({
        id: `break_${startYMD}`,
        weekNo: null,
        isBreak: true,
        breakTitle: holidayInfo.title,
        term: holidayInfo.term,
        startYMD,
        friYMD,
        endYMD,
        dateRangeLabel: formatWeekRange(mon, fri),
        monthLabel: `${MONTHS_SHORT_TR[mon.getMonth()]} ${mon.getFullYear()}`
      });
    } else {
      instructionalWeek += 1;
      const noteInfo = MEB_5_WEEK_NOTES[instructionalWeek] || null;
      weeks.push({
        id: `week_${instructionalWeek}`,
        weekNo: instructionalWeek,
        isBreak: false,
        breakTitle: null,
        weekNote: noteInfo?.note || null,
        rowType: noteInfo?.rowType || 'normal',
        term,
        startYMD,
        friYMD,
        endYMD,
        dateRangeLabel: formatWeekRange(mon, fri),
        monthLabel: `${MONTHS_SHORT_TR[mon.getMonth()]} ${mon.getFullYear()}`
      });
    }

    cursor.setDate(cursor.getDate() + 7);
  }

  return weeks;
}

function buildOfficialGrade5SubjectSchedule(subjects) {
  const LEGACY_UNIT_ALIASES = {
    ing_u_oryantasyon: 'ing_u_people_places',
    ing_u_school_life: 'ing_u_people_places',
    ing_u_classroom_life: 'ing_u_classroom_objects',
    ing_u_personal_life: 'ing_u_body_parts',
    ing_u_family_life: 'ing_u_family_routines',
    ing_u_neighbourhood: 'ing_u_places_city',
    ing_u_world: 'ing_u_basic_food',
    ing_u_nature: 'ing_u_animals_nature',
    ing_u_universe: 'ing_u_planet_earth'
  };

  const unitLookup = new Map();
  subjects.forEach((subj) => {
    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        unitLookup.set(unit.id, { subjId: subj.id, theme, unit });
      });
    });
  });

  // Compute span counts per (subjId, unitId) across weeks 1..37
  const unitWeekListMap = new Map();
  for (let w = 1; w <= 37; w++) {
    const row = MEB_5_OFFICIAL_WEEKLY_PLAN[w];
    if (!row) continue;
    Object.entries(row).forEach(([subjId, cell]) => {
      const k = `${subjId}::${cell.u}`;
      const list = unitWeekListMap.get(k) || [];
      list.push(w);
      unitWeekListMap.set(k, list);
    });
  }

  return (weekNo, subjId) => {
    const row = MEB_5_OFFICIAL_WEEKLY_PLAN[weekNo];
    const cell = row?.[subjId];
    if (!cell) return null;
    const meta = unitLookup.get(cell.u) || unitLookup.get(LEGACY_UNIT_ALIASES[cell.u]);
    const unitWeeks = unitWeekListMap.get(`${subjId}::${cell.u}`) || [weekNo];
    const weekInUnit = Math.max(1, unitWeeks.indexOf(weekNo) + 1);
    const unitSpanWeeks = unitWeeks.length;
    const topics = meta?.unit?.topics || [];
    const topicKey = `${cell.u}__${cell.i}`;

    return {
      themeId: meta?.theme?.id || cell.u,
      themeName: cell.th || meta?.theme?.name || '',
      unitId: cell.u,
      unitName: meta?.unit?.name || cell.th || '',
      unitUrl: meta?.unit?.url || '',
      unitHours: meta?.unit?.hours || 10,
      weekInUnit,
      unitSpanWeeks,
      topicsThisWeek: [cell.sub],
      topicEntriesThisWeek: [
        {
          name: cell.sub,
          key: topicKey,
          index: cell.i
        }
      ],
      allUnitTopics: topics
    };
  };
}

function allocateUnitsToWeeks(subject, totalInstructionalWeeks) {
  const flatUnits = [];
  subject.themes.forEach((theme) => {
    theme.units.forEach((unit) => {
      flatUnits.push({
        theme,
        unit,
        hours: Math.max(1, Number(unit.hours) || 10)
      });
    });
  });

  if (flatUnits.length === 0) return [];

  const totalHours = flatUnits.reduce((sum, entry) => sum + entry.hours, 0);
  const rawShares = flatUnits.map((entry, idx) => {
    const exact = (entry.hours / totalHours) * totalInstructionalWeeks;
    const base = Math.max(1, Math.floor(exact));
    return { idx, base, rem: exact - Math.floor(exact) };
  });

  let allocated = rawShares.reduce((s, r) => s + r.base, 0);

  if (allocated < totalInstructionalWeeks) {
    const byRemDesc = [...rawShares].sort((a, b) => b.rem - a.rem);
    let ptr = 0;
    while (allocated < totalInstructionalWeeks) {
      byRemDesc[ptr % byRemDesc.length].base += 1;
      allocated += 1;
      ptr += 1;
    }
  } else if (allocated > totalInstructionalWeeks) {
    const byRemAsc = [...rawShares].sort((a, b) => a.rem - b.rem);
    let safety = 0;
    while (allocated > totalInstructionalWeeks && safety < 200) {
      safety += 1;
      for (const item of byRemAsc) {
        if (allocated <= totalInstructionalWeeks) break;
        if (item.base > 1) {
          item.base -= 1;
          allocated -= 1;
        }
      }
    }
  }

  const perWeekAssignments = [];
  flatUnits.forEach((entry, uIdx) => {
    const spanWeeks = rawShares[uIdx].base;
    const topics = entry.unit.topics || [];

    for (let w = 0; w < spanWeeks; w++) {
      const startTopic = Math.min(
        Math.max(0, topics.length - 1),
        Math.floor((w * topics.length) / spanWeeks)
      );
      const nextTopic = Math.min(
        topics.length,
        Math.floor(((w + 1) * topics.length) / spanWeeks)
      );
      const sliceFromIdx = topics.length > 0 ? startTopic : 0;
      const sliceToIdx =
        topics.length === 0
          ? 0
          : w === spanWeeks - 1
          ? topics.length
          : Math.max(sliceFromIdx + 1, nextTopic);
      const topicEntriesThisWeek = [];
      for (let tIdx = sliceFromIdx; tIdx < sliceToIdx && tIdx < topics.length; tIdx++) {
        topicEntriesThisWeek.push({
          name: topics[tIdx],
          key: `${entry.unit.id}__${tIdx}`,
          index: tIdx
        });
      }
      const topicsThisWeek = topicEntriesThisWeek.map((t) => t.name);

      perWeekAssignments.push({
        themeId: entry.theme.id,
        themeName: entry.theme.name,
        unitId: entry.unit.id,
        unitName: entry.unit.name,
        unitUrl: entry.unit.url,
        unitHours: entry.hours,
        weekInUnit: w + 1,
        unitSpanWeeks: spanWeeks,
        topicsThisWeek,
        topicEntriesThisWeek,
        allUnitTopics: topics
      });
    }
  });

  return perWeekAssignments;
}

let _cachedSchedule = null;

export function getMebWeeklyScheduleForSubjects(subjects = DERSLIG_5_SUBJECTS, weeklyHoursMap = MEB_5_WEEKLY_HOURS) {
  const calendarWeeks = buildMeb2026Calendar();
  const instructionalWeeks = calendarWeeks.filter((w) => !w.isBreak);
  const totalInstructionalWeeks = instructionalWeeks.length;

  const isOfficialGrade5 =
    subjects === DERSLIG_5_SUBJECTS ||
    subjects.some((s) => s?.id === 'turkce' && (s.themes || []).some((t) => t?.id === 'tr_oyun_dunyasi'));

  const getOfficialCell = isOfficialGrade5 ? buildOfficialGrade5SubjectSchedule(subjects) : null;

  const subjectSchedules = {};
  if (!isOfficialGrade5) {
    subjects.forEach((subj) => {
      subjectSchedules[subj.id] = allocateUnitsToWeeks(subj, totalInstructionalWeeks);
    });
  }

  let instIndex = 0;
  const rows = calendarWeeks.map((calWeek) => {
    if (calWeek.isBreak) {
      return {
        ...calWeek,
        subjects: {}
      };
    }

    const subjMap = {};
    subjects.forEach((subj) => {
      subjMap[subj.id] = isOfficialGrade5
        ? getOfficialCell(calWeek.weekNo, subj.id)
        : subjectSchedules[subj.id]?.[instIndex] || null;
    });
    instIndex += 1;

    return {
      ...calWeek,
      subjects: subjMap
    };
  });

  return {
    rows,
    totalInstructionalWeeks,
    totalCalendarWeeks: calendarWeeks.length,
    weeklyHoursTotal: Object.values(weeklyHoursMap || MEB_5_WEEKLY_HOURS).reduce((a, b) => a + b, 0)
  };
}

export function getMeb5WeeklySchedule() {
  if (_cachedSchedule) return _cachedSchedule;
  _cachedSchedule = getMebWeeklyScheduleForSubjects(DERSLIG_5_SUBJECTS, MEB_5_WEEKLY_HOURS);
  return _cachedSchedule;
}

export function findActiveMebWeek(rows = [], refDate = new Date()) {
  const ymd = toYMD(refDate);
  const exact = rows.find((r) => ymd >= r.startYMD && ymd <= r.endYMD);
  if (exact) return exact;
  if (ymd < '2026-09-14') return rows[0] || null;
  if (ymd > '2027-06-25') return rows[rows.length - 1] || null;
  return rows.find((r) => !r.isBreak) || rows[0] || null;
}
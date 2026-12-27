const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

const BOOK_ID = 'tb_hiz_5_mat_haftalik_deneme';
const SUBJECT_ID = 'sub_hiz_mat_5';

const haftaToTopic = (h) => {
  if (h <= 7) return 'top_hiz_mat_5_t1';
  if (h <= 13) return 'top_hiz_mat_5_t2';
  if (h <= 16) return 'top_hiz_mat_5_t3';
  if (h <= 22) return 'top_hiz_mat_5_t4';
  if (h <= 25) return 'top_hiz_mat_5_t5';
  if (h <= 28) return 'top_hiz_mat_5_t6';
  return 'top_hiz_mat_5_t7';
};

const yaziliHazirlikData = [
  {
    hafta: 1,
    answers: {
      '1': '[BA]',
      '2': '[ST] doğru parçası, [FH ışını, VY doğrusu (kareli zeminde çizim)',
      '3': '7 br',
      '4': 'a. H noktası | b. [HZ ile [HY ışınları | c. 3 farklı şekilde: Ĥ, ZĤY ve YĤZ | d. 3 farklı şekilde: H açısı, ZHY açısı ve YHZ açısı',
      '5': '[OE], [OB] ve [OA]',
      '6': 'a. Yarıçap uzunluğu: 3 cm, Çap uzunluğu: 6 cm | b. Yarıçap uzunluğu: 2 cm, Çap uzunluğu: 4 cm',
      '7': '4 cm',
      '8': 's doğrusu ile m doğrusu; y doğrusu ile a doğrusu',
      '9': '[FA] ⊥ d; [GB] ⊥ d'
    }
  },
  {
    hafta: 2,
    answers: {
      '1': 'k // t',
      '2': 'C noktasından D noktasına doğru CD ışını çizimi',
      '3': 'a. D | b. Y | c. D | d. D',
      '4': 'Yarıçap uzunluğu 3 br olan özdeş çemberler çizilir (4 çember, çaplar 3 br aralıklarla)',
      '5': 'L merkezli, 4 br yarıçaplı çember çizimi (K ve M noktalarından geçer)',
      '6': 'F noktası M noktası ile, H noktası M noktası ile birleştirilir.',
      '7': '6 br (S ve T doğrusuna dikme çizimi)',
      '8': 'VZ // RT (VZ doğrusu RT doğrusuna paraleldir) | VR // YS (VR doğrusu YS doğrusuna paraleldir) | VR // ZT (VR doğrusu ZT doğrusuna paraleldir) | YS // ZT (YS doğrusu ZT doğrusuna paraleldir)',
      '9': 'M merkezli ve r yarıçaplı çember çizimi'
    }
  },
  {
    hafta: 3,
    answers: {
      '1': "Dar açı: 14°, 40°, 49° ... gibi 90°'den küçük açılar yazılabilir. | Geniş açı: 91°, 120°, 150° ... gibi 90°'den büyük 180°'den küçük açılar yazılabilir.",
      '2': 'a. Dik açı | b. Doğru açı | c. Geniş açı',
      '3': 'Açıölçer üzerinde 120° ölçüsünde açı çizimi',
      '4': '112°',
      '5': 'EFC açısı',
      '6': "Eş açının diğer kolu [AE'dir.",
      '7': 'EFH açısı',
      '8': 'ACE açısı'
    }
  },
  {
    hafta: 4,
    answers: {
      '1': 'a. Geniş açı | b. Dar açı | c. Geniş açı | d. Dar açı',
      '2': 'z ve y doğruları yatay paralel/çakışık çizimi',
      '3': 'm, p ve r doğruları paralel dikey ışınlar olarak çizilir',
      '4': 'ABD ile DBE açıları | ABD ile DBC açıları | DBE ile EBC açıları | ABE ile EBC açıları',
      '5': '58°',
      '6': '65°',
      '7': 'a açısı ile d açısı | b açısı ile e açısı | c açısı ile f açısı',
      '8': 'r açısı ile v açısı dik açılardır.',
      '9': 'm(AOC) = 32°, m(BOD) = 32°, m(BOC) = 148°',
      '10': '43°'
    }
  },
  {
    hafta: 5,
    answers: {
      '1': 'Köşe, Kenar, İç açı',
      '2': 'a. Çokgendir. | b. Çokgendir. | c. Çokgen değildir. | d. Çokgen değildir.',
      '3': 'DYN, YND ve NDY açıları',
      '4': 'EHPST beşgeni ve HPSTE beşgeni',
      '5': 'Y, Z, V köşeli üçgen çizimi',
      '6': '7 adet köşesi vardır.',
      '7': 'Bir beşgen çizilir (5 farklı doğrunun ardışık kesişimi).',
      '8': 'a. Altıgen | b. Yedigen | c. Ongen',
      '9': 'CDFG dörtgeni ya da CFHG dörtgeni',
      '10': '8 cm uzunluğundaki parçaların sayısı: 40 ÷ 8 = 5 olur. Bu 5 parça kullanılarak bir beşgen oluşturulur.'
    }
  },
  {
    hafta: 6,
    answers: {
      '1': 'Altıgenin tüm köşegenlerinin çizimi',
      '2': '68°',
      '3': 'GBA ve DBC (B köşesindeki dış açılar) | BGK ve DGH (G köşesindeki dış açılar) | BDE ve GDF (D köşesindeki dış açılar)',
      '4': 'Kenar uzunluğu 8 br olan bir kare çizilir.',
      '5': '60°',
      '6': '5 köşegen çizilir.',
      '7': '45 cm',
      '8': '96°, 108°, 84°, 72°',
      '9': 'Köşegenler: [AD] ve [AE] | Köşegen olmayanlar: [BG] ve [CH]'
    }
  },
  {
    hafta: 7,
    answers: {
      '1': 'Çeşitkenar üçgen, İkizkenar üçgen, Eşkenar üçgen',
      '2': 'Dar açılı üçgen, Dik açılı üçgen, Geniş açılı üçgen',
      '3': 'Dik üçgen çizimi',
      '4': 'a. Çeşitkenar üçgen | b. İkizkenar üçgen | c. Eşkenar üçgen | d. Çeşitkenar üçgen',
      '5': 'a. Geniş açılı üçgen | b. Dik açılı üçgen | c. Dar açılı üçgen | d. Geniş açılı üçgen',
      '6': '56°',
      '7': '10 cm',
      '8': '12 cm',
      '9': 'Oluşan üçgen ikizkenar üçgendir (kenarlar: 3 br, 4 br, 4 br).'
    }
  },
  {
    hafta: 8,
    answers: {
      '1': 'Altı milyon seksen üç bin iki yüz on',
      '2': '30 000 204 089',
      '3': '7: Milyarlar basamağı | 0: Yüz milyonlar basamağı | 2: On milyonlar basamağı | 1: Milyonlar basamağı | 4: Yüz binler basamağı | 8: On binler basamağı | 9: Binler basamağı | 6: Yüzler basamağı | 5: Onlar basamağı | 3: Birler basamağı',
      '4': '254: Milyarlar bölüğü | 673: Milyonlar bölüğü | 450: Binler bölüğü | 148: Birler bölüğü',
      '5': 'Sayı: 20 348 492 173 | Okunuşu: Yirmi milyar üç yüz kırk sekiz milyon dört yüz doksan iki bin yüz yetmiş üç',
      '6': 'Sayı: 3 059 804 | Okunuşu: Üç milyon elli dokuz bin sekiz yüz dört',
      '7': 'Sayı: 470 028 609 | Okunuşu: Dört yüz yetmiş milyon yirmi sekiz bin altı yüz dokuz',
      '8': '187 304 970 037 > 67 004 304 510 > 19 978 990 001',
      '9': 'Sayı: 98 765 421 | Okunuşu: Doksan sekiz milyon yedi yüz altmış beş bin dört yüz yirmi bir',
      '10': "Mısır: 112 716 598 | Hindistan: 1 428 627 663 | Nijerya: 223 804 632 | Nüfusu en fazla olan ülke Hindistan, en az olan ülke Mısır'dır.",
      '11': "Sayı: 802 070 450'dir. ▲ = 2 ve ★ = 7 bulunur."
    }
  },
  {
    hafta: 9,
    answers: {
      '1': '27 234',
      '2': '19 198',
      '3': '9000',
      '4': '19 + 1 = 20, 64 + 1 = 65, 65 - 20 = 45',
      '5': '18 + 12 + 26 = 30 + 26 = 56',
      '6': '10 915 kg',
      '7': "Montun fiyatı: 2725 TL'dir. Çantanın fiyatı: 2854 TL'dir.",
      '8': '25 191',
      '9': '53',
      '10': '105 mm'
    }
  },
  {
    hafta: 10,
    answers: {
      '1': '132 615',
      '2': '74 (2368 ÷ 32 = 74, kalan 0)',
      '3': "● = 2, ▲ = 4 ve ■ = 4'tür.",
      '4': 'Bölüm: 128, Kalan: 2',
      '5': '25 200',
      '6': '28 000 mL',
      '7': '268 L',
      '8': 'Bot: 1920 TL, Ceket: 960 TL',
      '9': '15 cm',
      '10': '■ = 1404, ▲ = 36, ■ ÷ ▲ = 1404 ÷ 36 = 39 bulunur.'
    }
  },
  {
    hafta: 11,
    answers: {
      '1': 'a. 500 | b. 2400 | c. 6000 | d. 135 000',
      '2': '42 × 2 = 84 | 84 × 2 = 168 | 168 × 2 = 336',
      '3': "5 ile zihinden çarpma işlemi uygulanmıştır. İşlem 28 × 5'tir.",
      '4': '200 × 4 = 800 | 800 ÷ 100 = 8',
      '5': '100',
      '6': '48 sayısının onluklarına ve birliklerine ayrılıp ayrı ayrı 6 ile çarpıldığı, ardından elde edilen sonuçların toplandığı görülür. Burada 48 × 6 işleminin zihinden işlem adımları gösterilmiştir.',
      '7': 'Tahminî sonuç: 50, Gerçek sonuç: 47, Fark: 3 bulunur.',
      '8': '4 adet',
      '9': 'En yakın onluğa yuvarlanarak yapılan işlemin sonucu gerçek sonuca daha yakındır.',
      '10': '7 soru fazladır.'
    }
  },
  {
    hafta: 12,
    answers: {
      '1': 'a. 100 | b. 3000',
      '2': '3485 (41 × 85 = 3485)',
      '3': '310',
      '4': '56 adet',
      '5': '2 paket',
      '6': '37 adet',
      '7': '174',
      '8': '14 kitap',
      '9': '43 ve 26',
      '10': '1 km'
    }
  },
  {
    hafta: 13,
    answers: {
      '1': 'a. 35 gün | b. 2 gün 8 saat | c. 385 dakika',
      '2': '11 yıl 9 ay 23 gün',
      '3': '27 öğrenci',
      '4': '5 adet',
      '5': '17 535 TL',
      '6': '10.03.2014',
      '7': '2. kumaştan almıştır, 175 TL öder.',
      '8': '21.40',
      '9': 'YILDIZSU'
    }
  },
  {
    hafta: 14,
    answers: {
      '1': '21 cm',
      '2': '20 cm',
      '3': '60 cm',
      '4': 'Çevresi 14 br olan dikdörtgenler: 6 br × 1 br, 5 br × 2 br, 4 br × 3 br',
      '5': '58 m',
      '6': '42 cm',
      '7': '20 cm',
      '8': '4 farklı',
      '9': 'a. Çevre: 2 × (8 + 5) = 26 br | b. Çevre: 2 × (9 + 4) = 26 br | c. Çevre: 2 × (12 + 2) = 28 br | Mavi ve yeşil dikdörtgenlerin çevre uzunlukları birbirine eşittir.'
    }
  },
  {
    hafta: 15,
    answers: {
      '1': '41 br²',
      '2': '55 br²',
      '3': '2 farklı değer alabilir.',
      '4': '144 cm²',
      '5': '15 cm²',
      '6': '24 cm',
      '7': 'Alanı 12 br² olan dikdörtgenler: 12 br × 1 br (Çevre: 26 br), 6 br × 2 br (Çevre: 16 br), 4 br × 3 br (Çevre: 14 br)',
      '8': 'I: 4 × 8 = 32 cm² | II: 6 × 9 = 54 cm² | III: 2 × 16 = 32 cm² | I ve III numaralı dikdörtgenlerin alanları birbirine eşittir.',
      '9': '1. dikdörtgen: 40 cm | 2. dikdörtgen: 44 cm',
      '10': "En büyük değer 146 cm'dir."
    }
  },
  {
    hafta: 16,
    answers: {
      '1': '6 br × 1 br (Alan: 6 br²), 5 br × 2 br (Alan: 10 br²), 4 br × 3 br (Alan: 12 br²)',
      '2': 'En büyük: 20 cm² | En küçük: 8 cm²',
      '3': '96 adet',
      '4': '8000 cm²',
      '5': '1890 kg',
      '6': '342 L',
      '7': '2320 cm²'
    }
  },
  {
    hafta: 17,
    answers: {
      '1': 'a. 1/10 | b. 1/5 | c. 2/7',
      '2': 'a. 1/7 | b. 5/12 | c. 3/8',
      '3': '1, 2, 3 ve 4',
      '4': '1/17 > 1/24 > 1/32',
      '5': 'a. Bileşik kesir | b. Basit kesir | c. Tam sayılı kesir',
      '6': 'a. 5/3 | b. 13/4 | c. 8 tam 1/2 | d. 3 tam 4/5',
      '7': '1 bütün ve 5/8 (13/8) modellenmesi',
      '8': '11/6 = 1 tam 5/6',
      '9': '4 tam 1/2',
      '10': '5 tam 1/3 bardak ya da 5 tam 1/4 bardak olabilir.'
    }
  },
  {
    hafta: 18,
    answers: {
      '1': 'a. 1 tam 1/3 | b. 2 tam 1/4 | c. 4 tam 1/6',
      '2': 'a. 1/3 | b. 2/3 | c. 3/2',
      '3': 'a. 24 | b. 32',
      '4': 'Soldaki: 7 br | Sağdaki: 8 br',
      '5': '6 bölme boyanmalıdır.',
      '6': '25 br²',
      '7': '10/25',
      '8': "1/3'idir."
    }
  },
  {
    hafta: 19,
    answers: {
      '1': 'a. 0,9 | b. 0,47 | c. 1,6',
      '2': 'a. 1/2 | b. 1 tam 4/5 | c. 2 tam 9/20',
      '3': 'a. Sıfır tam onda üç | b. Bir tam onda bir | c. İki tam yüzde dört',
      '4': '1,4 (1 tam + 4/10 modelleme)',
      '5': '9,50 TL',
      '6': 'a. %8 | b. %75',
      '7': '%55',
      '8': '● = 2, ▲ = 6',
      '9': '35',
      '10': '9/25',
      '11': '2 mavi halka'
    }
  },
  {
    hafta: 20,
    answers: {
      '1': '4/9 > 1/3 > 2/9',
      '2': '3/5 > 4/15',
      '3': 'a. Bütüne daha yakındır. | b. Sıfıra daha yakındır. | c. Yarıma daha yakındır.',
      '4': '8/14 = 4/7 ve 13/7 = 1 tam 6/7 olduğundan 13/7 > 8/14',
      '5': 'Yeşil',
      '6': '3',
      '7': 'Sarı tel kesilir.',
      '8': 'En az 13 parça daha boyanmalıdır.',
      '9': '5/30 ve 2/15',
      '10': 'En fazla lahmacunu Derya, en az lahmacunu da Kader yemiştir.'
    }
  },
  {
    hafta: 21,
    answers: {
      '1': '0,09 < 0,39 < 0,4',
      '2': 'Sayı doğrusunda 0,8 noktasının gösterimi',
      '3': '● yerine 6, 7, 8 ve 9 doğal sayıları yazılabilir.',
      '4': '%14 < %81 < %92',
      '5': 'a. Çeyrek | b. Bütün | c. Yarım',
      '6': 'En az nüfus yaşlı nüfusu, en fazla nüfus da yetişkin nüfusudur.',
      '7': 'Ayşe yeşil renkli, Cemal pembe renkli topu almıştır.',
      '8': 'Modellenen kesir: 2/8 = 0,25 (0,2 ile 0,3 arası)',
      '9': 'A: 1,32 | B: 1,38',
      '10': 'Kutunun ve topun kütlesi ekranda görünür, kütüğün kütlesi ekranda görünmez.'
    }
  },
  {
    hafta: 22,
    answers: {
      '1': '1. satır: 0,06 ve %6 | 2. satır: 1/5 ve %20 | 3. satır: 4/5 ve 0,8',
      '2': '%45 < 0,5 < 11/20',
      '3': 'A = 2 tam 3/5 = 2 tam 6/10 = 2,6 (kitap yanıt anahtarında basım hatası: 2 tam 6/20)',
      '4': '0,15',
      '5': '1. karışım: koyu pembe | 2. karışım: açık pembe',
      '6': '76, 78, 79, 80, 81, 82 ve 83',
      '7': 'Şeker',
      '8': '%48 < 0,64 < 3/2',
      '9': "Yeşil çizgi, kırmızı çizginin az bir miktar uzağına paralel olarak çizilirse küçük parçanın alanının 0,4 m² ve büyük parçanın alanının da 3/5 m² olabileceği tahmin edilir."
    }
  },
  {
    hafta: 23,
    answers: {
      '1': 'II, IV, I, III şeklinde sıralama yapılır.',
      '2': 'Turuncu kart',
      '3': 'Elektrikli araç kullanıcıları ile çalışmalıdır.',
      '4': 'Yaşlarına Göre Öğrenci Sayısı (çetele): 4 yaş: 6 | 5 yaş: 4 | 6 yaş: 3',
      '5': 'Beslenilen Hayvan Türlerinin Sayısı: Kedi: 10 | Köpek: 3 | Kuş: 2',
      '6': 'Öğrencilerin Sevdiği Renkler: Mavi: 8 | Mor: 5 | Pembe: 9 | Kırmızı: 7',
      '7': 'a. İşe gelirken hangi ulaşım aracını kullanıyorsunuz? | b. En sevdiğiniz kahve türü nedir? | c. En sık satın aldığınız elektronik cihaz türü nedir?',
      '8': 'Araştırma bulguları yalnızca veri toplanan grubun sonuçlarını temsil etmelidir. Dolayısıyla şehir genelinde bir genelleme yapılması uygun değildir.',
      '9': 'En Sevilen Dersler (çetele): Türkçe: 3 | Matematik: 5 | Fen bilimleri: 2 | Sosyal bilgiler: 2 | Resim: 3',
      '10': '5/B Sınıfındaki Öğrencilerin Günlük Dijital Ekran Süreleri: 1 saat ve daha az: 5 | 1 saatten fazla 2 saatten az: 3 | 2 saat ve daha fazla: 7'
    }
  },
  {
    hafta: 24,
    answers: {
      '1': 'a. şekil | b. nokta',
      '2': 'Sevilen Film Türleri sütun grafiği: Animasyon: 4 | Aksiyon: 2 | Komedi: 6 | Fantastik: 3 | Bilim-Kurgu: 3',
      '3': 'Kutudaki Topların Renklerine Göre Sayıları nokta grafiği: Mavi: 6 | Mor: 3 | Yeşil: 9',
      '4': 'Atılan Basket Sayıları nokta grafiği: Arda: 5 | Gizem: 4 | Berke: 3',
      '5': 'Daire grafiği: Yayla %20 | Mercimek %30 | Tavuk suyu %35 | Ezogelin %15',
      '6': 'Kitap Türü sütun grafiği: Hikâye: 6 | Masal: 4 | Şiir: 2'
    }
  },
  {
    hafta: 25,
    answers: {
      '1': 'a. (a: D, b: Y, c: D) | b. 54 | c. C takımının galibiyet sayısı en fazla olduğundan en başarılı takım olduğu söylenebilir.',
      '2': "Esin'in kumbarasındaki lira cinsinden para miktarı 400'den fazla 500'den az olan değerlerdir.",
      '3': 'Kek sayısı: 6 | Kurabiye sayısı: 14',
      '4': 'a. Çay, kahve, soda ve meyve suyu | b. 150',
      '5': 'Ali ve Zeynep hedefledikleri sürelerden daha kısa sürede koşmuştur.',
      '6': 'a. En fazla: okul servisi, En az: bisiklet | b. Özel araç | c. Doğru değildir. Çünkü sınıfın yarısı olması için okul servisi kullananların dağılımının %50 olması gerekirdi. %35 < %50 olduğundan sınıfın yarısından daha azı okul servisi kullanmaktadır.'
    }
  },
  {
    hafta: 26,
    answers: {
      '1': "Bir kefeye 3 kg ve 6 kg'lık ağırlıklar, diğer kefeye de 1 kg ve 8 kg'lık ağırlıklar koyulmalıdır.",
      '2': '1. adımda toplama işleminin birleşme özelliği kullanılmıştır. | 3. adımda toplama işleminin değişme özelliği kullanılmıştır.',
      '3': 'a. 23 | b. 15 | c. 3 | d. 7',
      '4': 'Yeşil alan: (5 × 6) br² | Mor alan: (5 × 2) br² | Toplam alan: 5 × (6 + 2) br² şeklinde yazılabilir.',
      '5': '6 × (6 - 2) ya da (6 × 6) - (6 × 2)',
      '6': 'a. 12 × (20 - 8) ya da (12 × 20) - (12 × 8) | b. 8 × (14 + 6) ya da (8 × 14) + (8 × 6) | c. Bamya: (8 × 6) m², Biber: (8 × 12) m², Toplam alan: (8 × 6) + (8 × 12) = 8 × (6 + 12) şeklinde ifade edilebilir.',
      '7': 'a. Eşitlik bozulur. | b. Eşitlik korunur. | c. Eşitlik korunur.'
    }
  },
  {
    hafta: 27,
    answers: {
      '1': '2³: İkinin küpü | 4³: Dördün küpü | 5²: Beşin karesi | 6³: Altının küpü',
      '2': 'a. 5 × 5 × 5 = 125 | b. 7 × 7 = 49 | c. 9 × 9 × 9 = 729 | d. 11 × 11 = 121',
      '3': '4 × 4 × 4 = 4³ = 64',
      '4': '7³ > 6³ > 12² > 8²',
      '5': 'a. 5 | b. 12 | c. 26 | d. 3',
      '6': 'a. 25 + 10 | b. (60 ÷ 2) + 20 | c. (8 × 3) ÷ 2 - 4',
      '7': '50 g',
      '8': '(6 × 5) ÷ 3 = 30 ÷ 3 = 10 poşet bulunur.',
      '9': 'II numaralı anahtar'
    }
  },
  {
    hafta: 28,
    answers: {
      '1': "Örüntü 2'şer azalmaktadır. | 4. adım: 16 - 2 = 14 | 5. adım: 14 - 2 = 12 bulunur.",
      '2': "Örüntü 8'den başlayıp 4'er artmaktadır. (Sabit fark) × (Adım sayısı) = 4 × Adım sayısı. 1. adım için: 4 × 1 = 4. 1. adımda 8 olduğu göz önüne alınarak örüntü kuralı: 4 × Adım sayısı + 4 şeklinde yazılabilir ve adım sayısının 4 katının 4 fazlası şeklinde ifade edilebilir.",
      '3': '1. adım: 2 × 1 + 1 = 3 | 2. adım: 2 × 2 + 1 = 5 | 3. adım: 2 × 3 + 1 = 7 | 4. adım: 2 × 4 + 1 = 9 | 5. adım: 2 × 5 + 1 = 11 | Örüntü: 3, 5, 7, 9, 11, ...',
      '4': '7, 10, 13, 16, 19, 22, 25, 28',
      '5': "Ardışık her iki gün arasındaki fidan sayısının farkı 5'tir. Dikilen toplam fidan sayısı: 5 + 10 + 15 + 20 + 25 + 30 + 35 + 40 = 180 bulunur.",
      '6': '4. adım şekli: tabanda 7, üstünde 5, üstünde 3, tepede 1 kare (piramit, toplam 16 kare)',
      '7': 'Adım-Mavi-Kırmızı tablosu: 4. adım: 8 mavi, 7 kırmızı | 5. adım: 10 mavi, 9 kırmızı | 6. adım: 12 mavi, 11 kırmızı | 7. adım: 14 mavi, 13 kırmızı',
      '8': 'Akış şeması sembolleri eşleştirme sırası: Paralelkenar: 2 | Oval: 1 | Eşkenar dörtgen: 3 | Dikdörtgen: 5 | Dalgalı belge: 4',
      '9': 'Algoritma sırası: Başla -> Sebzeleri yıka -> Sebzeleri doğra -> Doğranmış sebzeleri boş bir kaba koy -> Sos hazırla -> Sosu kabın içine dök -> Kaptaki malzemeleri karıştır -> Servis et -> Bitir'
    }
  },
  {
    hafta: 29,
    answers: {
      '1': 'a. imkânsız | b. kesin',
      '2': 'a. Y | b. D',
      '3': 'a. ✓ | b. ✗ | c. ✓',
      '4': 'a. İ | b. İ | c. K | d. İ | e. K',
      '5': '1 Kesin ✓',
      '6': '0 İmkânsız ✓',
      '7': 'a. ✓ | c. ✓ | d. ✓ | e. ✓ | g. ✓ | h. ✓ (b ve f işaretlenmez)',
      '8': '0 İmkânsız ✓',
      '9': 'Eşit ✓',
      '10': '1 ✓',
      '11': 'Spektrumdaki değer eşit olasılık durumunu göstermektedir. Yani kutudaki mor ve sarı top sayıları eşit olmalıdır. Kutuda 4 sarı, 2 mor top bulunmaktadır. Dolayısıyla kutuya en az 2 mor top eklenmelidir.'
    }
  },
  {
    hafta: 30,
    answers: {
      '1': 'a. ✗ | b. ✗ | c. ✓ | d. ✓ | e. ✗ | f. ✗ | g. ✓ | h. ✓',
      '2': 'Eşit ile 1 arasında işaretlenir. Bu olay çok olasılıklıdır.',
      '3': 'a. ✓ | c. ✓ (b ve d işaretlenmez)',
      '4': '0 ile Eşit arasında işaretlenir. Bu olay az olasılıklıdır.',
      '5': 'a. Çok olasılıklıdır | b. Eşit olasılıklıdır | c. Çok olasılıklıdır | d. Az olasılıklıdır',
      '6': 'a. Ç | b. A | c. Ç | d. A',
      '7': '2 top kırmızıya, 1 top maviye boyanmalıdır.',
      '8': 'a. Y | b. D | c. Y | d. Y',
      '9': 'En az 4 çikolatalı kurabiye yenildiğinde istenen durum gerçekleşir.',
      '10': '5 tanesi'
    }
  }
];

async function main() {
  console.log('=== Step 1: Fetching existing tracked_books & tests for', BOOK_ID, '===');
  const { data: book, error: bErr } = await supabase
    .from('tracked_books')
    .select('*')
    .eq('id', BOOK_ID)
    .single();
  if (bErr || !book) {
    console.error('Failed to fetch book:', bErr);
    process.exit(1);
  }

  const { data: existingTests, error: tErr } = await supabase
    .from('tracked_book_tests')
    .select('*')
    .eq('book_id', BOOK_ID);
  if (tErr) {
    console.error('Failed to fetch tests:', tErr);
    process.exit(1);
  }

  // Keep existing MC tests (d01..d37)
  const mcTests = (existingTests || []).filter(t => !t.is_open_ended && !t.id.includes('_yh'));
  console.log('Existing MC tests:', mcTests.length);

  // Build 30 open-ended Haftanın Yazılı Hazırlığı payloads
  const yhPayloads = yaziliHazirlikData.map(item => {
    const qCount = Object.keys(item.answers).length;
    const topicId = haftaToTopic(item.hafta);
    const id = `tbt_hiz_mat_5_yh${String(item.hafta).padStart(2, '0')}`;
    const answerKeyWithMeta = {
      ...item.answers,
      __meta: {
        isOpenEnded: true,
        questionType: 'acik_uclu',
        startQuestionNumber: 1
      }
    };
    return {
      id,
      book_id: BOOK_ID,
      subject_id: SUBJECT_ID,
      topic_id: topicId,
      name: `${item.hafta}. Hafta - Haftanın Yazılı Hazırlığı`,
      question_count: qCount,
      answer_key: answerKeyWithMeta,
      option_count: 0,
      pdf_url: '',
      is_open_ended: true,
      question_type: 'acik_uclu'
    };
  });

  const totalYhQ = yhPayloads.reduce((acc, t) => acc + t.question_count, 0);
  console.log(`Prepared ${yhPayloads.length} open-ended tests (${totalYhQ} questions).`);

  console.log('=== Step 2: Upserting 30 open-ended tests into tracked_book_tests ===');
  for (let i = 0; i < yhPayloads.length; i += 15) {
    const chunk = yhPayloads.slice(i, i + 15);
    const { error: uErr } = await supabase
      .from('tracked_book_tests')
      .upsert(chunk, { onConflict: 'id' });
    if (uErr) {
      console.error('Upsert error:', uErr);
      process.exit(1);
    }
    console.log(`Upserted YH ${i + 1}..${Math.min(i + 15, yhPayloads.length)}`);
  }

  // Step 3: Rebuild subjects[].topics[].tests in exact physical book order:
  // For each Hafta h (1..30): MC Deneme -> Haftanın Yazılı Hazırlığı
  // Then after last Hafta of each Tema: Tema Değerlendirme Deneme
  console.log('=== Step 3: Rebuilding embedded subjects order in tracked_books ===');
  const allCombined = [...mcTests, ...yhPayloads];
  const sortScore = (t) => {
    const hMatch = String(t.name || '').match(/^(\d+)\.\s*Hafta\s*-\s*(Deneme|Haftanın)/i);
    if (hMatch) {
      const h = parseInt(hMatch[1], 10);
      const isYh = hMatch[2].toLowerCase().startsWith('hafta');
      return h * 10 + (isYh ? 2 : 1);
    }
    // Tema Değerlendirme goes right after the last hafta of its topic
    return 9999;
  };

  const toEmbedded = (t, order) => ({
    id: t.id,
    book_id: BOOK_ID,
    bookId: BOOK_ID,
    subject_id: SUBJECT_ID,
    subjectId: SUBJECT_ID,
    topic_id: t.topic_id,
    topicId: t.topic_id,
    name: t.name,
    question_count: t.question_count,
    questionCount: t.question_count,
    answer_key: t.answer_key,
    answerKey: t.answer_key,
    option_count: t.option_count,
    optionCount: t.option_count,
    pdf_url: '',
    pdfUrl: '',
    is_open_ended: Boolean(t.is_open_ended),
    isOpenEnded: Boolean(t.is_open_ended),
    question_type: t.question_type || (t.is_open_ended ? 'acik_uclu' : 'coktan_secmeli'),
    questionType: t.question_type || (t.is_open_ended ? 'acik_uclu' : 'coktan_secmeli'),
    order,
    orderIndex: order
  });

  let globalOrder = 1;
  const updatedSubjects = (book.subjects || []).map(subj => {
    if (subj.__meta || subj.id === '__book_meta__') return subj;
    const updatedTopics = (subj.topics || []).map(top => {
      const topicTests = allCombined
        .filter(t => t.topic_id === top.id)
        .sort((a, b) => sortScore(a) - sortScore(b));
      const embedded = topicTests.map(t => toEmbedded(t, globalOrder++));
      return { ...top, tests: embedded };
    });
    return { ...subj, topics: updatedTopics };
  });

  const updatedRawData = {
    ...(book.raw_data || {}),
    pdfUrl: '',
    pdf_url: '',
    hideAnswerKey: true,
    subjects: updatedSubjects
  };

  const { error: bookUpdErr } = await supabase
    .from('tracked_books')
    .update({
      subjects: updatedSubjects,
      raw_data: updatedRawData
    })
    .eq('id', BOOK_ID);
  if (bookUpdErr) {
    console.error('Book update error:', bookUpdErr);
    process.exit(1);
  }
  console.log('Successfully updated tracked_books embedded order!');

  console.log('=== Step 4: Verifying final state from Supabase ===');
  const { data: verifyAll, error: vErr } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, option_count, is_open_ended, question_type, pdf_url')
    .eq('book_id', BOOK_ID);
  if (vErr) {
    console.error('Verify error:', vErr);
    process.exit(1);
  }
  const vMc = verifyAll.filter(t => !t.is_open_ended);
  const vOe = verifyAll.filter(t => t.is_open_ended);
  const mcQ = vMc.reduce((a, t) => a + (t.question_count || 0), 0);
  const oeQ = vOe.reduce((a, t) => a + (t.question_count || 0), 0);
  const nonEmptyPdf = verifyAll.filter(t => t.pdf_url && t.pdf_url.length > 0).length;
  console.log(`Total tests: ${verifyAll.length} (MC: ${vMc.length} [${mcQ} soru], Açık Uçlu: ${vOe.length} [${oeQ} soru], Toplam: ${mcQ + oeQ} soru, PDF'li: ${nonEmptyPdf})`);

  console.log('=== Step 5: Syncing backup.json ===');
  try {
    const backup = JSON.parse(fs.readFileSync('backup.json', 'utf8'));
    const data = backup[0].backup_data;
    const { data: freshBook } = await supabase.from('tracked_books').select('*').eq('id', BOOK_ID).single();
    const { data: freshTests } = await supabase.from('tracked_book_tests').select('*').eq('book_id', BOOK_ID);
    data.tracked_books = (data.tracked_books || []).filter(b => b.id !== BOOK_ID);
    data.tracked_books.push(freshBook);
    data.tracked_book_tests = (data.tracked_book_tests || []).filter(t => t.book_id !== BOOK_ID);
    data.tracked_book_tests.push(...freshTests);
    fs.writeFileSync('backup.json', JSON.stringify(backup, null, 2), 'utf8');
    console.log('Successfully synced backup.json!');
  } catch (err) {
    console.warn('Warning syncing backup.json:', err.message);
  }

  console.log('=== ALL DONE ===');
}

main();
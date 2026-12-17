/**
 * MEB Türkiye Yüzyılı Maarif Modeli (TYMM) 5. Sınıf Resmi Müfredat Ağacı
 * Güncelleme: 2026-2027 MEB Çerçeve Yıllık Planları (37 Hafta · Haftada 23 Saat · Yılda 809 Saat)
 * 6 Ana Ders: Türkçe (216s), Matematik (180s), Fen Bilimleri (134s), Sosyal Bilgiler (103s), İngilizce (108s), Din Kültürü ve Ahlak Bilgisi (68s)
 */

export const DERSLIG_5_OVERVIEW_URL = 'https://www.derslig.com/5-sinif';

export const DERSLIG_5_SUBJECTS = [
  {
    id: 'turkce',
    name: 'Türkçe',
    emoji: '📘',
    gradient: 'from-rose-500 to-pink-600',
    tone: 'rose',
    url: 'https://www.derslig.com/5-sinif/turkce',
    themes: [
      {
        id: 'tr_oyun_dunyasi',
        name: '1. Tema: Oyun Dünyası',
        units: [
          {
            id: 'tr_u_oyun_dunyasi',
            name: 'Oyun Dünyası',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/oyun-dunyasi',
            topics: [
              'Akıcı okuma, tahminde bulunma, geleneksel çocuk oyunları ve söz varlığı',
              'Metnin yüzey anlamı, anahtar kelimeler, sokak ve kelime oyunları',
              'Görselle iletilen anlam, gerçek/mecaz anlam ve oyun kuralları',
              'Dijital eğitici oyunlar, kelime ve cümle yazma, yazım kuralları',
              'Betimleme paragrafı yazma, hazırlıksız konuşma ve beden dili',
              '1. tema atölye değerlendirmesi ve 2. temaya giriş'
            ]
          }
        ]
      },
      {
        id: 'tr_ataturku_tanimak',
        name: '2. Tema: Atatürk’ü Tanımak',
        units: [
          {
            id: 'tr_u_ataturku_tanimak',
            name: 'Atatürk’ü Tanımak',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/ataturku-tanimak',
            topics: [
              'Atatürk’ün bireysel ve toplumsal yönleri, Cumhuriyet ve bayrak',
              'Şiirin biçim özellikleri, söz sanatları ve İstiklâl Marşı',
              'Hikâye unsurları, metnin bölümleri; Atatürk Haftası etkinlikleri',
              'Millî Mücadele metinleri, öyküleyici ve betimleyici paragraf',
              'Bağlantı ifadeleri, isim ve fiil ayrımı, noktalama işaretleri',
              '2. tema atölye çalışması, yazma ve konuşma değerlendirmesi'
            ]
          }
        ]
      },
      {
        id: 'tr_duygularimi_taniyorum',
        name: '3. Tema: Duygularımı Tanıyorum',
        units: [
          {
            id: 'tr_u_duygularimi_taniyorum',
            name: 'Duygularımı Tanıyorum',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/duygularimi-taniyorum',
            topics: [
              'Temel duygular, olumlu ve olumsuz duygular, hikâye unsurları',
              'Metinde derin anlam, duyguyu fark etme ve yönetme',
              'Sınıflandırma, düşünceyi geliştirme yolları, duygular ve davranış',
              'Öyküleyici metin yazma, yazım ve noktalama uygulamaları',
              'Yaratıcı yazı ve yaratıcı konuşma etkinlikleri',
              '3. tema atölye değerlendirmesi ve 1. dönem kapanış'
            ]
          }
        ]
      },
      {
        id: 'tr_geleneklerimiz',
        name: '4. Tema: Geleneklerimiz',
        units: [
          {
            id: 'tr_u_geleneklerimiz',
            name: 'Geleneklerimiz',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/geleneklerimiz',
            topics: [
              'Selamlaşma, bayramlar, misafirperverlik; metinde derin anlam',
              'Komşuluk ve mutfak kültürü; karşılaştırma ifadeleri',
              'El sanatları, kaybolmaya yüz tutan meslekler; özetleme',
              'Yorumlama, niteleyen ve belirten kelimeler, tanıtma paragrafı',
              'Yazılı özet oluşturma ve karşılaştırma yapma',
              '4. tema atölye çalışması ve değerlendirme',
              '4. tema kapanış ve 5. temaya giriş'
            ]
          }
        ]
      },
      {
        id: 'tr_iletisim',
        name: '5. Tema: İletişim ve Sosyal İlişkiler',
        units: [
          {
            id: 'tr_u_iletisim',
            name: 'İletişim ve Sosyal İlişkiler',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/iletisim-ve-sosyal-iliskiler',
            topics: [
              'Aile içi ve arkadaşlarla iletişim, olumlu dil kullanımı, empati',
              'Beden dili, iletişim kazaları, söz sanatları',
              'Açık ve örtük ifadeler, karşılaştırma ve özetleme',
              'Sıralı-kronolojik metin yazma ve yorum yazma',
              '5. tema atölye çalışması ve tema sonu değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'tr_saglikli_yasiyorum',
        name: '6. Tema: Sağlıklı Yaşıyorum',
        units: [
          {
            id: 'tr_u_saglikli_yasiyorum',
            name: 'Sağlıklı Yaşıyorum',
            hours: 36,
            url: 'https://www.derslig.com/5-sinif/turkce/saglikli-yasiyorum',
            topics: [
              'Sağlıklı beslenme, düzenli uyku; bilgilendirici metinde önemli bilgiler',
              'Egzersiz ve spor metinleri',
              'İlk yardım, ergenlik dönemi ve ruhsal sağlık; metinde derin anlam',
              'Hazırlıklı konuşma planlama ve sunma',
              'Sözlü ve yazılı tartışma, gerekçeli görüş bildirme',
              '6. tema atölye değerlendirmesi ve yıl sonu okuma-yazma özeti',
              'Sosyal Etkinlik Haftası: sosyal, kültürel ve sportif etkinlikler'
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'matematik',
    name: 'Matematik',
    emoji: '📐',
    gradient: 'from-blue-500 to-indigo-600',
    tone: 'blue',
    url: 'https://www.derslig.com/5-sinif/matematik',
    themes: [
      {
        id: 'mat_geometrik_sekiller',
        name: '1. Tema: Geometrik Şekiller',
        units: [
          {
            id: 'mat_u_temel_geometrik',
            name: 'Bölüm 1: Temel Geometrik Çizimler ve İnşalar',
            hours: 10,
            url: 'https://www.derslig.com/5-sinif/matematik/temel-geometrik-kavramlar-ve-cizimler',
            topics: [
              'Temel geometrik çizimler ve inşalar (nokta, doğru, ışın, doğru parçası)',
              'Temel geometrik çizimler ve inşalar (çember, dikme ve paralellik)'
            ]
          },
          {
            id: 'mat_u_acilarin_olcusu',
            name: 'Bölüm 2: Açı Ölçme',
            hours: 10,
            url: 'https://www.derslig.com/5-sinif/matematik/acilarin-olcusu',
            topics: [
              'Açı ölçme (açı çeşitleri ve açıölçer ile çizim)',
              'Açı ölçme (komşu, tümler, bütünler ve ters açılar)'
            ]
          },
          {
            id: 'mat_u_cokgenler',
            name: 'Bölüm 3: Çokgenler ve Çember',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/matematik/cokgenler',
            topics: [
              'Çokgenler ve çember (çokgenlerin temel elemanları)',
              'Çokgenler (üçgen çeşitleri ve açı özellikleri)',
              'Çokgenler (dörtgenlerin temel özellikleri)',
              'Çokgenler ve çember (tema sonu değerlendirme)'
            ]
          }
        ]
      },
      {
        id: 'mat_sayilar_1',
        name: '2. Tema: Sayılar ve Nicelikler (1)',
        units: [
          {
            id: 'mat_u_dogal_sayilar',
            name: 'Bölüm 1: Çok Basamaklı Doğal Sayılar',
            hours: 10,
            url: 'https://www.derslig.com/5-sinif/matematik/dogal-sayilar',
            topics: [
              'Çok basamaklı doğal sayıları okuma ve yazma',
              'Çok basamaklı sayılarda basamak ve bölük değerlerini çözümleme'
            ]
          },
          {
            id: 'mat_u_dogal_sayilarda_islemler',
            name: 'Bölüm 2: Doğal Sayılarla İşlemler',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/matematik/dogal-sayilarda-islemler',
            topics: [
              'Doğal sayılarla toplama ve çıkarma içeren problem çözme',
              'Doğal sayılarla çarpma ve bölme içeren problem çözme',
              'Doğal sayılarla dört işlem problemleri ve tahmin stratejileri',
              'Dört işlem problem çözme ve dikdörtgenin çevre uzunluğuna giriş'
            ]
          }
        ]
      },
      {
        id: 'mat_geometrik_nicelikler',
        name: '3. Tema: Geometrik Nicelikler',
        units: [
          {
            id: 'mat_u_geometrik_nicelikler',
            name: 'Dikdörtgenin Çevre Uzunluğu ve Alanı',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/matematik/geometrik-nicelikler',
            topics: [
              'Dikdörtgenin çevre uzunluğu ve problemleri',
              'Dikdörtgenin alanı ve birim kare ilişkisi',
              'Aynı çevreye sahip dikdörtgenlerin alan ilişkileri',
              'Dikdörtgenin çevre ve alan problemleri (tema değerlendirme)'
            ]
          }
        ]
      },
      {
        id: 'mat_sayilar_2',
        name: '4. Tema: Sayılar ve Nicelikler (2)',
        units: [
          {
            id: 'mat_u_kesirler',
            name: 'Bölüm 1: Kesirler, Ondalık ve Yüzde Gösterimleri',
            hours: 15,
            url: 'https://www.derslig.com/5-sinif/matematik/kesirler',
            topics: [
              'Kesirlerin farklı gösterimleri (birim, basit, bileşik, tam sayılı)',
              'Kesirlerin ondalık gösterimi ve yüzde gösterimiyle ilişkisi',
              'Denk kesirler, genişletme ve sadeleştirme'
            ]
          },
          {
            id: 'mat_u_karsilastirma',
            name: 'Bölüm 2: Kesirleri Karşılaştırma ve Sıralama',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/matematik/kesir-ondalik-gosterim-ve-yuzdeleri-karsilastirma',
            topics: [
              'Kesirlerin farklı gösterimleri ve kesirleri karşılaştırmaya giriş',
              'Paydaları veya payları eşit kesirleri karşılaştırma ve sıralama',
              'Kesir, ondalık ve yüzde gösterimlerini karşılaştırma',
              'Kesirlerin karşılaştırılması ve sayı doğrusunda gösterimi'
            ]
          }
        ]
      },
      {
        id: 'mat_istatistik',
        name: '5. Tema: İstatistiksel Araştırma Süreci',
        units: [
          {
            id: 'mat_u_veri_toplama',
            name: 'Kategorik Veri Toplama ve Değerlendirme',
            hours: 25,
            url: 'https://www.derslig.com/5-sinif/matematik/veri-toplama-ve-degerlendirme',
            topics: [
              'Araştırma sorusu oluşturma ve kategorik veri toplama',
              'Kategorik verileri sıklık tablosu ve sütun grafiği ile gösterme',
              'Kategorik veri dağılımlarını yorumlama ve çıkarım yapma',
              'İstatistiksel araştırma sürecini tamamlama ve değerlendirme',
              'Kategorik veri kapanışı ve eşitliğin korunumu kavramı'
            ]
          }
        ]
      },
      {
        id: 'mat_cebirsel',
        name: '6. Tema: İşlemlerle Cebirsel Düşünme',
        units: [
          {
            id: 'mat_u_cebirsel_dusunme',
            name: 'İşlem Özellikleri, Örüntüler ve Algoritma',
            hours: 25,
            url: 'https://www.derslig.com/5-sinif/matematik/islemlerle-cebirsel-dusunme',
            topics: [
              'Değişme, birleşme ve çarpmanın dağılma özellikleri',
              'İşlem önceliği ve örüntülere giriş',
              'Sayı ve şekil örüntüleri, kural bulma',
              'Temel aritmetik işlemler ve algoritma oluşturma',
              'Algoritma ve öznel olasılığa giriş'
            ]
          }
        ]
      },
      {
        id: 'mat_olasilik',
        name: '7. Tema: Veriden Olasılığa',
        units: [
          {
            id: 'mat_u_olasilik',
            name: 'Veriden Olasılığa',
            hours: 5,
            url: 'https://www.derslig.com/5-sinif/matematik/veriden-olasiliga',
            topics: [
              'Öznel olasılık olaylarını sıralama ve değerlendirme',
              'Sosyal Etkinlik Haftası: okul temelli planlama etkinlikleri'
            ]
          }
        ]
      }
    ]
  },  {
    id: 'fen-bilimleri',
    name: 'Fen Bilimleri',
    emoji: '🧪',
    gradient: 'from-emerald-500 to-teal-600',
    tone: 'emerald',
    url: 'https://www.derslig.com/5-sinif/fen-bilimleri',
    themes: [
      {
        id: 'fen_gokyuzu',
        name: '1. Ünite: Gökyüzündeki Komşularımız ve Biz',
        units: [
          {
            id: 'fen_u_gokyuzu',
            name: 'Gökyüzündeki Komşularımız ve Biz',
            hours: 24,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/gokyuzundeki-komsularimiz-ve-biz',
            topics: [
              'Gökyüzündeki komşumuz: Güneş’in özellikleri ve yapısı',
              'Güneş’in dönme hareketi ve boyut karşılaştırmaları',
              'Güneş ile ilgili modelleme ve gözlem etkinlikleri',
              'Gökyüzündeki komşumuz: Ay’ın özellikleri ve hareketleri',
              'Ay’ın evreleri ve gözlem modelleri',
              'Dünya’mız, Güneş ve Ay’ın birbirine göre hareketleri'
            ]
          }
        ]
      },
      {
        id: 'fen_kuvvet',
        name: '2. Ünite: Kuvveti Tanıyalım',
        units: [
          {
            id: 'fen_u_kuvvet',
            name: 'Kuvveti Tanıyalım',
            hours: 24,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/kuvveti-taniyalim',
            topics: [
              'Kuvvet ve kuvvetin ölçülmesi (Newton birimi)',
              'Dinamometre tasarlama ve kuvvet ölçüm deneyleri',
              'Kuvvetin ölçülmesi ve dinamometre uygulamaları',
              'Kütle ve ağırlık ilişkisine giriş',
              'Kütle ve ağırlık ilişkisi (gezegenlere göre ağırlık değişimi)',
              'Sürtünme kuvveti (günlük yaşamdaki olumlu ve olumsuz etkileri)'
            ]
          }
        ]
      },
      {
        id: 'fen_canlilar',
        name: '3. Ünite: Canlıların Yapısına Yolculuk',
        units: [
          {
            id: 'fen_u_canlilar',
            name: 'Canlıların Yapısına Yolculuk',
            hours: 26,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/canlilarin-yapisina-yolculuk',
            topics: [
              'Hücre ve temel kısımları (hücre zarı, sitoplazma, çekirdek)',
              'Bitki ve hayvan hücresinin karşılaştırılması, organeller',
              'Hücre–doku–organ–sistem–organizma ilişkisi',
              'Destek ve hareket sistemi (iskelet ve kemik çeşitleri)',
              'Eklemler ve kas çeşitleri (çizgili, düz ve kalp kası)',
              'Destek ve hareket sisteminin sağlığı',
              'Destek ve hareket sistemi sağlığı (ünite değerlendirme)'
            ]
          }
        ]
      },
      {
        id: 'fen_isik',
        name: '4. Ünite: Işığın Dünyası',
        units: [
          {
            id: 'fen_u_isik',
            name: 'Işığın Dünyası',
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/isigin-dunyasi',
            topics: [
              'Işığın her yönde doğrusal yayılması',
              'Madde ve ışık (saydam, yarı saydam, opak maddeler)',
              'Madde ve ışık; tam gölgenin oluşumu',
              'Tam gölge büyüklüğünü etkileyen değişkenler'
            ]
          }
        ]
      },
      {
        id: 'fen_madde',
        name: '5. Ünite: Maddenin Doğası',
        units: [
          {
            id: 'fen_u_madde',
            name: 'Maddenin Doğası',
            hours: 22,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/maddenin-dogasi',
            topics: [
              'Maddenin tanecikli yapısı (katı, sıvı, gaz tanecik hareketleri)',
              'Isı ve sıcaklık kavramları arasındaki farklar',
              'Isı alışverişi ve sıcaklık dengesi deneyleri',
              'Maddenin hâl değişimi (erime, donma, buharlaşma, yoğuşma, süblimleşme)',
              'Maddenin hâl değişimi ve ısı iletkenliği',
              'Madde ve ısı (ısı iletimi, ısı yalıtımı ve binalarda enerji tasarrufu)'
            ]
          }
        ]
      },
      {
        id: 'fen_elektrik',
        name: '6. Ünite: Yaşamımızdaki Elektrik',
        units: [
          {
            id: 'fen_u_elektrik',
            name: 'Yaşamımızdaki Elektrik',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/yasamimizdaki-elektrik',
            topics: [
              'Devre elemanlarının sembollerle gösterimi',
              'Basit elektrik devre şemaları çizme ve kurma',
              'Devre şemaları; ampul parlaklığını etkileyen değişkenler',
              'Basit elektrik devresinde pil ve ampul sayısının parlaklığa etkisi'
            ]
          }
        ]
      },
      {
        id: 'fen_surdurulebilir',
        name: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        units: [
          {
            id: 'fen_u_surdurulebilir',
            name: 'Sürdürülebilir Yaşam ve Geri Dönüşüm',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/surdurulebilir-yasam-ve-geri-donusum',
            topics: [
              'Evsel atıklar ve geri dönüşüm süreçleri',
              'Atık yönetimi, yeniden kullanım ve kaynak tasarrufu',
              'Sürdürülebilir yaşam projeleri ve yıl sonu değerlendirme',
              'Sosyal Etkinlik Haftası: okul temelli planlama etkinlikleri'
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ingilizce',
    name: 'İngilizce',
    emoji: '💬',
    gradient: 'from-violet-500 to-purple-600',
    tone: 'violet',
    url: 'https://www.derslig.com/5-sinif/ingilizce',
    themes: [
      {
        id: 'ing_oryantasyon',
        name: 'Hazırlık: Oryantasyon ve Tekrar',
        units: [
          {
            id: 'ing_u_oryantasyon',
            name: 'Oryantasyon ve Revision',
            hours: 9,
            url: 'https://www.derslig.com/5-sinif/ingilizce',
            topics: [
              'Oryantasyon: Tanışma, sınıf içi yönergeler ve 5. sınıf İngilizceye hazırlık',
              'Tekrar (Revision): 4. sınıf temel kelime ve yapıların tekrarı',
              'Tekrar (Revision): Günlük ifadeler, sayılar ve temel kalıpların pekiştirilmesi'
            ]
          }
        ]
      },
      {
        id: 'ing_school_life',
        name: '1. Tema: School Life',
        units: [
          {
            id: 'ing_u_school_life',
            name: 'School Life',
            hours: 15,
            url: 'https://www.derslig.com/5-sinif/ingilizce/people-places-and-rules-at-school-maarif-model',
            topics: [
              'Okuldaki kişiler, yerler, kurallar; to be, kişi zamirleri',
              'Okul kulüpleri, hobiler; imperatives, mustn’t/can’t',
              'Ülkeler, millî günler ve kutlamalar; a/an/the, who/what',
              'Do you like + -ing?; 1. tema genel tekrar ve değerlendirme',
              'Okul Temelli Planlama: 1. Dönem 1. Yazılı (School Life) ve tekrar'
            ]
          }
        ]
      },
      {
        id: 'ing_classroom_life',
        name: '2. Tema: Classroom Life',
        units: [
          {
            id: 'ing_u_classroom_life',
            name: 'Classroom Life',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/classroom-objects-maarif-model',
            topics: [
              'Sınıf kuralları ve dili, dersler; simple present, there is/are',
              'Haftalık ders programı, sınıf eşyaları; nesne zamirleri',
              'Haftanın günleri, saatleri sorma ve söyleme (What time...?)',
              'Sınıf içi diyaloglar ve 2. tema değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'ing_personal_life',
        name: '3. Tema: Personal Life',
        units: [
          {
            id: 'ing_u_personal_life',
            name: 'Personal Life',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/basic-body-parts-and-physical-features-maarif-model',
            topics: [
              'Vücudun temel bölümleri ve fiziksel özellikler; simple present',
              'Kıyafetler ve görünüm; iyelik sıfatları (possessive adjectives)',
              'Günlük rutinler ve etkinlikler; sıklık zarfları, How often...?',
              'Question tags; 3. tema tekrar ve 1. dönem 2. yazılı'
            ]
          }
        ]
      },
      {
        id: 'ing_family_life',
        name: '4. Tema: Family Life',
        units: [
          {
            id: 'ing_u_family_life',
            name: 'Family Life',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/family-members-routines-maarif-model',
            topics: [
              'Aile bireylerinin rutinleri; present continuous (şimdiki zaman)',
              'Aile hobileri ve etkinlikler; şimdiki zaman vs. geniş zaman',
              'Aile etkinlikleri, boş zamanlar; question tags',
              'Aile yaşamı konuşma/yazma projeleri ve 4. tema değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'ing_neighbourhood',
        name: '5. Tema: Life in the Neighbourhood & City',
        units: [
          {
            id: 'ing_u_neighbourhood',
            name: 'Life in the Neighbourhood & City',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/places-in-the-neighbourhood-city-maarif-model',
            topics: [
              'Mahalle ve şehirdeki dinlenme/gezi yerleri; there is/are',
              'Farklı ev türleri ve şehir özellikleri; iyelik eki (’s)',
              'Şehirleri ve mekânları karşılaştırma (comparatives)',
              'Şehir tanıtım sunumları ve 5. tema değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'ing_world',
        name: '6. Tema: Life in the World',
        units: [
          {
            id: 'ing_u_world',
            name: 'Life in the World',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/basic-food-types-maarif-model',
            topics: [
              'Temel yiyecek ve içecek türleri; countable/uncountable nouns',
              'Restoranda sipariş verme; can for permission, have got/has got',
              'Okul Temelli Planlama: 2. Dönem 1. Yazılı değerlendirmesi ve etkinlikler',
              'Şehirdeki yemek festivalleri; How many...?; 6. tema değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'ing_nature',
        name: '7. Tema: Life in Nature',
        units: [
          {
            id: 'ing_u_nature',
            name: 'Life in Nature',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/types-of-animals-in-nature-maarif-model',
            topics: [
              'Hayvan türleri ve vahşi hayvanlar; can for ability',
              'Yaşam alanları (habitats) ve doğayı koruma; must, where',
              'Hayvanları ve doğayı karşılaştırma (comparatives & superlatives)',
              '7. tema tekrar ve değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'ing_universe',
        name: '8. Tema: Life in the Universe & Future',
        units: [
          {
            id: 'ing_u_universe',
            name: 'Life in the Universe & Future',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/ingilizce/planet-earth-maarif-model',
            topics: [
              'Dünya gezegeni ve doğa olayları; be going to (gelecek planları)',
              'Tatil türleri, okul tatilleri ve gidilecek yerler',
              'Tatil etkinlikleri ve planları; 2. dönem 2. yazılı',
              '8. tema kapanış, yaz tatili planları sunumu ve yıl sonu tekrarı',
              'Sosyal Etkinlik Haftası: okul temelli planlama etkinlikleri'
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'sosyal-bilgiler',
    name: 'Sosyal Bilgiler',
    emoji: '🌍',
    gradient: 'from-amber-500 to-orange-600',
    tone: 'amber',
    url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler',
    themes: [
      {
        id: 'sos_birlikte_yasamak',
        name: '1. Öğrenme Alanı: Birlikte Yaşamak',
        units: [
          {
            id: 'sos_u_birlikte_yasamak',
            name: 'Birlikte Yaşamak',
            hours: 16,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/birlikte-yasamak',
            topics: [
              'Gruplar ve roller (aile, okul ve arkadaş gruplarındaki roller)',
              'Kültürel özelliklere saygı ve birlikte yaşama kültürü',
              'Kültürel özelliklere saygı (pekiştirme ve örnek olaylar)',
              'Yardımlaşma ve dayanışma faaliyetlerinin toplumsal birliğe etkisi',
              'Yardımlaşma ve dayanışma projeleri ve toplumsal katkı',
              'Yardımlaşma ve dayanışma; yaşadığı ilin göreceli konumuna giriş'
            ]
          }
        ]
      },
      {
        id: 'sos_evimiz_dunya',
        name: '2. Öğrenme Alanı: Evimiz Dünya',
        units: [
          {
            id: 'sos_u_evimiz_dunya',
            name: 'Evimiz Dünya',
            hours: 21,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/evimiz-dunya',
            topics: [
              'Yaşadığı ilin göreceli konumu (yeryüzü şekilleri, komşu iller)',
              'Yaşadığı ilde doğal ve beşerî çevredeki değişim',
              'Yaşadığı ilde doğal ve beşerî çevredeki değişim (neden-sonuç)',
              'Yaşadığı ilde meydana gelebilecek afetlerin etkileri',
              'Afetlerin etkilerini azaltmaya yönelik farkındalık etkinliği',
              'Ülkemize kara sınırı olan komşu devletler',
              'Ülkemize kara sınırı olan komşu devletler (afiş ve sunum)'
            ]
          }
        ]
      },
      {
        id: 'sos_ortak_mirasimiz',
        name: '3. Öğrenme Alanı: Ortak Mirasımız',
        units: [
          {
            id: 'sos_u_ortak_mirasimiz',
            name: 'Ortak Mirasımız',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/ortak-mirasimiz',
            topics: [
              'Ortak miras ögeleri (somut ve somut olmayan kültürel miras)',
              'Ortak miras ögeleri ve UNESCO Dünya Mirası örnekleri',
              'Anadolu’nun ilk yerleşim yerlerinde sosyal hayat (Göbeklitepe, Çatalhöyük)',
              'Anadolu’nun ilk yerleşim yerlerinde sosyal hayat (Çayönü, Hacılar)',
              'Mezopotamya ve Anadolu medeniyetlerinin ortak mirasa katkıları',
              'Mezopotamya ve Anadolu medeniyetleri (Sümer, Babil, Asur, Hitit, Lidya, İyon)',
              'Medeniyetlerin ortak mirasa katkısı; demokrasi ve cumhuriyetin temel nitelikleri'
            ]
          }
        ]
      },
      {
        id: 'sos_yasayan_demokrasimiz',
        name: '4. Öğrenme Alanı: Yaşayan Demokrasimiz',
        units: [
          {
            id: 'sos_u_yasayan_demokrasimiz',
            name: 'Yaşayan Demokrasimiz',
            hours: 22,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/yasayan-demokrasimiz',
            topics: [
              'Etkin vatandaşın özellikleri ve önemi',
              'Etkin vatandaşın özellikleri ve toplumsal düzene etkisi',
              'Etkin vatandaşın özellikleri ve önemi (pekiştirme)',
              'Temel insan hak ve sorumluluklarının önemi',
              'Temel hak ve sorumlulukların günlük yaşamdaki yeri',
              'İhtiyaç durumunda veya sorunların çözümünde başvurulabilecek kurumlar',
              'Başvurulabilecek kurumlar (muhtarlık, belediye, kaymakamlık, dilekçe)',
              'Başvurulabilecek kurumlar ve kaynakların verimli kullanımına giriş'
            ]
          }
        ]
      },
      {
        id: 'sos_hayatimizdaki_ekonomi',
        name: '5. Öğrenme Alanı: Hayatımızdaki Ekonomi',
        units: [
          {
            id: 'sos_u_hayatimizdaki_ekonomi',
            name: 'Hayatımızdaki Ekonomi',
            hours: 18,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/hayatimizdaki-ekonomi',
            topics: [
              'Kaynakların verimli kullanımı ve Sıfır Atık (5D yaklaşımı)',
              'Bütçe oluşturma (gelir-gider dengesi, ihtiyaç ve istekler)',
              'Bütçe oluşturma (bireysel ve aile bütçesi planlaması)',
              'Yaşadığım ildeki ekonomik faaliyetler (tarım, sanayi, hizmet)',
              'Yaşadığım ildeki ekonomik faaliyetlerin sınıflandırılması',
              'Yaşadığım ildeki ekonomik faaliyetler (sürdürülebilir kalkınma)'
            ]
          }
        ]
      },
      {
        id: 'sos_teknoloji',
        name: '6. Öğrenme Alanı: Teknoloji ve Sosyal Bilimler',
        units: [
          {
            id: 'sos_u_teknoloji',
            name: 'Teknoloji ve Sosyal Bilimler',
            hours: 6,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/teknoloji-ve-sosyal-bilimler',
            topics: [
              'Teknolojik gelişmelerin toplum hayatına etkileri',
              'Teknolojik ürünlerin bilinçli kullanımı ve dijital ayak izi',
              'Sosyal Etkinlik Haftası: okul temelli planlama etkinlikleri'
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'din-kulturu',
    name: 'Din Kültürü ve Ahlak Bilgisi',
    emoji: '🕌',
    gradient: 'from-cyan-500 to-sky-600',
    tone: 'sky',
    url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi',
    themes: [
      {
        id: 'din_allah_inanci',
        name: '1. Ünite: Allah İnancı',
        units: [
          {
            id: 'din_u_allah_inanci',
            name: 'Allah İnancı',
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/allah-inanci',
            topics: [
              'Evrendeki mükemmel düzen',
              'Allah’ın varlığı ve birliği (evrendeki düzen ile ilişkilendirme)',
              'Allah’ın varlığı ve birliği (İslam tevhid inancı)',
              'Allah’ın güzel isimleri (Esma-i Hüsna)',
              'Allah’ın güzel isimleri (Esma-i Hüsna örnekleri)',
              'Bir sure öğreniyorum: İhlas Suresi ve anlamı',
              'Bir sure öğreniyorum: İhlas Suresi (tekrar ve değerlendirme)'
            ]
          }
        ]
      },
      {
        id: 'din_namaz',
        name: '2. Ünite: Namaz',
        units: [
          {
            id: 'din_u_namaz',
            name: 'Namaz',
            hours: 16,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/namaz',
            topics: [
              'Allah’ın huzurunda olmak: Namaz ibadetinin anlamı',
              'Allah’ın huzurunda olmak: Namazın çeşitleri ve vakitleri',
              'Namazın kılınışı (namazın hazırlık şartları)',
              'Namazın kılınışı (namazın içindeki farzlar ve rükünler)',
              'Namazın kılınışı (vakit namazlarının uygulamalı kılınışı)',
              'Namazın insana kazandırdıkları',
              'Namazın insana kazandırdıkları (toplumsal ve bireysel etkiler)',
              'Bir dua öğreniyorum: Tahiyyat Duası ve anlamı',
              'Tahiyyat Duası ve 2. ünite değerlendirme'
            ]
          }
        ]
      },
      {
        id: 'din_kuran',
        name: '3. Ünite: Kur’an-ı Kerim',
        units: [
          {
            id: 'din_u_kuran',
            name: 'Kur’an-ı Kerim',
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/kuran-i-kerim',
            topics: [
              'Kur’an-ı Kerim’in iç düzeni (ayet, sure, cüz kavramları)',
              'Kur’an-ı Kerim’in iç düzeni (tekrar ve değerlendirme)',
              'Kur’an-ı Kerim’in temel özellikleri',
              'Kur’an-ı Kerim’in temel özellikleri (insana yol göstericiliği)',
              'Kur’an-ı Kerim’in ana konuları (inanç, ibadet, ahlak, kıssalar)',
              'Kur’an-ı Kerim’in ana konuları (muamelat ve sosyal hayat)',
              'Bir sure öğreniyorum: Kevser Suresi ve anlamı',
              'Kevser Suresi (tekrar ve ünite değerlendirme)'
            ]
          }
        ]
      },
      {
        id: 'din_peygamber_kissalari',
        name: '4. Ünite: Peygamber Kıssaları',
        units: [
          {
            id: 'din_u_peygamber_kissalari',
            name: 'Peygamber Kıssaları',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/peygamber-kissalari',
            topics: [
              'Allah’ın elçileri: Peygamberler ve görevleri',
              'Peygamberlerin ortak özellikleri (sıdk, emanet, tebliğ, fetanet, ismet)',
              'Allah’ın elçileri: Peygamberler (pekiştirme)',
              'Kur’an-ı Kerim’den öğütler: Peygamber kıssaları',
              'Kur’an-ı Kerim’den öğütler: Peygamber kıssalarından çıkarılacak dersler',
              'Bir sure öğreniyorum: Kureyş Suresi ve anlamı'
            ]
          }
        ]
      },
      {
        id: 'din_mimarimizde',
        name: '5. Ünite: Mimarimizde Dinî Motifler',
        units: [
          {
            id: 'din_u_mimarimizde',
            name: 'Mimarimizde Dinî Motifler',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/mimarimizdeki-dini-motifler',
            topics: [
              'Dinin mimarimize etkisi',
              'Camileri tanıyalım (cami bölümleri: mihrap, minber, kürsü, şadırvan)',
              'Camileri tanıyalım (camilerin toplumsal ve kültürel işlevi)',
              'Kültürümüzden cami örnekleri (Selimiye, Süleymaniye, Sultanahmet)',
              'Kültürümüzden cami örnekleri (Anadolu ve yakın çevre örnekleri)',
              'Kültürümüzden cami örnekleri (ünite ve yıl sonu değerlendirme)',
              'Sosyal Etkinlik Haftası: okul temelli planlama etkinlikleri'
            ]
          }
        ]
      }
    ]
  }
];

/**
 * Generates AdminDashboard JSON import payload with all 5. sınıf subjects, units (Temalar/Bölümler),
 * and topics (Alt Başlıklar) matching MEB TYMM 2026-2027 5. Sınıf curriculum.
 */
export function buildDersligCurriculumImportJson() {
  return JSON.stringify(
    [
      {
        grade: '5. Sınıf',
        subjects: DERSLIG_5_SUBJECTS.map((subj) => ({
          name: subj.name,
          units: subj.themes.flatMap((theme) =>
            theme.units.map((unit) => ({
              name:
                subj.themes.some((t) => t.units.length > 1) || theme.units.length > 1
                  ? `${theme.name} › ${unit.name}`
                  : theme.name,
              topics: unit.topics
            }))
          )
        }))
      }
    ],
    null,
    2
  );
}
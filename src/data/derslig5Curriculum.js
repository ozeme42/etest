/**
 * MEB Türkiye Yüzyılı Maarif Modeli (TYMM) 5. Sınıf Resmi Müfredat Ağacı
 * Güncelleme: 2025-2026 / 2026-2027 MEB Öğretim Programları (meb.gov.tr / tymm.meb.gov.tr / derslig.com)
 * 6 Ana Ders: Türkçe, Matematik, Fen Bilimleri, Sosyal Bilgiler, İngilizce, Din Kültürü ve Ahlak Bilgisi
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'Gerçek, Mecaz ve Terim Anlamlı Sözcükler',
              'Eş, Zıt, Yakın Anlamlı ve Eş Sesli (Sesteş) Sözcükler',
              'Sözcük ve Sözcük Gruplarının Cümleye Kattığı Anlamlar',
              'İkilemeler, Geçiş ve Bağlantı İfadeleri',
              'Kavram ve Çağrışımlar',
              'Cümle Oluşturma ve Tamamlama',
              'Neden-Sonuç, Amaç-Sonuç ve Koşul-Sonuç Cümleleri',
              'Eş ve Yakın Anlamlı Cümleler, Çelişen ve Örtülü Anlam',
              'Öznel ve Nesnel Anlatımlı Cümleler',
              'Karşılaştırma ve Benzerlik İşlevli Söz Varlığı',
              'Gerçek ve Hayal Ürünü İfadeler'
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'Atasözleri ve Anlam Özellikleri',
              'Deyimler ve Kalıplaşmış İfadeler',
              'Büyük Harflerin Kullanıldığı Yerler',
              'Sayıların Yazımı',
              'De, Ki ve Mi Ek/Bağlaçlarının Yazımı'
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'Paragraf Oluşturma, Giriş Cümlesi ve Olay Sıralama',
              'Paragrafta Konu, Ana Fikir, Başlık ve Bütünlük',
              'Paragrafta Yardımcı Düşünceler ve Özetleme',
              'Paragrafta Farklı Bakış Açıları ve Yorumlama',
              'Paragraf Tamamlama',
              'Anlatım Biçimleri ve Düşünceyi Geliştirme Yolları',
              'Şiirde Duygu, Tema ve Ana Duygu',
              'Hikâyenin Unsurları',
              'Bilgilendirici ve Öyküleyici Metin Türleri',
              'Metinler Arası Karşılaştırma',
              'Görsel Yorumlama, Form ve Grafik Okuma',
              'Sözel Mantık ve Muhakeme',
              'İsimler (Adlar) ve Fiillerle Ayrımı'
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'İsimleri Niteleyen Kelimeler (Niteleme Sıfatları)',
              'İsimleri Belirten Kelimeler (Belirtme Sıfatları)',
              'Söz Sanatları: Benzetme (Teşbih)',
              'Söz Sanatları: Kişileştirme (Teşhis) ve Konuşturma (İntak)',
              'Noktalama İşaretleri: Nokta, Virgül ve İki Nokta',
              'Noktalama İşaretleri: Noktalı Virgül ve Üç Nokta',
              'Noktalama İşaretleri: Soru İşareti ve Ünlem',
              'Noktalama İşaretleri: Kısa Çizgi, Uzun Çizgi ve Kesme İşareti'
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'İsmin Yerine Kullanılan Kelimeler (Zamirler / Adıllar)',
              'Kişi, İşaret, Belgisiz ve Soru Anlamlı Zamirler',
              'Özetleme ve Geçiş-Bağlantı İfadeleri',
              'Kök ve Ek İlişkisini Fark Etme',
              'Metinde Çıkarım Yapma ve Empati Dili',
              'Yazım ve Noktalama Uygulamaları'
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
              'Dinleme/İzleme Becerisi',
              'Okuma Becerisi',
              'Konuşma Becerisi',
              'Yazma Becerisi',
              'Metin Türleri: Bilgilendirici Metin, Afiş, Broşür ve Haber Yazısı',
              'Ses Olayları: Ünsüz Benzeşmesi, Yumuşaması ve Ünlü Düşmesi',
              'Kök ve Ekler (İsim-Fiil Kökleri, Yapım ve Çekim Ekleri)',
              'İşlevsel Dil Yapıları ve Söz Varlığı Uygulamaları'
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
            name: 'Bölüm 1: Temel Geometrik Kavramlar ve Çizimler',
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/matematik/temel-geometrik-kavramlar-ve-cizimler',
            topics: [
              'Nokta, Doğru, Doğru Parçası ve Işın',
              'Dikme Çizme ve Temel Geometrik İnşalar',
              'Doğruların Birbirine Göre Durumları',
              'Paralel Doğru Parçaları Oluşturma',
              'Eş Doğru Parçası Çizme',
              'Bir Noktanın Başka Bir Noktaya Göre Konumu'
            ]
          },
          {
            id: 'mat_u_acilarin_olcusu',
            name: 'Bölüm 2: Açıların Ölçüsü',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/acilarin-olcusu',
            topics: [
              'Açı Kavramı, Açı Çeşitleri ve Açıları Ölçme',
              'Eş Açılar Çizme',
              'Düzlemde İki veya Üç Doğru ile Oluşan Açılar',
              'Komşu, Tümler, Bütünler ve Ters Açılar'
            ]
          },
          {
            id: 'mat_u_cokgenler',
            name: 'Bölüm 3: Çokgenler ve Çember',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/cokgenler',
            topics: [
              'Çokgenler ve Temel Özellikleri',
              'Üçgenler ve Açı-Kenar Özellikleri',
              'Çemberin Temel Elemanları (Merkez, Yarıçap, Çap) ve Çember Çiftleri'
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
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/dogal-sayilar',
            topics: [
              'Altı Basamaklı Sayılardan Çok Basamaklı Doğal Sayılara',
              'Basamak, Bölük ve Basamak Değeri',
              'Doğal Sayıları Çözümleme',
              'Doğal Sayıları Karşılaştırma ve Sıralama'
            ]
          },
          {
            id: 'mat_u_dogal_sayilarda_islemler',
            name: 'Bölüm 2: Doğal Sayılarla İşlemler',
            hours: 16,
            url: 'https://www.derslig.com/5-sinif/matematik/dogal-sayilarda-islemler',
            topics: [
              'Doğal Sayılarla Toplama ve Çıkarma İşlemleri',
              'Zihinden Toplama, Çıkarma ve Sonucu Tahmin Etme',
              'Çarpma İşlemi ve Zihinden Çarpma',
              'Bölme İşlemi ve Bölmede Kalanı Yorumlama',
              'Çarpma ve Bölme İşleminde Tahmin ve Verilmeyen Öge',
              'Doğal Sayılar ve İşlemler İçeren Gerçek Yaşam Problemleri'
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
            name: 'Dikdörtgende Çevre ve Alan',
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/matematik/geometrik-nicelikler',
            topics: [
              'Uzunluk Ölçme ve Birim Dönüşümleri',
              'Dikdörtgenin Çevre Uzunluğu ve Kenar Yorumlama',
              'Birim Karelerden Dikdörtgenin Alanına',
              'Dikdörtgenin Alan ve Çevre Uzunluğu İlişkisi',
              'Çevre ve Alan Problemleri'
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
            name: 'Bölüm 1: Kesirler',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/kesirler',
            topics: [
              'Birim Kesirler',
              'Basit, Bileşik ve Tam Sayılı Kesirler',
              'Kesirleri Sayı Doğrusunda Gösterme',
              'Doğal Sayı ile Bileşik Kesri Karşılaştırma',
              'Denk Kesirler ve Kesirleri Sıralama',
              'Gerçek Yaşam Durumlarında Kesir Temsilleri'
            ]
          },
          {
            id: 'mat_u_ondalik_yuzde',
            name: 'Bölüm 2: Ondalık Gösterim ve Yüzdeler',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/ondalik-gosterim-ve-yuzdeler',
            topics: [
              'Ondalık Gösterimler',
              'Kesirlerin Genişletme ve Sadeleştirme ile Ondalık Gösterimi',
              'Yüzdeler (%) ve Gerçek Yaşam Temsilleri',
              'Kesir, Ondalık Gösterim ve Yüzde İlişkisi'
            ]
          },
          {
            id: 'mat_u_karsilastirma',
            name: 'Bölüm 3: Kesir, Ondalık Gösterim ve Yüzdeleri Karşılaştırma',
            hours: 9,
            url: 'https://www.derslig.com/5-sinif/matematik/kesir-ondalik-gosterim-ve-yuzdeleri-karsilastirma',
            topics: [
              'Ondalık Gösterimleri Sayı Doğrusunda Gösterme ve Sıralama',
              'Farklı Gösterimlerle İfade Edilen Kesirleri Karşılaştırma',
              'Kesir, Ondalık ve Yüzde Karşılaştırma Çıkarımları'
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
            name: 'Veri Toplama ve Değerlendirme',
            hours: 24,
            url: 'https://www.derslig.com/5-sinif/matematik/veri-toplama-ve-degerlendirme',
            topics: [
              'İstatistiksel Araştırma Süreci ve Araştırma Sorusu Oluşturma',
              'Kategorik Veri Toplama ve Düzenleme',
              'Verileri Sıklık Tablosu ve Nokta Grafiği ile Gösterme',
              'Sütun Grafiği ve Daire Grafiğinde Parça-Bütün İlişkisi',
              'Tablo ve Grafik Yorumlama',
              'Veriye Dayalı Karar Verme ve İstatistiksel Sonuçları Tartışma'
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
            name: 'Bölüm 1: İşlemlerle Cebirsel Düşünme',
            hours: 12,
            url: 'https://www.derslig.com/5-sinif/matematik/islemlerle-cebirsel-dusunme',
            topics: [
              'Eşitliğin Korunumu',
              'Toplama ve Çarpma İşleminin Özellikleri (Değişme, Birleşme, Dağılma)',
              'Bir Doğal Sayının Karesi ve Küpü',
              'Parantezli İşlemler ve İşlem Önceliği',
              'Problem Çözümünü Birden Fazla İşlemle İfade Etme'
            ]
          },
          {
            id: 'mat_u_oruntuler_algoritma',
            name: 'Bölüm 2: Örüntüler ve Algoritma',
            hours: 8,
            url: 'https://www.derslig.com/5-sinif/matematik/oruntuler-ve-algoritma',
            topics: [
              'Sayı ve Şekil Örüntülerinin Kuralına İlişkin Muhakeme',
              'Temel Aritmetik İşlemler ve Algoritma Yorumlama'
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
            hours: 9,
            url: 'https://www.derslig.com/5-sinif/matematik/veriden-olasiliga',
            topics: [
              'Belirsiz Durumlar ve Olay Çeşitleri (İmkânsız, Kesin)',
              'Olasılık Spektrumu (0 ile 1 Arası Değerlendirme)',
              'Olayları Az ya da Çok Olasılıklı Şeklinde Yapılandırma'
            ]
          }
        ]
      }
    ]
  },
  {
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
            hours: 20,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/gokyuzundeki-komsularimiz-ve-biz',
            topics: [
              'Laboratuvar Güvenliği ve Bilimsel Süreç Becerileri',
              'Gökyüzündeki Komşumuz: Güneş (Yapısı ve Dönme Hareketi)',
              'Gökyüzündeki Komşumuz: Ay’ın Özellikleri ve Hareketleri',
              'Ay’ın Evreleri ve Evre Modelleri',
              'Güneş, Dünya ve Ay’ın Hacimsel ve Hareket Modeli'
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
            hours: 22,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/kuvveti-taniyalim',
            topics: [
              'Kuvvet ve Kuvvetin Ölçülmesi (Dinamometre ve Newton)',
              'Basit Dinamometre Modeli Oluşturma',
              'Kütle ve Ağırlık İlişkisi',
              'Sürtünme Kuvveti ve Günlük Yaşamdaki Etkileri'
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
              'Hücrenin Temel Kısımları (Bitki ve Hayvan Hücresi)',
              'Hücrenin Organelleri ve Mikroskop Gözlemi',
              'Hücre – Doku – Organ – Sistem – Organizma İlişkisi',
              'Destek ve Hareket Sistemi (Kemik, Eklem ve Kaslar)',
              'Destek ve Hareket Sisteminin Sağlığı'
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
              'Işığın Doğrusal Yayılması',
              'Maddenin Işık Geçirgenliği (Saydam, Yarı Saydam, Opak)',
              'Tam Gölge Oluşumu ve Gölge Boyunu Etkileyen Değişkenler'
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
            hours: 26,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/maddenin-dogasi',
            topics: [
              'Maddenin Tanecikli, Boşluklu ve Hareketli Yapısı',
              'Isı ve Sıcaklık Kavramlarının Karşılaştırılması',
              'Isı Alışverişi ve Madde ile Isı İlişkisi',
              'Maddenin Isı Etkisiyle Hâl Değişimi',
              'Maddelerin Isı İletimi (İletken ve Yalıtkan Maddeler)',
              'Isı Yalıtımı Modeli Oluşturma'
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
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/fen-bilimleri/yasamimizdaki-elektrik',
            topics: [
              'Devre Elemanlarının Sembollerle Gösterimi ve Devre Şeması',
              'Basit Elektrik Devresi Kurma ve Deney Tasarlama',
              'Ampul Parlaklığını Etkileyen Değişkenler'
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
              'Evsel Atıkların Ayrıştırılması ve Sınıflandırılması',
              'Geri Dönüşüm ve Kaynakların Etkili Kullanımı',
              'Yakın Çevrede Atık Yönetimi Uygulamaları'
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
              'Gruplar ve Rollerin Değişebilirliği',
              'Kültürel Özelliklere Saygı ve Birlikte Yaşama Kültürü',
              'Yardımlaşma ve Dayanışma Faaliyetlerinin Toplumsal Birliğe Etkisi'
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
            hours: 22,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/evimiz-dunya',
            topics: [
              'Yaşadığımız İlin Göreceli Konumu',
              'Yaşadığımız İlde Doğal ve Beşerî Çevredeki Değişim',
              'Yaşadığımız İlde Meydana Gelebilecek Afetlerin Etkileri ve Afet Bilinci',
              'Ülkemize Komşu Devletler'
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
            hours: 18,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/ortak-mirasimiz',
            topics: [
              'Ortak Miras Ögeleri (Somut ve Somut Olmayan Kültürel Miras)',
              "Anadolu'nun İlk Yerleşim Yerlerinde Sosyal Hayat",
              'Mezopotamya ve Anadolu Medeniyetlerinin Ortak Mirasa Katkıları'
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
            hours: 23,
            url: 'https://www.derslig.com/5-sinif/sosyal-bilgiler/yasayan-demokrasimiz',
            topics: [
              'Demokrasi ve Cumhuriyetin Temel Nitelikleri',
              'Etkin Vatandaşın Özellikleri ve Önemi',
              'Temel Haklarımız ve Sorumluluklarımız',
              'Sorunların Çözümünde Başvurulabilecek Kurumlar'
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
              'Kaynaklarımızın Verimli Kullanımı',
              'Bütçe Oluşturma Bilinci',
              'Yaşadığımız İldeki Ekonomik Faaliyetler'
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
              'Teknolojik Gelişmelerin Toplum Hayatına Etkileri',
              'Teknolojik Ürünlerin Bilinçli ve Güvenli Kullanımı'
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
        id: 'ing_school_life',
        name: '1. Tema: School Life',
        units: [
          {
            id: 'ing_u_people_places',
            name: 'Bölüm 1: People, Places and Rules at School',
            hours: 3,
            url: 'https://www.derslig.com/5-sinif/ingilizce/people-places-and-rules-at-school-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_school_clubs',
            name: 'Bölüm 2: School Clubs',
            hours: 3,
            url: 'https://www.derslig.com/5-sinif/ingilizce/school-clubs-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_countries',
            name: 'Bölüm 3: Countries',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/countries-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_national_days',
            name: 'Bölüm 4: National Days and Celebrations',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/national-days-and-celebrations-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_classroom_life',
        name: '2. Tema: Classroom Life',
        units: [
          {
            id: 'ing_u_classroom_objects',
            name: 'Bölüm 1: Classroom Objects',
            hours: 3,
            url: 'https://www.derslig.com/5-sinif/ingilizce/classroom-objects-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_days_time',
            name: 'Bölüm 2: Days of the Week & Time',
            hours: 3,
            url: 'https://www.derslig.com/5-sinif/ingilizce/days-of-the-week-time-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_subjects_timetables',
            name: 'Bölüm 3: School Subjects & Timetables',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/school-subjects-timetables-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_classroom_rules',
            name: 'Bölüm 4: Classroom Rules & Language',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/classroom-rules-language-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_personal_life',
        name: '3. Tema: Personal Life',
        units: [
          {
            id: 'ing_u_body_parts',
            name: 'Bölüm 1: Basic Body Parts and Physical Features',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/basic-body-parts-and-physical-features-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_clothes',
            name: 'Bölüm 2: Clothes',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/clothes-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_daily_routines',
            name: 'Bölüm 3: Daily Routines and Activities',
            hours: 5,
            url: 'https://www.derslig.com/5-sinif/ingilizce/daily-routines-and-activities-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_family_life',
        name: '4. Tema: Family Life',
        units: [
          {
            id: 'ing_u_family_routines',
            name: 'Bölüm 1: Family Members’ Routines',
            hours: 6,
            url: 'https://www.derslig.com/5-sinif/ingilizce/family-members-routines-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_family_hobbies',
            name: 'Bölüm 2: Family Members’ Hobbies & Activities',
            hours: 7,
            url: 'https://www.derslig.com/5-sinif/ingilizce/family-members-hobbies-activities-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_neighbourhood',
        name: '5. Tema: Life in the Neighbourhood & the City',
        units: [
          {
            id: 'ing_u_places_city',
            name: 'Bölüm 1: Places in the Neighbourhood & City',
            hours: 6,
            url: 'https://www.derslig.com/5-sinif/ingilizce/places-in-the-neighbourhood-city-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_types_houses',
            name: 'Bölüm 2: Different Types of Houses',
            hours: 7,
            url: 'https://www.derslig.com/5-sinif/ingilizce/different-types-of-houses-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_world',
        name: '6. Tema: Life in the World',
        units: [
          {
            id: 'ing_u_basic_food',
            name: 'Bölüm 1: Basic Food Types',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/basic-food-types-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_ordering_restaurant',
            name: 'Bölüm 2: Ordering in a Restaurant',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/ordering-in-a-restaurant-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_food_events',
            name: 'Bölüm 3: Food Events in the City',
            hours: 5,
            url: 'https://www.derslig.com/5-sinif/ingilizce/food-events-in-the-city-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_nature',
        name: '7. Tema: Life in Nature',
        units: [
          {
            id: 'ing_u_animals_nature',
            name: 'Bölüm 1: Types of Animals in Nature',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/types-of-animals-in-nature-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_wild_animals',
            name: 'Bölüm 2: Wild Animals in Nature',
            hours: 4,
            url: 'https://www.derslig.com/5-sinif/ingilizce/wild-animals-in-nature-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_habitats',
            name: 'Bölüm 3: Their Habitats',
            hours: 5,
            url: 'https://www.derslig.com/5-sinif/ingilizce/their-habitats-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          }
        ]
      },
      {
        id: 'ing_universe',
        name: '8. Tema: Life in the Universe & Future',
        units: [
          {
            id: 'ing_u_planet_earth',
            name: 'Bölüm 1: Planet Earth',
            hours: 6,
            url: 'https://www.derslig.com/5-sinif/ingilizce/planet-earth-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
          },
          {
            id: 'ing_u_school_holidays',
            name: 'Bölüm 2: School Holidays, Places, Activities and Plans',
            hours: 7,
            url: 'https://www.derslig.com/5-sinif/ingilizce/school-holidays-places-activities-and-plans-for-holidays-maarif-model',
            topics: ['Listening Skills', 'Reading Skills', 'Speaking & Pronunciation Skills', 'Writing & Grammar Skills', 'Vocabulary']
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
            hours: 15,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/allah-inanci',
            topics: [
              'Evrendeki Mükemmel Düzen',
              "Allah'ın Varlığı ve Birliği",
              "Allah'ın Güzel İsimleri (Esmaülhüsna)",
              'Bir Sure Öğreniyorum: İhlâs Suresi ve Anlamı'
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
            hours: 15,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/namaz',
            topics: [
              'Allah’ın Huzurunda Olmak: Namaz',
              'Namazın Hazırlık Şartları ve Abdest',
              'Namazın Kılınışı ve Cemaatle Namaz',
              'Namazın İnsana Kazandırdıkları',
              'Bir Dua Öğreniyorum: Tahiyyat Duası'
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
              'Kur’an-ı Kerim’in İç Düzeni (Ayet, Sure, Cüz)',
              'Kur’an-ı Kerim’in Temel Özellikleri',
              'Kur’an-ı Kerim’in Ana Konuları',
              'Bir Sure Öğreniyorum: Kevser Suresi ve Anlamı'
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
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/peygamber-kissalari',
            topics: [
              'Allah’ın Elçileri: Peygamberler',
              'Kur’an-ı Kerim’den Öğütler: Peygamber Kıssaları',
              'Bir Sure Öğreniyorum: Kureyş Suresi ve Anlamı'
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
            hours: 14,
            url: 'https://www.derslig.com/5-sinif/din-kulturu-ve-ahlak-bilgisi/mimarimizdeki-dini-motifler',
            topics: [
              'Dinin Mimarimize Etkisi',
              'Camileri Tanıyalım (Mihrap, Minber, Minare, Kubbe, Şadırvan)',
              'Kültürümüzden Cami Örnekleri ve Dinî Sanatlar'
            ]
          }
        ]
      }
    ]
  }
];

/**
 * Generates AdminDashboard JSON import payload with all 5. sınıf subjects, units (Temalar/Bölümler),
 * and topics (Alt Başlıklar) matching MEB TYMM / Derslig 5. Sınıf curriculum.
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

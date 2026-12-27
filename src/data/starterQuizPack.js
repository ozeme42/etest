/**
 * 5. Sınıf "Hemen Başla" paketi.
 * Öğrenci kayıt olur olmaz öğretmen ataması beklemeden çözebileceği kısa,
 * müfredatla uyumlu başlangıç testleri. Sorular uygulamayla birlikte gelir,
 * veritabanına yazılmaz ve öğrencinin ilk testini hemen çözmesini sağlar.
 */

export const STARTER_PACK_TESTS = [
  {
    id: 'starter_mat_1',
    title: 'Matematik Başlangıç Testi',
    subject: 'Matematik',
    emoji: '🔢',
    tone: 'indigo',
    description: 'Doğal sayılar, kesirler ve temel geometri – 5 soru',
    gradeLevel: 5,
    questionType: 'coktan_secmeli',
    type: 'coktan_secmeli',
    contentType: 'coktan_secmeli',
    sourceType: 'starterPack',
    isStarterPack: true,
    questionCount: 5,
    totalQuestions: 5,
    questions: [
      {
        id: 'starter_mat_1_q1',
        questionText: '345 678 sayısındaki 5 rakamının basamak değeri kaçtır?',
        options: ['500', '5 000', '50 000', '50'],
        correctAnswer: 1,
        explanation: '5 rakamı binler basamağındadır; basamak değeri 5 × 1 000 = 5 000’dir.'
      },
      {
        id: 'starter_mat_1_q2',
        questionText: '2/5 + 1/5 işleminin sonucu kaçtır?',
        options: ['3/10', '3/5', '2/25', '1/5'],
        correctAnswer: 1,
        explanation: 'Paydalar eşit olduğu için paylar toplanır: 2 + 1 = 3, sonuç 3/5 olur.'
      },
      {
        id: 'starter_mat_1_q3',
        questionText: 'Bir üçgenin iç açılarının ölçüleri toplamı kaç derecedir?',
        options: ['90°', '180°', '270°', '360°'],
        correctAnswer: 1,
        explanation: 'Her üçgenin iç açıları toplamı 180°’dir.'
      },
      {
        id: 'starter_mat_1_q4',
        questionText: '3,5 kilogram kaç gramdır?',
        options: ['35 gram', '350 gram', '3 500 gram', '35 000 gram'],
        correctAnswer: 2,
        explanation: '1 kilogram 1 000 gramdır. 3,5 × 1 000 = 3 500 gram.'
      },
      {
        id: 'starter_mat_1_q5',
        questionText: '12 sayısının 1/3’ü kaçtır?',
        options: ['2', '3', '4', '6'],
        correctAnswer: 2,
        explanation: '12’yi 3’e bölersek 12 ÷ 3 = 4 buluruz.'
      }
    ]
  },
  {
    id: 'starter_turkce_1',
    title: 'Türkçe Başlangıç Testi',
    subject: 'Türkçe',
    emoji: '📖',
    tone: 'rose',
    description: 'Sözcükte anlam, deyimler ve noktalama – 5 soru',
    gradeLevel: 5,
    questionType: 'coktan_secmeli',
    type: 'coktan_secmeli',
    contentType: 'coktan_secmeli',
    sourceType: 'starterPack',
    isStarterPack: true,
    questionCount: 5,
    totalQuestions: 5,
    questions: [
      {
        id: 'starter_turkce_1_q1',
        questionText: 'Aşağıdaki cümlelerden hangisinde deyim kullanılmıştır?',
        options: [
          'Bugün hava çok güzel.',
          'Sınavı kazanınca etekleri zil çaldı.',
          'Kitabı masanın üzerine koydu.',
          'Arkadaşıyla bahçede oynadı.'
        ],
        correctAnswer: 1,
        explanation: '“Etekleri zil çalmak” çok sevinmek anlamına gelen bir deyimdir.'
      },
      {
        id: 'starter_turkce_1_q2',
        questionText: '“Öğretmen, tahtaya bir tarih yazdı.” cümlesinde virgülün kullanılma nedeni nedir?',
        options: [
          'Sıralı sözcükleri ayırmak',
          'Kendisinden sonra gelen cümleyi pekiştirmek',
          'Hitap (seslenme) sözcüğünden sonra kullanmak',
          'Eş görevli sözcükleri ayırmak'
        ],
        correctAnswer: 2,
        explanation: '“Öğretmen” sözcüğü kendisine seslenilen kişiyi belirtir; virgül seslenme sözcüğünden sonra konur.'
      },
      {
        id: 'starter_turkce_1_q3',
        questionText: '“Öğrenci” sözcüğünün eş anlamlısı aşağıdakilerden hangisidir?',
        options: ['Öğretmen', 'Talebe', 'Okul', 'Defter'],
        correctAnswer: 1,
        explanation: 'Öğrenci ve talebe aynı anlama gelen eş anlamlı sözcüklerdir.'
      },
      {
        id: 'starter_turkce_1_q4',
        questionText: 'Aşağıdaki cümlelerden hangisinin sonuna soru işareti (?) konmalıdır?',
        options: [
          'Hava bugün çok sıcak',
          'Bu kitabı nereden aldın',
          'Yarın okula gideceğim',
          'Ne güzel bir gün'
        ],
        correctAnswer: 1,
        explanation: '“Bu kitabı nereden aldın” cümlesi soru anlamı taşıdığı için sonuna soru işareti konur.'
      },
      {
        id: 'starter_turkce_1_q5',
        questionText: 'Aşağıdakilerden hangisi zıt anlamlı sözcük çiftidir?',
        options: ['hızlı – süratli', 'büyük – kocaman', 'uzun – kısa', 'güzel – hoş'],
        correctAnswer: 2,
        explanation: 'Uzun ve kısa birbirinin karşıtı olan zıt anlamlı sözcüklerdir.'
      }
    ]
  },
  {
    id: 'starter_fen_1',
    title: 'Fen Bilimleri Başlangıç Testi',
    subject: 'Fen Bilimleri',
    emoji: '🔬',
    tone: 'emerald',
    description: 'Güneş, Dünya, Ay ve kuvvet – 5 soru',
    gradeLevel: 5,
    questionType: 'coktan_secmeli',
    type: 'coktan_secmeli',
    contentType: 'coktan_secmeli',
    sourceType: 'starterPack',
    isStarterPack: true,
    questionCount: 5,
    totalQuestions: 5,
    questions: [
      {
        id: 'starter_fen_1_q1',
        questionText: 'Dünya’nın tek doğal uydusu aşağıdakilerden hangisidir?',
        options: ['Güneş', 'Ay', 'Mars', 'Venüs'],
        correctAnswer: 1,
        explanation: 'Dünya’nın tek doğal uydusu Ay’dır.'
      },
      {
        id: 'starter_fen_1_q2',
        questionText: 'Dünya’nın Güneş etrafında dolanması sonucunda aşağıdakilerden hangisi oluşur?',
        options: ['Gece ve gündüz', 'Mevsimler', 'Ay’ın evreleri', 'Gelgit olayı'],
        correctAnswer: 1,
        explanation: 'Dünya’nın Güneş etrafında dolanması mevsimlerin oluşmasına neden olur.'
      },
      {
        id: 'starter_fen_1_q3',
        questionText: 'Aşağıdakilerden hangisi bir kuvvet çeşidi değildir?',
        options: ['Yer çekimi kuvveti', 'Sürtünme kuvveti', 'Mıknatıs kuvveti', 'Işık kuvveti'],
        correctAnswer: 3,
        explanation: 'Işık bir kuvvet değildir; ışık bir enerji türüdür.'
      },
      {
        id: 'starter_fen_1_q4',
        questionText: 'Canlıların yaşamlarını sürdürebilmesi için aşağıdakilerden hangisine ihtiyacı yoktur?',
        options: ['Su', 'Besin', 'Oksijen', 'Plastik'],
        correctAnswer: 3,
        explanation: 'Canlılar su, besin ve oksijene ihtiyaç duyar; plastik canlılar için gerekli değildir.'
      },
      {
        id: 'starter_fen_1_q5',
        questionText: 'Ay, Dünya etrafındaki dolanmasını yaklaşık ne kadar sürede tamamlar?',
        options: ['1 gün', '27 gün', '365 gün', '10 yıl'],
        correctAnswer: 1,
        explanation: 'Ay, Dünya etrafındaki dolanmasını yaklaşık 27 günde tamamlar.'
      }
    ]
  },
  {
    id: 'starter_sosyal_1',
    title: 'Sosyal Bilgiler Başlangıç Testi',
    subject: 'Sosyal Bilgiler',
    emoji: '🌍',
    tone: 'sky',
    description: 'Gruplar, kültür ve birlikte yaşam – 5 soru',
    gradeLevel: 5,
    questionType: 'coktan_secmeli',
    type: 'coktan_secmeli',
    contentType: 'coktan_secmeli',
    sourceType: 'starterPack',
    isStarterPack: true,
    questionCount: 5,
    totalQuestions: 5,
    questions: [
      {
        id: 'starter_sosyal_1_q1',
        questionText: 'Aile, okul ve mahalle gibi birlikte yaşadığımız gruplarda her bireyin üstlendiği göreve ne ad verilir?',
        options: ['Rol', 'Kültür', 'Gelenek', 'Coğrafya'],
        correctAnswer: 0,
        explanation: 'Bireyin içinde bulunduğu grupta üstlendiği göreve rol denir.'
      },
      {
        id: 'starter_sosyal_1_q2',
        questionText: 'Bir toplumun kuşaktan kuşağa aktardığı maddi ve manevi değerlerin bütününe ne denir?',
        options: ['Kültür', 'Ekonomi', 'İklim', 'Nüfus'],
        correctAnswer: 0,
        explanation: 'Kuşaktan kuşağa aktarılan değerlerin bütünü kültürdür.'
      },
      {
        id: 'starter_sosyal_1_q3',
        questionText: 'Aşağıdakilerden hangisi yardımlaşmaya örnektir?',
        options: [
          'Kütüphane kitabını tek başına okumak',
          'Sınıf arkadaşına çantasını taşımasında yardım etmek',
          'Ödevini kendi başına yapmak',
          'Bahçede tek başına oynamak'
        ],
        correctAnswer: 1,
        explanation: 'Arkadaşına yardım etmek yardımlaşmaya güzel bir örnektir.'
      },
      {
        id: 'starter_sosyal_1_q4',
        questionText: 'Bir yerde yaşayan insanların sayısını ifade eden kavram aşağıdakilerden hangisidir?',
        options: ['Nüfus', 'Yüz ölçümü', 'İklim', 'Ulaşım'],
        correctAnswer: 0,
        explanation: 'Bir yerde yaşayan insan sayısına nüfus denir.'
      },
      {
        id: 'starter_sosyal_1_q5',
        questionText: 'Farklı kültürlere ve düşüncelere sahip insanlara karşı nasıl davranmalıyız?',
        options: [
          'Onları görmezden gelmeliyiz.',
          'Fikirlerini paylaşmamalıyız.',
          'Saygı duymalı ve hoşgörülü olmalıyız.',
          'Onlarla alay etmeliyiz.'
        ],
        correctAnswer: 2,
        explanation: 'Farklılıklara saygı göstermek ve hoşgörülü olmak birlikte yaşamın temelidir.'
      }
    ]
  },
  {
    id: 'starter_ingilizce_1',
    title: 'İngilizce Başlangıç Testi',
    subject: 'İngilizce',
    emoji: '🇬🇧',
    tone: 'amber',
    description: 'Hello! Tanışma ve selamlaşma – 5 soru',
    gradeLevel: 5,
    questionType: 'coktan_secmeli',
    type: 'coktan_secmeli',
    contentType: 'coktan_secmeli',
    sourceType: 'starterPack',
    isStarterPack: true,
    questionCount: 5,
    totalQuestions: 5,
    questions: [
      {
        id: 'starter_ingilizce_1_q1',
        questionText: 'A: What is your name?  B: ____',
        options: ['I’m fine, thanks.', 'My name is Ali.', 'I’m ten years old.', 'Good night.'],
        correctAnswer: 1,
        explanation: '“What is your name?” sorusuna “My name is Ali.” diye cevap verilir.'
      },
      {
        id: 'starter_ingilizce_1_q2',
        questionText: '“Merhaba” sözcüğünün İngilizcesi aşağıdakilerden hangisidir?',
        options: ['Goodbye', 'Hello', 'Thanks', 'Please'],
        correctAnswer: 1,
        explanation: '“Merhaba” sözcüğünün İngilizcesi “Hello”dur.'
      },
      {
        id: 'starter_ingilizce_1_q3',
        questionText: 'A: Where are you from?  B: I am ____ Turkey.',
        options: ['from', 'at', 'on', 'in'],
        correctAnswer: 0,
        explanation: '“Where are you from?” sorusuna “I am from Turkey.” diye cevap verilir.'
      },
      {
        id: 'starter_ingilizce_1_q4',
        questionText: 'A: How old are you?  B: ____',
        options: [
          'I am from Ankara.',
          'I am eleven years old.',
          'My name is Ece.',
          'I am fine.'
        ],
        correctAnswer: 1,
        explanation: '“How old are you?” yaş sorusudur; “I am eleven years old.” doğru cevaptır.'
      },
      {
        id: 'starter_ingilizce_1_q5',
        questionText: 'Aşağıdakilerden hangisi bir vedalaşma ifadesidir?',
        options: ['Good morning', 'See you later', 'How are you?', 'Nice to meet you'],
        correctAnswer: 1,
        explanation: '“See you later” görüşürüz anlamına gelen bir vedalaşma ifadesidir.'
      }
    ]
  }
];

export const STARTER_PACK_IDS = STARTER_PACK_TESTS.map((t) => t.id);

export function getStarterTestById(id) {
  return STARTER_PACK_TESTS.find((t) => t.id === String(id || '')) || null;
}

export function withStarterTests(tests = []) {
  const list = Array.isArray(tests) ? tests.filter(Boolean) : [];
  const existingIds = new Set(list.map((t) => String(t?.id)));
  const missing = STARTER_PACK_TESTS.filter((t) => !existingIds.has(String(t.id)));
  return [...list, ...missing];
}

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

const BOOK_ID = 'tb_hiz_5_mat_haftalik_deneme';
const SUBJECT_ID = 'sub_hiz_mat_5';
const BOOK_TITLE = '5. Sınıf Matematik Haftalık Kaynak (30+7)';
const PUBLISHER = 'Hız Yayınları';

const topics = [
  { id: 'top_hiz_mat_5_t1', name: '1. Tema: Geometrik Şekiller', order: 1 },
  { id: 'top_hiz_mat_5_t2', name: '2. Tema: Sayılar ve Nicelikler (1)', order: 2 },
  { id: 'top_hiz_mat_5_t3', name: '3. Tema: Geometrik Nicelikler', order: 3 },
  { id: 'top_hiz_mat_5_t4', name: '4. Tema: Sayılar ve Nicelikler (2)', order: 4 },
  { id: 'top_hiz_mat_5_t5', name: '5. Tema: İstatistiksel Araştırma Süreci', order: 5 },
  { id: 'top_hiz_mat_5_t6', name: '6. Tema: İşlemlerle Cebirsel Düşünme', order: 6 },
  { id: 'top_hiz_mat_5_t7', name: '7. Tema: Veriden Olasılığa', order: 7 }
];

const testDefs = [
  // 1. Tema
  { deneme: 1, topicId: 'top_hiz_mat_5_t1', name: '1. Hafta - Deneme 01 (Doğru, Doğru Parçası, Işın, Açı, Çember, Dikme)', answerKey: {"1":"A","2":"D","3":"C","4":"B","5":"B","6":"A","7":"C","8":"A","9":"D","10":"C","11":"B","12":"A","13":"D","14":"C","15":"B"} },
  { deneme: 2, topicId: 'top_hiz_mat_5_t1', name: '2. Hafta - Deneme 02 (Temel Geometrik Çizimlerin Özellikleri)', answerKey: {"1":"A","2":"D","3":"C","4":"D","5":"B","6":"D","7":"B","8":"A","9":"C","10":"B","11":"B","12":"C","13":"C","14":"A","15":"A"} },
  { deneme: 3, topicId: 'top_hiz_mat_5_t1', name: '3. Hafta - Deneme 03 (Açıları Ölçme)', answerKey: {"1":"D","2":"C","3":"C","4":"A","5":"B","6":"C","7":"D","8":"C","9":"D","10":"B","11":"B","12":"C","13":"A","14":"A","15":"B"} },
  { deneme: 4, topicId: 'top_hiz_mat_5_t1', name: '4. Hafta - Deneme 04 (Düzlemdeki Doğrular ve Açı Çeşitleri)', answerKey: {"1":"D","2":"A","3":"B","4":"D","5":"D","6":"C","7":"B","8":"D","9":"C","10":"A","11":"A","12":"B","13":"B","14":"C","15":"B"} },
  { deneme: 5, topicId: 'top_hiz_mat_5_t1', name: '5. Hafta - Deneme 05 (Çokgen Oluşturma ve Temel Elemanları)', answerKey: {"1":"D","2":"B","3":"B","4":"A","5":"C","6":"C","7":"A","8":"D","9":"A","10":"C","11":"B","12":"D","13":"B","14":"A","15":"D"} },
  { deneme: 6, topicId: 'top_hiz_mat_5_t1', name: '6. Hafta - Deneme 06 (Çokgenlerin İç/Dış Açıları ve Düzgün Çokgenler)', answerKey: {"1":"C","2":"B","3":"D","4":"B","5":"C","6":"C","7":"B","8":"D","9":"C","10":"A","11":"C","12":"B","13":"A","14":"A","15":"D"} },
  { deneme: 7, topicId: 'top_hiz_mat_5_t1', name: '7. Hafta - Deneme 07 (Üçgen Çeşitleri ve Çemberle Üçgen İnşası)', answerKey: {"1":"C","2":"B","3":"D","4":"C","5":"B","6":"C","7":"D","8":"B","9":"C","10":"A","11":"D","12":"B","13":"A","14":"A","15":"C"} },
  { deneme: 8, topicId: 'top_hiz_mat_5_t1', name: '1. Tema Değerlendirme - Deneme 08', answerKey: {"1":"D","2":"B","3":"B","4":"B","5":"C","6":"B","7":"C","8":"D","9":"A","10":"A","11":"C","12":"D","13":"C","14":"A","15":"C","16":"A","17":"C","18":"A","19":"C","20":"D"} },

  // 2. Tema
  { deneme: 9, topicId: 'top_hiz_mat_5_t2', name: '8. Hafta - Deneme 09 (Çok Basamaklı Doğal Sayılar ve Çözümleme)', answerKey: {"1":"C","2":"C","3":"D","4":"A","5":"A","6":"B","7":"D","8":"A","9":"B","10":"D","11":"B","12":"C","13":"B","14":"D","15":"C"} },
  { deneme: 10, topicId: 'top_hiz_mat_5_t2', name: '9. Hafta - Deneme 10 (Doğal Sayılarla Toplama ve Çıkarma)', answerKey: {"1":"D","2":"C","3":"B","4":"D","5":"A","6":"A","7":"D","8":"A","9":"C","10":"A","11":"B","12":"C","13":"B","14":"C","15":"B"} },
  { deneme: 11, topicId: 'top_hiz_mat_5_t2', name: '10. Hafta - Deneme 11 (Doğal Sayılarla Çarpma ve Bölme)', answerKey: {"1":"D","2":"A","3":"C","4":"B","5":"B","6":"C","7":"A","8":"A","9":"C","10":"A","11":"A","12":"D","13":"D","14":"B","15":"C"} },
  { deneme: 12, topicId: 'top_hiz_mat_5_t2', name: '11. Hafta - Deneme 12 (Zihinden Çarpma/Bölme ve Tahmin)', answerKey: {"1":"A","2":"C","3":"D","4":"C","5":"D","6":"C","7":"B","8":"A","9":"B","10":"A","11":"B","12":"B","13":"C","14":"D","15":"B"} },
  { deneme: 13, topicId: 'top_hiz_mat_5_t2', name: '12. Hafta - Deneme 13 (Kalanı Yorumlama ve Verilmeyen Bileşenler)', answerKey: {"1":"A","2":"C","3":"B","4":"B","5":"D","6":"C","7":"D","8":"A","9":"D","10":"B","11":"C","12":"C","13":"A","14":"D","15":"A"} },
  { deneme: 14, topicId: 'top_hiz_mat_5_t2', name: '13. Hafta - Deneme 14 (Dört İşlem ve Zaman Ölçme Problemleri)', answerKey: {"1":"A","2":"B","3":"D","4":"D","5":"B","6":"C","7":"C","8":"A","9":"C","10":"B","11":"D","12":"A","13":"C","14":"A","15":"C"} },
  { deneme: 15, topicId: 'top_hiz_mat_5_t2', name: '2. Tema Değerlendirme - Deneme 15', answerKey: {"1":"C","2":"B","3":"A","4":"D","5":"A","6":"A","7":"D","8":"D","9":"C","10":"B","11":"C","12":"A","13":"B","14":"C","15":"C","16":"B","17":"B","18":"D","19":"C","20":"A"} },

  // 3. Tema
  { deneme: 16, topicId: 'top_hiz_mat_5_t3', name: '14. Hafta - Deneme 16 (Dikdörtgenin Çevre Uzunluğu)', answerKey: {"1":"B","2":"B","3":"D","4":"A","5":"B","6":"B","7":"A","8":"C","9":"C","10":"D","11":"D","12":"C","13":"D","14":"B","15":"A"} },
  { deneme: 17, topicId: 'top_hiz_mat_5_t3', name: '15. Hafta - Deneme 17 (Dikdörtgenin Alanı)', answerKey: {"1":"B","2":"C","3":"B","4":"C","5":"D","6":"A","7":"A","8":"C","9":"D","10":"B","11":"A","12":"A","13":"B","14":"D","15":"C"} },
  { deneme: 18, topicId: 'top_hiz_mat_5_t3', name: '16. Hafta - Deneme 18 (Çevre ve Alan Problemleri)', answerKey: {"1":"C","2":"B","3":"B","4":"D","5":"D","6":"B","7":"C","8":"A","9":"A","10":"C","11":"D","12":"A","13":"B","14":"B","15":"C"} },
  { deneme: 19, topicId: 'top_hiz_mat_5_t3', name: '3. Tema Değerlendirme - Deneme 19', answerKey: {"1":"C","2":"D","3":"D","4":"C","5":"B","6":"C","7":"A","8":"A","9":"D","10":"B","11":"D","12":"B","13":"C","14":"C","15":"B","16":"B","17":"A","18":"B","19":"A","20":"D"} },

  // 4. Tema
  { deneme: 20, topicId: 'top_hiz_mat_5_t4', name: '17. Hafta - Deneme 20 (Birim, Basit, Bileşik ve Tam Sayılı Kesirler)', answerKey: {"1":"A","2":"B","3":"A","4":"C","5":"A","6":"D","7":"A","8":"D","9":"B","10":"B","11":"D","12":"C","13":"B","14":"C","15":"D"} },
  { deneme: 21, topicId: 'top_hiz_mat_5_t4', name: '18. Hafta - Deneme 21 (Bileşik Kesri Karşılaştırma ve Denk Kesirler)', answerKey: {"1":"A","2":"D","3":"D","4":"B","5":"C","6":"C","7":"A","8":"C","9":"A","10":"B","11":"D","12":"B","13":"B","14":"C","15":"A"} },
  { deneme: 22, topicId: 'top_hiz_mat_5_t4', name: '19. Hafta - Deneme 22 (Ondalık Gösterimler ve Yüzdeler)', answerKey: {"1":"B","2":"A","3":"B","4":"B","5":"D","6":"B","7":"A","8":"D","9":"C","10":"D","11":"C","12":"B","13":"C","14":"D","15":"D"} },
  { deneme: 23, topicId: 'top_hiz_mat_5_t4', name: '20. Hafta - Deneme 23 (Kesirleri Karşılaştırma)', answerKey: {"1":"C","2":"D","3":"A","4":"C","5":"C","6":"B","7":"A","8":"B","9":"A","10":"D","11":"C","12":"C","13":"B","14":"C","15":"B"} },
  { deneme: 24, topicId: 'top_hiz_mat_5_t4', name: '21. Hafta - Deneme 24 (Ondalık Gösterim ve Yüzdeleri Sıralama)', answerKey: {"1":"B","2":"A","3":"B","4":"D","5":"C","6":"B","7":"C","8":"A","9":"D","10":"D","11":"C","12":"D","13":"A","14":"B","15":"C"} },
  { deneme: 25, topicId: 'top_hiz_mat_5_t4', name: '22. Hafta - Deneme 25 (Kesirlerin Farklı Gösterimleri ve Karşılaştırma)', answerKey: {"1":"D","2":"A","3":"B","4":"D","5":"A","6":"A","7":"C","8":"B","9":"B","10":"D","11":"C","12":"B","13":"B","14":"D","15":"A"} },
  { deneme: 26, topicId: 'top_hiz_mat_5_t4', name: '4. Tema Değerlendirme - Deneme 26', answerKey: {"1":"D","2":"C","3":"D","4":"A","5":"A","6":"C","7":"D","8":"D","9":"C","10":"A","11":"C","12":"C","13":"A","14":"D","15":"C","16":"B","17":"D","18":"B","19":"C","20":"B"} },

  // 5. Tema
  { deneme: 27, topicId: 'top_hiz_mat_5_t5', name: '23. Hafta - Deneme 27 (Araştırma Sorusu, Çetele ve Sıklık Tablosu)', answerKey: {"1":"D","2":"D","3":"C","4":"D","5":"C","6":"C","7":"B","8":"B","9":"A","10":"B","11":"A","12":"A","13":"B","14":"C","15":"D"} },
  { deneme: 28, topicId: 'top_hiz_mat_5_t5', name: '24. Hafta - Deneme 28 (Nokta, Şekil, Sütun ve Daire Grafiği)', answerKey: {"1":"D","2":"C","3":"B","4":"D","5":"A","6":"B","7":"D","8":"A","9":"D","10":"A","11":"B","12":"C","13":"B","14":"C","15":"A"} },
  { deneme: 29, topicId: 'top_hiz_mat_5_t5', name: '25. Hafta - Deneme 29 (Veri Yorumlama)', answerKey: {"1":"C","2":"A","3":"A","4":"B","5":"D","6":"B","7":"B","8":"C","9":"C","10":"D","11":"D","12":"D","13":"C","14":"B","15":"A"} },
  { deneme: 30, topicId: 'top_hiz_mat_5_t5', name: '5. Tema Değerlendirme - Deneme 30', answerKey: {"1":"D","2":"A","3":"C","4":"D","5":"B","6":"D","7":"B","8":"C","9":"B","10":"A","11":"B","12":"D","13":"C","14":"C","15":"A","16":"B","17":"D","18":"A","19":"D","20":"A"} },

  // 6. Tema
  { deneme: 31, topicId: 'top_hiz_mat_5_t6', name: '26. Hafta - Deneme 31 (Eşitliğin Korunumu ve İşlem Özellikleri)', answerKey: {"1":"B","2":"C","3":"D","4":"B","5":"A","6":"C","7":"A","8":"B","9":"D","10":"D","11":"A","12":"C","13":"D","14":"B","15":"C"} },
  { deneme: 32, topicId: 'top_hiz_mat_5_t6', name: '27. Hafta - Deneme 32 (Bir Doğal Sayının Karesi/Küpü ve İşlem Önceliği)', answerKey: {"1":"C","2":"A","3":"A","4":"D","5":"A","6":"D","7":"B","8":"B","9":"D","10":"C","11":"B","12":"D","13":"A","14":"C","15":"C"} },
  { deneme: 33, topicId: 'top_hiz_mat_5_t6', name: '28. Hafta - Deneme 33 (Sayı/Şekil Örüntüleri ve Algoritma)', answerKey: {"1":"B","2":"D","3":"C","4":"C","5":"B","6":"B","7":"A","8":"D","9":"C","10":"A","11":"B","12":"A","13":"C","14":"D","15":"D"} },
  { deneme: 34, topicId: 'top_hiz_mat_5_t6', name: '6. Tema Değerlendirme - Deneme 34', answerKey: {"1":"D","2":"A","3":"C","4":"C","5":"D","6":"C","7":"D","8":"D","9":"B","10":"A","11":"D","12":"A","13":"B","14":"C","15":"D","16":"A","17":"B","18":"B","19":"C","20":"C"} },

  // 7. Tema
  { deneme: 35, topicId: 'top_hiz_mat_5_t7', name: '29. Hafta - Deneme 35 (Olayların Olasılığı ve Olasılık Spektrumu)', answerKey: {"1":"C","2":"C","3":"D","4":"A","5":"B","6":"D","7":"C","8":"D","9":"D","10":"B","11":"A","12":"B","13":"C","14":"A","15":"A"} },
  { deneme: 36, topicId: 'top_hiz_mat_5_t7', name: '30. Hafta - Deneme 36 (Çok ve Az Olasılıklı Olaylar)', answerKey: {"1":"D","2":"C","3":"D","4":"C","5":"D","6":"D","7":"C","8":"D","9":"B","10":"A","11":"C","12":"B","13":"B","14":"A","15":"B"} },
  { deneme: 37, topicId: 'top_hiz_mat_5_t7', name: '7. Tema Değerlendirme - Deneme 37', answerKey: {"1":"A","2":"A","3":"D","4":"C","5":"D","6":"D","7":"A","8":"C","9":"C","10":"B","11":"B","12":"C","13":"B","14":"C","15":"D","16":"B","17":"D","18":"A","19":"B","20":"C"} }
];

async function main() {
  console.log('=== Step 1: Preparing', testDefs.length, 'tests for', BOOK_TITLE, '===');

  const topicTestsMap = {};
  topics.forEach(t => { topicTestsMap[t.id] = []; });

  const insertPayloads = [];
  testDefs.forEach((def, idx) => {
    const qCount = Object.keys(def.answerKey).length;
    const order = idx + 1;
    const testId = `tbt_hiz_mat_5_d${String(def.deneme).padStart(2, '0')}`;

    const embeddedItem = {
      id: testId,
      book_id: BOOK_ID,
      bookId: BOOK_ID,
      subject_id: SUBJECT_ID,
      subjectId: SUBJECT_ID,
      topic_id: def.topicId,
      topicId: def.topicId,
      name: def.name,
      question_count: qCount,
      questionCount: qCount,
      answer_key: def.answerKey,
      answerKey: def.answerKey,
      option_count: 4,
      optionCount: 4,
      pdf_url: '',
      pdfUrl: '',
      is_open_ended: false,
      isOpenEnded: false,
      question_type: 'coktan_secmeli',
      questionType: 'coktan_secmeli',
      order,
      orderIndex: order
    };
    topicTestsMap[def.topicId].push(embeddedItem);

    insertPayloads.push({
      id: testId,
      book_id: BOOK_ID,
      subject_id: SUBJECT_ID,
      topic_id: def.topicId,
      name: def.name,
      question_count: qCount,
      answer_key: def.answerKey,
      option_count: 4,
      pdf_url: '',
      is_open_ended: false,
      question_type: 'coktan_secmeli'
    });
  });

  const subjects = [
    {
      id: '__book_meta__',
      title: BOOK_TITLE,
      __meta: true,
      pdfUrl: '',
      bookType: 'standard',
      publisher: PUBLISHER,
      optionCount: 4,
      hideAnswerKey: true
    },
    {
      id: SUBJECT_ID,
      name: 'Matematik',
      topics: topics.map(t => ({
        id: t.id,
        name: t.name,
        order: t.order,
        tests: topicTestsMap[t.id]
      }))
    }
  ];

  const bookPayload = {
    id: BOOK_ID,
    title: BOOK_TITLE,
    publisher: PUBLISHER,
    book_type: 'standard',
    option_count: 4,
    pdf_url: '',
    raw_data: {
      title: BOOK_TITLE,
      publisher: PUBLISHER,
      bookType: 'standard',
      optionCount: 4,
      pdfUrl: '',
      pdf_url: '',
      hideAnswerKey: true,
      subjects
    },
    subjects
  };

  console.log('=== Step 2: Upserting tracked_books entry in Supabase ===');
  const { error: upsertErr } = await supabase
    .from('tracked_books')
    .upsert(bookPayload, { onConflict: 'id' });
  if (upsertErr) {
    console.error('Error upserting book:', upsertErr);
    process.exit(1);
  }
  console.log('Successfully upserted book:', BOOK_ID);

  console.log('=== Step 3: Removing any old tests for', BOOK_ID, '===');
  const { error: delErr } = await supabase
    .from('tracked_book_tests')
    .delete()
    .eq('book_id', BOOK_ID);
  if (delErr) {
    console.warn('Warning deleting old tests:', delErr);
  }

  console.log('=== Step 4: Inserting', insertPayloads.length, 'tests into tracked_book_tests ===');
  for (let i = 0; i < insertPayloads.length; i += 20) {
    const chunk = insertPayloads.slice(i, i + 20);
    const { error: insErr } = await supabase
      .from('tracked_book_tests')
      .insert(chunk);
    if (insErr) {
      console.error('Error inserting chunk:', insErr);
      process.exit(1);
    }
    console.log(`Inserted ${i + 1}..${Math.min(i + 20, insertPayloads.length)}`);
  }

  console.log('=== Step 5: Verifying from Supabase ===');
  const { data: verifyBook, error: vbErr } = await supabase
    .from('tracked_books')
    .select('id, title, publisher, book_type, option_count, pdf_url')
    .eq('id', BOOK_ID)
    .single();
  if (vbErr) {
    console.error('Book verify error:', vbErr);
    process.exit(1);
  }
  console.log('Book:', verifyBook);

  const { data: verifyTests, error: vtErr } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, option_count, pdf_url, is_open_ended, answer_key')
    .eq('book_id', BOOK_ID)
    .order('id');
  if (vtErr) {
    console.error('Tests verify error:', vtErr);
    process.exit(1);
  }
  const totalQuestions = verifyTests.reduce((acc, t) => acc + (t.question_count || 0), 0);
  const nonEmptyPdf = verifyTests.filter(t => t.pdf_url && t.pdf_url.length > 0).length;
  console.log(`Verified tests: ${verifyTests.length}, total questions: ${totalQuestions}, non-empty pdf_url: ${nonEmptyPdf}`);

  console.log('=== Step 6: Syncing backup.json ===');
  try {
    const backup = JSON.parse(fs.readFileSync('backup.json', 'utf8'));
    const data = backup[0].backup_data;
    data.tracked_books = (data.tracked_books || []).filter(b => b.id !== BOOK_ID);
    data.tracked_books.push(bookPayload);
    data.tracked_book_tests = (data.tracked_book_tests || []).filter(t => t.book_id !== BOOK_ID);
    data.tracked_book_tests.push(...insertPayloads);
    fs.writeFileSync('backup.json', JSON.stringify(backup, null, 2), 'utf8');
    console.log('Successfully updated backup.json!');
  } catch (err) {
    console.warn('Warning updating backup.json:', err.message);
  }

  console.log('=== ALL DONE SUCCESSFULLY! ===');
}

main();

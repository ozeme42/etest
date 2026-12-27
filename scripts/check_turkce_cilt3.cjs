const { createClient } = require('@supabase/supabase-js');
const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

async function check() {
  const { data: book, error: bErr } = await supabase
    .from('tracked_books')
    .select('id, title, subjects')
    .eq('id', 'tb_hiperzeka_5_turkce_cilt3')
    .single();
  
  if (bErr) {
    console.error('Error fetching book:', bErr);
    return;
  }
  
  console.log('Book title:', book.title);
  const topics = book.subjects?.[0]?.topics || [];
  console.log('Topics count:', topics.length);
  topics.forEach((t, i) => {
    console.log(`Topic ${i+1}: ${t.id} - ${t.name} (tests: ${t.tests?.length})`);
    t.tests.forEach((test, ti) => {
      if (ti < 3 || test.is_open_ended) {
        console.log(`   [${test.id}] ${test.name} (open: ${!!test.is_open_ended})`);
      }
    });
  });

  const { data: tests, error: tErr } = await supabase
    .from('tracked_book_tests')
    .select('id, name, is_open_ended, topic_id')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');
    
  if (tErr) {
    console.error('Error fetching tests:', tErr);
    return;
  }
  console.log('Total tests in tracked_book_tests:', tests.length);
  const sample = tests.slice(0, 10);
  console.log('Sample tests from tracked_book_tests:');
  sample.forEach(t => console.log(`   [${t.id}] ${t.name}`));
}

check();

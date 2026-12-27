const { createClient } = require('@supabase/supabase-js');
const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

async function check() {
  const { data: tests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .eq('topic_id', 'top_cilt3_fas_1')
    .order('id');
  
  tests.forEach((t, i) => {
    console.log(`${i+1}. [${t.id}] ${t.name} (Q count: ${t.question_count}) answers: ${JSON.stringify(t.answer_key).slice(0, 60)}`);
  });
}
check();

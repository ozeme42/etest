import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  const { data: tests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, question_count, answer_key, is_open_ended, question_type')
    .eq('book_id', 'tb_hiperzeka_5_mat_cilt3');

  const openTests = tests.filter(t => t.id.includes('oe') || t.id.includes('open') || t.name.includes('Açık Uçlu'));
  console.log(`Found ${openTests.length} open ended tests in Matematik CİLT-3:`);
  for (const t of openTests) {
    const keys = Object.keys(t.answer_key || {});
    const meta = t.answer_key?.__meta;
    console.log(`[${t.id}] "${t.name}" -> is_open: ${t.is_open_ended}, type: ${t.question_type}, keys: ${keys.slice(0, 5).join(', ')} ... (${keys.length} keys), meta:`, meta);
  }
}

run();

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  const { data: tests } = await supabase
    .from('tracked_book_tests')
    .select('id, book_id, name, question_count, answer_key, is_open_ended, question_type');

  const openCandidates = tests.filter(t => 
    t.is_open_ended || 
    t.question_type === 'acik_uclu' || 
    t.answer_key?.__meta?.isOpenEnded || 
    t.name.includes('Açık Uçlu') || 
    t.name.includes('Etkinlik') || 
    t.name.includes('Şimdi Uygula') ||
    t.id.includes('open') || 
    t.id.includes('oe')
  );

  console.log(`Total open candidate tests across all books: ${openCandidates.length}`);

  for (const t of openCandidates) {
    const rangeMatch = t.name.match(/\((?:Soru\s+|Şimdi\s+Uygula\s+|Etkinlik\s+)?(\d+)\s*[-–]\s*(\d+)\)/i) ||
                       t.name.match(/(\d+)\s*[-–]\s*(\d+)/);
    const startQ = rangeMatch ? parseInt(rangeMatch[1], 10) : null;
    const endQ = rangeMatch ? parseInt(rangeMatch[2], 10) : null;
    const metaStart = t.answer_key?.__meta?.startQuestionNumber;
    const keys = Object.keys(t.answer_key || {}).filter(k => k !== '__meta' && !isNaN(Number(k)));
    const firstKey = keys[0];

    if (startQ && (startQ !== Number(firstKey) || startQ !== Number(metaStart))) {
      console.log(`Mismatch in [${t.book_id}] [${t.id}] "${t.name}": Detected start=${startQ}-${endQ}, but firstKey=${firstKey}, metaStart=${metaStart}`);
    }
  }
}

run();

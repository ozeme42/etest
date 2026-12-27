const { createClient } = require('@supabase/supabase-js');
const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

async function listAllTests() {
  const { data: tests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');
  
  // Group by topic_id
  const byTopic = {};
  tests.forEach(t => {
    byTopic[t.topic_id] = byTopic[t.topic_id] || [];
    byTopic[t.topic_id].push(t);
  });

  for (const [topicId, tList] of Object.entries(byTopic)) {
    console.log(`\n=== Topic: ${topicId} (${tList.length} tests) ===`);
    // Sort tList by id natural order
    tList.sort((a,b) => a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: 'base' }));
    tList.forEach(t => {
      const isMc = !t.id.includes('open');
      const ansPreview = Object.entries(t.answer_key || {}).slice(0, 4).map(([k, v]) => `${k}.${v}`).join(' ');
      console.log(`  [${t.id}] ${t.name} | Qs: ${t.question_count} | ${ansPreview}`);
    });
  }
}

listAllTests();

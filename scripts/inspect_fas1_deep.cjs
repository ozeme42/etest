const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const { createClient } = require('@supabase/supabase-js');
const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

async function inspectFas(fasNo, pageStart, pageEnd, ansPages) {
  const { data: dbTests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .eq('topic_id', `top_cilt3_fas_${fasNo}`)
    .order('id');
  
  const mcTests = dbTests.filter(t => !t.id.includes('open'));
  mcTests.sort((a,b) => {
    const numA = parseInt(a.id.match(/_t(\d+)_/)?.[1] || 0);
    const numB = parseInt(b.id.match(/_t(\d+)_/)?.[1] || 0);
    return numA - numB;
  });

  console.log(`\n==================================================`);
  console.log(`DB TESTS FOR FASİKÜL ${fasNo} (${mcTests.length} MC tests):`);
  console.log(`==================================================`);
  mcTests.forEach(t => {
    const ansStr = Object.entries(t.answer_key).slice(0, 5).map(([k,v]) => `${k}.${v}`).join(' ');
    console.log(`${t.id} | ${t.name} | Qs: ${t.question_count} | ${ansStr}`);
  });

  console.log(`\n--- ANSWER KEY TEXT (Pages ${ansPages.join(', ')}) ---`);
  ansPages.forEach(p => {
    console.log(`\n=== PAGE ${p} ===`);
    console.log(pages[p-1]);
  });
}

inspectFas(1, 4, 142, [143, 144, 145]);

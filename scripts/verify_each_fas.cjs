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

async function inspectFas(fasNo) {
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

  console.log(`\n======================================================`);
  console.log(`FASİKÜL ${fasNo} DB TESTS (${mcTests.length} tests):`);
  console.log(`======================================================`);
  mcTests.forEach(t => {
    const ansStr = Object.entries(t.answer_key).slice(0, 4).map(([k,v]) => `${k}.${v}`).join(' ');
    console.log(`  [${t.id}] ${t.name} (Q: ${t.question_count}) answers: ${ansStr}`);
  });
}

async function run() {
  for (let f = 2; f <= 6; f++) {
    await inspectFas(f);
  }
}

run();

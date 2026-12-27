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

// Let's find every answer key block across the whole book
// In the answer key pages:
// Each fascicle has answer key pages
// Let's build a map of:
// { section, testNum, answersString, qCount }

async function checkAll() {
  const { data: dbTests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');

  const mcTests = dbTests.filter(t => !t.id.includes('open'));
  console.log('Total MC tests in DB:', mcTests.length);

  // For each test in DB, let's look at its answers and find where in search_config.js those exact answers appear!
  mcTests.forEach(t => {
    const qKeys = Object.keys(t.answer_key).sort((a,b) => parseInt(a) - parseInt(b));
    // Build a search pattern like "1.C 2.B 3.D"
    const pattern = qKeys.slice(0, 4).map(k => `${k}\\s*\\.\\s*${t.answer_key[k]}`).join('\\s+');
    const regex = new RegExp(pattern, 'i');

    let foundPage = null;
    let foundContext = '';
    // Search in answer pages
    for (let p = 0; p < pages.length; p++) {
      if (regex.test(pages[p])) {
        foundPage = p + 1;
        const match = pages[p].match(regex);
        const start = Math.max(0, match.index - 100);
        foundContext = pages[p].substring(start, match.index + 80).replace(/\s+/g, ' ');
        break;
      }
    }

    console.log(`[${t.id}] (${t.name}) Qs: ${t.question_count} => Found on p.${foundPage}: ...${foundContext}...`);
  });
}

checkAll();

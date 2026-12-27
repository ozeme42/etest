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

async function matchDirect() {
  const { data: dbTests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');

  const mcTests = dbTests.filter(t => !t.id.includes('open'));
  console.log('Total MC tests in DB:', mcTests.length);

  const fasAnswerPages = {
    1: [143, 144, 145],
    2: [240, 241],
    3: [336, 337],
    4: [431, 432, 433],
    5: [496, 497],
    6: [528, 529]
  };

  let matched = 0;
  for (const t of mcTests) {
    const fasNo = parseInt(t.topic_id.replace('top_cilt3_fas_', ''));
    const ansPNums = fasAnswerPages[fasNo] || [];
    const ansText = ansPNums.map(p => pages[p - 1] || '').join('\n');

    const qKeys = Object.keys(t.answer_key).sort((a,b) => parseInt(a) - parseInt(b));
    const targetSeq = qKeys.slice(0, 3).map(k => `${k}\\s*\\.\\s*${t.answer_key[k]}`).join('\\s+');
    const regex = new RegExp(targetSeq, 'i');

    const m = ansText.match(regex);
    if (m) {
      matched++;
      // Get 200 chars before
      const pre = ansText.substring(Math.max(0, m.index - 200), m.index);
      // Clean pre
      const cleanPre = pre.replace(/\s+/g, ' ');
      console.log(`[${t.id}] (${t.name}) Qs: ${t.question_count} => PRE: "...${cleanPre.slice(-100)}"`);
    } else {
      console.log(`[${t.id}] (${t.name}) Qs: ${t.question_count} => NOT MATCHED (targetSeq: ${targetSeq})`);
    }
  }
  console.log(`\nMatched: ${matched} / ${mcTests.length}`);
}

matchDirect();

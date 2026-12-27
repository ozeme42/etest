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

// Let's first extract ALL tests from the book pages with their:
// - Fascicle number
// - Page number
// - Section ("Kavramları Kavra", "Öğrendiğini Kanıtla", "Becerini Sergile", "Becerini Değerlendir")
// - Test Number ("01", "02", ...)
// - Topic Title (e.g. "Çok Anlamlılık")

// And from the answer keys, let's parse all sections and test numbers and their answers!

async function matchAll() {
  const { data: dbTests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');

  const mcTests = dbTests.filter(t => !t.id.includes('open'));
  console.log('Total MC tests in DB:', mcTests.length);

  // Read answer keys dump
  const ansDump = fs.readFileSync('scripts/all_answer_keys_dump.txt', 'utf8');

  // Let's check each test in DB
  let matchedCount = 0;
  for (const t of mcTests) {
    // Find where the answer key appears in ansDump
    const qKeys = Object.keys(t.answer_key).sort((a,b) => parseInt(a) - parseInt(b));
    // E.g. "1.C 2.B 3.D 4.C 5.D"
    const ansSub = qKeys.slice(0, 4).map(k => `${k}\\s*\\.\\s*${t.answer_key[k]}`).join('\\s+');
    const regex = new RegExp(ansSub, 'i');
    const m = ansDump.match(regex);
    if (m) {
      // Look backwards up to 300 characters to find the test number and section header
      const pre = ansDump.substring(Math.max(0, m.index - 300), m.index);
      
      // Find sections
      const sections = ['Kavramları Kavra', 'Öğrendiğini Kanıtla', 'Becerini Sergile', 'Becerini Değerlendir'];
      let foundSection = '';
      let lastSecIdx = -1;
      for (const s of sections) {
        const idx = pre.lastIndexOf(s);
        if (idx > lastSecIdx) {
          lastSecIdx = idx;
          foundSection = s;
        }
      }

      // Find test number in pre after lastSecIdx
      const afterSec = lastSecIdx >= 0 ? pre.substring(lastSecIdx) : pre;
      const numMatches = [...afterSec.matchAll(/\b(0[1-9]|[1-9][0-9]?)\b/g)];
      const testNum = numMatches.length > 0 ? numMatches[numMatches.length - 1][1] : '';

      console.log(`[${t.id}] (${t.name}) Qs: ${t.question_count} -> Section: "${foundSection}", Num: "${testNum}"`);
      matchedCount++;
    } else {
      console.log(`[${t.id}] (${t.name}) Qs: ${t.question_count} -> NOT FOUND IN ANS DUMP`);
    }
  }
  console.log(`Matched ${matchedCount} / ${mcTests.length}`);
}

matchAll();

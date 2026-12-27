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

// 1. Load catalog from clean_catalog logic
const testCatalog = {
  // We can fill specific title overrides or cleanups
};

const fascicles = [
  { no: 1, start: 4, end: 142 },
  { no: 2, start: 146, end: 239 },
  { no: 3, start: 243, end: 335 },
  { no: 4, start: 339, end: 430 },
  { no: 5, start: 435, end: 495 },
  { no: 6, start: 499, end: 527 }
];

function cleanTitle(str) {
  if (!str) return '';
  str = str.replace(/\b\d+\s*[\.\)][\s\S]*$/, '');
  str = str.replace(/\s+\d+\s*$/, '');
  str = str.replace(/\s+/g, ' ').trim();
  str = str.replace(/^[\.\,\-\:\;]+/, '').trim();
  return str;
}

for (const fas of fascicles) {
  for (let p = fas.start; p <= fas.end; p++) {
    const text = pages[p - 1] || '';
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    for (let i = 0; i < Math.min(6, lines.length); i++) {
      const line = lines[i];
      const m = line.match(/(?:(\d{1,2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{1,2}))?/i);
      if (m) {
        let type = m[2].trim();
        if (/Kavramları\s+Kavra/i.test(type)) type = 'Kavramları Kavra';
        if (/Öğrendiğini\s+Kanıtla/i.test(type)) type = 'Öğrendiğini Kanıtla';
        if (/Becerini\s+Sergile/i.test(type)) type = 'Becerini Sergile';
        if (/Becerini\s+Değerlendir/i.test(type)) type = 'Becerini Değerlendir';

        let numStr = (m[1] || m[3] || '').padStart(2, '0');
        if (numStr === '00') numStr = '';
        if (!numStr) {
          const numM = line.match(/\b(0[1-9]|[1-9][0-9]?)\b/);
          if (numM) numStr = numM[1].padStart(2, '0');
        }

        let after = line.replace(m[0], '');
        let title = cleanTitle(after);

        if (!title && lines[i+1] && !lines[i+1].match(/^\d+\./)) {
          title = cleanTitle(lines[i+1]);
        }
        if (!title && i > 0 && !lines[i-1].match(/^\d+\./)) {
          title = cleanTitle(lines[i-1]);
        }

        if (numStr) {
          const key = `${fas.no}_${type}_${numStr}`;
          if (!testCatalog[key] || (title && title.length < testCatalog[key].title.length && title.length > 3)) {
            testCatalog[key] = { fas: fas.no, page: p, type, num: numStr, title };
          } else if (testCatalog[key] && !testCatalog[key].title && title) {
            testCatalog[key].title = title;
          }
        }
      }
    }
  }
}

// Special fixes for catalog titles
if (testCatalog['5_Kavramları Kavra_03']) testCatalog['5_Kavramları Kavra_03'].title = '5N1K';
if (testCatalog['5_Becerini Sergile_02']) testCatalog['5_Becerini Sergile_02'].title = '5N1K - Metinde Karakter';

async function resolveAll() {
  const { data: dbTests } = await supabase
    .from('tracked_book_tests')
    .select('id, name, topic_id, question_count, answer_key')
    .eq('book_id', 'tb_hiperzeka_5_turkce_cilt3')
    .order('id');

  const mcTests = dbTests.filter(t => !t.id.includes('open'));
  mcTests.sort((a,b) => {
    const fA = parseInt(a.topic_id.replace('top_cilt3_fas_', ''));
    const fB = parseInt(b.topic_id.replace('top_cilt3_fas_', ''));
    if (fA !== fB) return fA - fB;
    const tA = parseInt(a.id.match(/_t(\d+)_/)?.[1] || 0);
    const tB = parseInt(b.id.match(/_t(\d+)_/)?.[1] || 0);
    return tA - tB;
  });

  const fasAnswerPages = {
    1: [143, 144, 145],
    2: [240, 241],
    3: [336, 337],
    4: [431, 432, 433],
    5: [496, 497],
    6: [528, 529]
  };

  const results = [];

  for (const t of mcTests) {
    const fasNo = parseInt(t.topic_id.replace('top_cilt3_fas_', ''));
    const ansPNums = fasAnswerPages[fasNo] || [];
    const ansText = ansPNums.map(p => pages[p - 1] || '').join('\n');

    const qKeys = Object.keys(t.answer_key).sort((a,b) => parseInt(a) - parseInt(b));
    const targetSeq = qKeys.slice(0, 3).map(k => `${k}\\s*\\.\\s*${t.answer_key[k]}`).join('\\s+');
    const regex = new RegExp(targetSeq, 'i');

    const m = ansText.match(regex);
    if (!m) {
      console.error(`COULD NOT MATCH ${t.id}`);
      continue;
    }

    // Determine section and test number from preceding text in ansText
    const pre = ansText.substring(0, m.index);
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

    // Now find the test number between lastSecIdx and m.index
    const between = pre.substring(Math.max(0, lastSecIdx));
    // Numbers appearing as standalone test numbers
    const numMatches = [...between.matchAll(/\b(0[1-9]|[1-9][0-9]?)\b/g)];
    let testNum = '';
    if (numMatches.length > 0) {
      testNum = numMatches[numMatches.length - 1][1].padStart(2, '0');
    }

    // Look up in testCatalog
    const catKey = `${fasNo}_${foundSection}_${testNum}`;
    const catEntry = testCatalog[catKey];
    let topicTitle = catEntry?.title || '';

    let newName = '';
    if (foundSection && testNum) {
      if (topicTitle) {
        newName = `${fasNo}. Fasikül - ${foundSection} ${testNum}: ${topicTitle}`;
      } else {
        newName = `${fasNo}. Fasikül - ${foundSection} ${testNum}`;
      }
    } else {
      newName = t.name;
    }

    results.push({
      id: t.id,
      oldName: t.name,
      newName,
      fasNo,
      section: foundSection,
      num: testNum,
      topicTitle,
      qCount: t.question_count
    });
  }

  console.log(`Resolved ${results.length} tests.`);
  // Group by fasNo and display
  for (let f = 1; f <= 6; f++) {
    const fRes = results.filter(r => r.fasNo === f);
    console.log(`\n=================== FASİKÜL ${f} (${fRes.length} tests) ===================`);
    fRes.forEach(r => {
      console.log(`[${r.id}] -> "${r.newName}" (Q: ${r.qCount})`);
    });
  }
}

resolveAll();

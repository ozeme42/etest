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

// 1. Build a catalog of all tests from book pages:
// Map: `${fasNo}_${type}_${num}` -> topic title
const testCatalog = {};

const fascicles = [
  { no: 1, start: 4, end: 142 },
  { no: 2, start: 146, end: 239 },
  { no: 3, start: 243, end: 335 },
  { no: 4, start: 339, end: 430 },
  { no: 5, start: 435, end: 495 },
  { no: 6, start: 499, end: 527 }
];

for (const fas of fascicles) {
  for (let p = fas.start; p <= fas.end; p++) {
    const text = pages[p - 1] || '';
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    for (let i = 0; i < Math.min(8, lines.length); i++) {
      const line = lines[i];
      // Match patterns like "01 Kavramları Kavra Çok Anlamlılık" or "Kavramları Kavra 01 Çok Anlamlılık"
      const m = line.match(/(?:(\d{1,2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{1,2}))?/i);
      if (m) {
        let type = m[2].trim();
        // Normalize type
        if (/Kavramları\s+Kavra/i.test(type)) type = 'Kavramları Kavra';
        if (/Öğrendiğini\s+Kanıtla/i.test(type)) type = 'Öğrendiğini Kanıtla';
        if (/Becerini\s+Sergile/i.test(type)) type = 'Becerini Sergile';
        if (/Becerini\s+Değerlendir/i.test(type)) type = 'Becerini Değerlendir';

        let numStr = (m[1] || m[3] || '').padStart(2, '0');
        if (numStr === '00') numStr = '';

        // If numStr is empty, try to find a number nearby
        if (!numStr) {
          const numM = line.match(/\b(0[1-9]|[1-9][0-9]?)\b/);
          if (numM) numStr = numM[1].padStart(2, '0');
        }

        // Title is the rest of the line or next line
        let title = line.replace(m[0], '').replace(/\b\d{1,2}\b/, '').trim();
        if (!title && lines[i+1] && !lines[i+1].startsWith('1.') && !lines[i+1].startsWith('0')) {
          title = lines[i+1];
        }
        title = title.split(/\s+1\.\s+/)[0].trim();
        title = title.replace(/\s+/g, ' ');

        if (numStr) {
          const key = `${fas.no}_${type}_${numStr}`;
          if (!testCatalog[key] || title.length > testCatalog[key].title.length) {
            testCatalog[key] = { page: p, type, num: numStr, title };
          }
        }
      }
    }
  }
}

console.log('Book Page Test Catalog count:', Object.keys(testCatalog).length);
for (const [k, v] of Object.entries(testCatalog)) {
  console.log(`[${k}] P.${v.page} => ${v.type} ${v.num}: ${v.title}`);
}

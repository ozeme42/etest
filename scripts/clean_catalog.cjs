const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const fascicles = [
  { no: 1, start: 4, end: 142 },
  { no: 2, start: 146, end: 239 },
  { no: 3, start: 243, end: 335 },
  { no: 4, start: 339, end: 430 },
  { no: 5, start: 435, end: 495 },
  { no: 6, start: 499, end: 527 }
];

const testCatalog = {};

function cleanTitle(str) {
  if (!str) return '';
  // Remove question start e.g. "1." or "1 )" or "1. Aşağıdaki..."
  str = str.replace(/\b\d+\s*[\.\)][\s\S]*$/, '');
  // Remove trailing numbers or single chars
  str = str.replace(/\s+\d+\s*$/, '');
  // Replace multiple spaces
  str = str.replace(/\s+/g, ' ').trim();
  // If it starts with punctuation, remove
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

        let after = line.replace(m[0], '');
        let title = cleanTitle(after);

        // If title is empty, check line before or line after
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

console.log('Clean Catalog Entries:', Object.keys(testCatalog).length);
for (const [k, v] of Object.entries(testCatalog)) {
  console.log(`[${k}] (P.${v.page}) => ${v.type} ${v.num}: "${v.title}"`);
}

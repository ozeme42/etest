const fs = require('fs');
const raw = fs.readFileSync('C:/Users/mahmut/.gemini/antigravity/brain/602e7fcd-8fa0-4825-8afe-e3d07dddec13/scratch/cilt3_mat_search.js', 'latin1');

function parsePages(content) {
  const start = content.indexOf('var textForPages = [');
  const end = content.lastIndexOf('];');
  let pages = [];
  let inStr = false, escaped = false, cur = '';
  let i = start + 'var textForPages = ['.length;
  while (i <= end) {
    const c = content[i];
    if (escaped) {
      if (c === 'n') cur += '\n';
      else if (c === 't') cur += '\t';
      else if (c === 'r') cur += '\r';
      else cur += c;
      escaped = false; i++; continue;
    }
    if (c === '\\') { escaped = true; i++; continue; }
    if (c === '"') {
      if (inStr) { pages.push(cur); cur = ''; inStr = false; }
      else { inStr = true; }
      i++; continue;
    }
    if (inStr) cur += c;
    i++;
  }
  return pages;
}

const pages = parsePages(raw);
function clean(s) {
  try { return Buffer.from(s, 'latin1').toString('utf8'); } catch(e) { return s; }
}

// Let's examine Fasikül 1 answer pages: 92, 93, 94, 95, 96
// In the answer pages, each answer is preceded by its number (e.g. "01", "02", "03" ... "70")
// Let's check how the numbers appear in the answer pages
const p92 = clean(pages[91]);
console.log('--- Page 92 Raw Lines ---');
const lines = p92.split('\n').filter(l => l.trim().length > 0);
lines.slice(0, 30).forEach((l, idx) => {
  console.log(`L${idx + 1}: ${l}`);
});

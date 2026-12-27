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

// Inspect Fasikül 3 & 4 & 5 & 6 answer pages
console.log('=== F3 Answer Page 271 snippet ===');
console.log(clean(pages[270]).substring(0, 500));
console.log('=== F4 Answer Page 363 snippet ===');
console.log(clean(pages[362]).substring(0, 500));
console.log('=== F5 Answer Page 415 snippet ===');
console.log(clean(pages[414]).substring(0, 500));
console.log('=== F6 Answer Page 511 snippet ===');
console.log(clean(pages[510]).substring(0, 500));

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

// In each fasikül, let's see how the answer text is stored
// Let's test Fasikül 1 answer pages [92, 93, 94, 95, 96]
const f1Ans = [92, 93, 94, 95, 96].map(p => clean(pages[p - 1])).join('\n');

// Let's find positions of " 01 ", " 02 ", ... " 70 "
const tokens = [];
for (let i = 1; i <= 70; i++) {
  const numStr = i < 10 ? `0${i}` : `${i}`;
  const regex = new RegExp(`(?:^|\\s)(${numStr})(?:\\s|$)`, 'g');
  let m;
  while ((m = regex.exec(f1Ans)) !== null) {
    tokens.push({ num: i, index: m.index });
  }
}

console.log('Total number tokens found in F1 answers:', tokens.length);
// Sort tokens by index
tokens.sort((a,b) => a.index - b.index);
console.log('First 20 tokens:', tokens.slice(0, 20));

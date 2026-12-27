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

const mcPages = [
  { fasNo: 1, pNum: 97, name: '1. Fasikül' },
  { fasNo: 2, pNum: 209, name: '2. Fasikül' },
  { fasNo: 3, pNum: 273, name: '3. Fasikül' },
  { fasNo: 4, pNum: 369, name: '4. Fasikül' },
  { fasNo: 5, pNum: 417, name: '5. Fasikül' },
  { fasNo: 6, pNum: 513, name: '6. Fasikül' }
];

mcPages.forEach(item => {
  const c = clean(pages[item.pNum - 1]);
  fs.writeFileSync(`scripts/mc_page_fas${item.fasNo}.txt`, c, 'utf8');
  console.log(`Saved scripts/mc_page_fas${item.fasNo}.txt, length: ${c.length}`);
});

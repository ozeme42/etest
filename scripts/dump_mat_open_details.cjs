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
  try {
    return Buffer.from(s, 'latin1').toString('utf8');
  } catch(e) {
    return s;
  }
}

const fasikuls = [
  { no: 1, name: '1. Fasikül: Geometrik Şekiller', openPages: [92, 93, 94, 95, 96] },
  { no: 2, name: '2. Fasikül: Sayılar ve İşlemler', openPages: [204, 205, 206, 207, 208] },
  { no: 3, name: '3. Fasikül: Geometrik Nicelikler', openPages: [267, 268, 269, 270, 271, 272] },
  { no: 4, name: '4. Fasikül: Kesirler', openPages: [363, 364, 365, 366, 367, 368] },
  { no: 5, name: '5. Fasikül: İstatistiksel Araştırma Süreci', openPages: [415, 416] },
  { no: 6, name: '6. Fasikül: İşlemlerle Cebirsel Düşünme', openPages: [511, 512] }
];

let fullDump = '';
fasikuls.forEach(f => {
  fullDump += `\n######################################################################\n`;
  fullDump += `### ${f.name}\n`;
  fullDump += `######################################################################\n`;
  f.openPages.forEach(pNum => {
    fullDump += `\n--- PAGE ${pNum} ---\n`;
    fullDump += clean(pages[pNum - 1] || '');
  });
});

fs.writeFileSync('scripts/mat_open_answers_full.txt', fullDump, 'utf8');
console.log('Saved scripts/mat_open_answers_full.txt, total characters:', fullDump.length);

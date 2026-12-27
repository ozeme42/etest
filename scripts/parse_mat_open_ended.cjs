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

// In each fasikül, let's find all pages with "Şimdi Uygula" or "Doğru Yorumla" or "Yaşama Uyarla"
const fasikuls = [
  { no: 1, name: '1. Fasikül: Geometrik Şekiller', start: 4, end: 97, ansPages: [92, 93, 94, 95, 96] },
  { no: 2, name: '2. Fasikül: Sayılar ve İşlemler', start: 100, end: 209, ansPages: [204, 205, 206, 207, 208] },
  { no: 3, name: '3. Fasikül: Geometrik Nicelikler', start: 212, end: 273, ansPages: [271, 272] },
  { no: 4, name: '4. Fasikül: Kesirler', start: 276, end: 369, ansPages: [363, 364, 365, 366, 367, 368] },
  { no: 5, name: '5. Fasikül: İstatistiksel Araştırma Süreci', start: 372, end: 417, ansPages: [415, 416] },
  { no: 6, name: '6. Fasikül: İşlemlerle Cebirsel Düşünme', start: 420, end: 513, ansPages: [511, 512] }
];

fasikuls.forEach(fas => {
  const uygulaList = [];
  const yorumlaList = [];
  for (let p = fas.start; p < fas.ansPages[0]; p++) {
    const text = clean(pages[p - 1] || '');
    const uMatches = text.matchAll(/Şimdi\s*Uygula\s*(\d+)/gi);
    for (const m of uMatches) {
      uygulaList.push({ no: parseInt(m[1], 10), page: p });
    }
    const yMatches = text.matchAll(/Doğru\s*Yorumla\s*(\d+)/gi);
    for (const m of yMatches) {
      yorumlaList.push({ no: parseInt(m[1], 10), page: p });
    }
  }

  // Deduplicate
  const uniqueUygula = Array.from(new Set(uygulaList.map(u => u.no))).sort((a,b) => a-b);
  const uniqueYorumla = Array.from(new Set(yorumlaList.map(y => y.no))).sort((a,b) => a-b);

  console.log(`\n=== FASİKÜL ${fas.no}: ${fas.name} ===`);
  console.log(`Şimdi Uygula count: ${uniqueUygula.length} (Min: ${uniqueUygula[0]}, Max: ${uniqueUygula[uniqueUygula.length - 1]})`);
  console.log(`Doğru Yorumla count: ${uniqueYorumla.length} (Min: ${uniqueYorumla[0]}, Max: ${uniqueYorumla[uniqueYorumla.length - 1]})`);
});

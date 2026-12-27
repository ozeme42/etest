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

const fasikuls = [
  { no: 1, name: '1. Fasikül: Geometrik Şekiller', start: 4, ansStart: 92 },
  { no: 2, name: '2. Fasikül: Sayılar ve İşlemler', start: 100, ansStart: 204 },
  { no: 3, name: '3. Fasikül: Geometrik Nicelikler', start: 212, ansStart: 271 },
  { no: 4, name: '4. Fasikül: Kesirler', start: 276, ansStart: 363 },
  { no: 5, name: '5. Fasikül: İstatistiksel Araştırma Süreci', start: 372, ansStart: 415 },
  { no: 6, name: '6. Fasikül: İşlemlerle Cebirsel Düşünme', start: 420, ansStart: 511 }
];

fasikuls.forEach(fas => {
  const qMap = {};
  for (let p = fas.start; p < fas.ansStart; p++) {
    const pText = clean(pages[p - 1] || '');
    const matches = [...pText.matchAll(/Şimdi\s*Uygula\s*(\d+)\s+([\s\S]*?)(?=(?:Şimdi\s*Uygula|Önce\s*Anla|Mantığı\s*Algıla|Doğru\s*Yorumla|Kavramları\s*Kavra|Öğrendiğini\s*Kanıtla|Becerini\s*Sergile|Hiper\s*Bilgi|\d+\s*$))/gi)];
    for (const m of matches) {
      const num = parseInt(m[1], 10);
      const qText = m[2].replace(/\s+/g, ' ').trim();
      if (!qMap[num] || qMap[num].text.length < qText.length) {
        qMap[num] = { page: p, text: qText.substring(0, 300) };
      }
    }
  }
  console.log(`Fasikül ${fas.no} extracted ${Object.keys(qMap).length} Şimdi Uygula questions.`);
});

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

// 1. Extract all question texts across the 6 fasiküls
const fasikuls = [
  { no: 1, name: '1. Fasikül: Geometrik Şekiller', start: 4, ansStart: 92, topicId: 'top_mat_cilt3_fas_1' },
  { no: 2, name: '2. Fasikül: Sayılar ve İşlemler', start: 100, ansStart: 204, topicId: 'top_mat_cilt3_fas_2' },
  { no: 3, name: '3. Fasikül: Geometrik Nicelikler', start: 212, ansStart: 271, topicId: 'top_mat_cilt3_fas_3' },
  { no: 4, name: '4. Fasikül: Kesirler', start: 276, ansStart: 363, topicId: 'top_mat_cilt3_fas_4' },
  { no: 5, name: '5. Fasikül: İstatistiksel Araştırma Süreci', start: 372, ansStart: 415, topicId: 'top_mat_cilt3_fas_5' },
  { no: 6, name: '6. Fasikül: İşlemlerle Cebirsel Düşünme', start: 420, ansStart: 511, topicId: 'top_mat_cilt3_fas_6' }
];

const allFasQuestions = {};

fasikuls.forEach(fas => {
  allFasQuestions[fas.no] = {
    uygula: {},
    yorumla: {},
    yasama: {},
    bagla: {}
  };

  for (let p = fas.start; p < fas.ansStart; p++) {
    const pText = clean(pages[p - 1] || '');

    // Şimdi Uygula
    const uMatches = [...pText.matchAll(/Şimdi\s*Uygula\s*(\d+)\s+([\s\S]*?)(?=(?:Şimdi\s*Uygula|Önce\s*Anla|Mantığı\s*Algıla|Doğru\s*Yorumla|Kavramları\s*Kavra|Öğrendiğini\s*Kanıtla|Becerini\s*Sergile|Hiper\s*Bilgi|\d+\s*$))/gi)];
    for (const m of uMatches) {
      const num = parseInt(m[1], 10);
      const text = m[2].replace(/\s+/g, ' ').trim();
      if (!allFasQuestions[fas.no].uygula[num] || allFasQuestions[fas.no].uygula[num].text.length < text.length) {
        allFasQuestions[fas.no].uygula[num] = { page: p, text: text.substring(0, 350) };
      }
    }

    // Doğru Yorumla
    const dyMatches = [...pText.matchAll(/Doğru\s*Yorumla\s*(\d+)\s+([\s\S]*?)(?=(?:Şimdi\s*Uygula|Önce\s*Anla|Mantığı\s*Algıla|Doğru\s*Yorumla|Kavramları\s*Kavra|Öğrendiğini\s*Kanıtla|Becerini\s*Sergile|Hiper\s*Bilgi|\d+\s*$))/gi)];
    for (const m of dyMatches) {
      const num = parseInt(m[1], 10);
      const text = m[2].replace(/\s+/g, ' ').trim();
      if (!allFasQuestions[fas.no].yorumla[num] || allFasQuestions[fas.no].yorumla[num].text.length < text.length) {
        allFasQuestions[fas.no].yorumla[num] = { page: p, text: text.substring(0, 350) };
      }
    }
  }

  console.log(`Fas ${fas.no} parsed: ${Object.keys(allFasQuestions[fas.no].uygula).length} uygula, ${Object.keys(allFasQuestions[fas.no].yorumla).length} yorumla`);
});

fs.writeFileSync('scripts/parsed_all_mat_questions.json', JSON.stringify(allFasQuestions, null, 2), 'utf8');
console.log('Saved scripts/parsed_all_mat_questions.json');

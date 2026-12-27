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

// In Fasikül 1, answer pages are 92 to 96
const f1AnsText = [92, 93, 94, 95, 96].map(p => clean(pages[p - 1])).join('\n--- PAGE ---\n');

// Let's test how to extract question texts from question pages 5 to 80
const f1Questions = {};
for (let p = 5; p <= 80; p++) {
  const pText = clean(pages[p - 1] || '');
  // Match "Şimdi Uygula \d+" followed by text until next section
  const matches = [...pText.matchAll(/Şimdi\s*Uygula\s*(\d+)\s+([\s\S]*?)(?=(?:Şimdi\s*Uygula|Önce\s*Anla|Mantığı\s*Algıla|Doğru\s*Yorumla|Kavramları\s*Kavra|Öğrendiğini\s*Kanıtla|Hiper\s*Bilgi|\d+\s*$))/gi)];
  for (const m of matches) {
    const num = parseInt(m[1], 10);
    const qText = m[2].replace(/\s+/g, ' ').trim();
    if (!f1Questions[num] || f1Questions[num].length < qText.length) {
      f1Questions[num] = { page: p, text: qText.substring(0, 300) };
    }
  }
}

console.log('Total F1 questions extracted:', Object.keys(f1Questions).length);
for (let i = 1; i <= 15; i++) {
  console.log(`Q${i} (p.${f1Questions[i]?.page}):`, f1Questions[i]?.text);
}

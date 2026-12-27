const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const fasikuls = [
  { no: 1, name: '1. Fasikül: Söz Varlığımız & Cümlede Anlam', pageNums: [143, 144, 145] },
  { no: 2, name: '2. Fasikül: Deyimler & Metin Türleri & Dil Yapıları', pageNums: [240, 241] },
  { no: 3, name: '3. Fasikül: Söz Sanatları & Metinde Anlam & Noktalama', pageNums: [336, 337] },
  { no: 4, name: '4. Fasikül: Atasözleri & Paragraf & Yazım Kuralları', pageNums: [431, 432, 433] },
  { no: 5, name: '5. Fasikül: Metinde Soru-Cevap & 5N1K & Zamirler', pageNums: [496, 497] },
  { no: 6, name: '6. Fasikül: Nezaket İfadeleri & Metin Tamamlama', pageNums: [528, 529] }
];

for (const fas of fasikuls) {
  console.log(`\n========================================`);
  console.log(`FASİKÜL ${fas.no}: ${fas.name}`);
  console.log(`========================================`);

  // Combine pages
  const text = fas.pageNums.map(p => pages[p - 1] || '').join('\n');
  const simpleAnsRegex = /(?:(\b0[1-9]|\b[1-9][0-9])\s+)?(1\.[A-D](?:\s+\d+\.[A-D]+)+)/g;

  let m;
  let localIdx = 1;

  while ((m = simpleAnsRegex.exec(text)) !== null) {
    const numLabel = m[1] ? m[1] : `${localIdx}`;
    const ansStr = m[2];
    const qCount = [...ansStr.matchAll(/(\d+)\.([A-D])/g)].length;

    if (qCount >= 3) {
      // Find the most recent section header before m.index
      const preText = text.substring(0, m.index);
      const headers = ['Kavramları Kavra', 'Öğrendiğini Kanıtla', 'Becerini Sergile', 'Becerini Değerlendir', 'Doğru Yorumla', 'Yaşama Uyarla'];
      let lastHeader = 'Bilinmeyen';
      let lastHeaderPos = -1;
      for (const h of headers) {
        const pos = preText.lastIndexOf(h);
        if (pos > lastHeaderPos) {
          lastHeaderPos = pos;
          lastHeader = h;
        }
      }

      console.log(`F${fas.no} Test ${localIdx.toString().padStart(2, '0')}: [num: ${numLabel}] Section: "${lastHeader}" | Qs: ${qCount} | ans sample: ${ansStr.slice(0, 30)}...`);
      localIdx++;
    }
  }
}

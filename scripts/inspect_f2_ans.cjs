const fs = require('fs');
const full = fs.readFileSync('scripts/mat_open_answers_full.txt', 'utf8');

const f2 = full.split('### 2. Fasikül: Sayılar ve İşlemler')[1].split('### 3. Fasikül: Geometrik Nicelikler')[0];
console.log('F2 length:', f2.length);

const f2Pages = f2.split(/--- PAGE \d+ ---/);
f2Pages.slice(1).forEach((p, idx) => {
  console.log(`\n================ F2 PAGE ${204 + idx} (Length: ${p.length}) ================`);
  console.log(p.substring(0, 1000));
});

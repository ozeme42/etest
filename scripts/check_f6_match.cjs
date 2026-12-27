const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const f6Tests = [
  { page: 503, name: 'Kavramları Kavra 01: Nezaket İfadeleri' },
  { page: 507, name: 'Kavramları Kavra 02: Söz Varlığı (Pekiştirmeler - İkilemeler)' },
  { page: 509, name: 'Öğrendiğini Kanıtla 01: Söz Varlığımız' },
  { page: 513, name: 'Becerini Sergile 01: Söz Varlığımız' },
  { page: 517, name: 'Kavramları Kavra 03: Metnin Yapısı' },
  { page: 519, name: 'Öğrendiğini Kanıtla 02: Metnin Yapısı' },
  { page: 523, name: 'Becerini Sergile 02: Metnin Yapısı' },
  { page: 525, name: 'Becerini Değerlendir 01: Tema Değerlendirme' }
];

console.log('Comparing F6 tests...');
f6Tests.forEach((t, i) => {
  // Let's count questions between t.page and next test page
  const nextPage = (f6Tests[i+1] ? f6Tests[i+1].page : 527);
  let allText = '';
  for (let p = t.page; p < nextPage; p++) {
    allText += ' ' + (pages[p-1] || '');
  }
  const qMatches = [...allText.matchAll(/\b([1-9]|1[0-9]|2[0-9])\.\s+[A-ZÇĞİÖŞÜ“"']/g)];
  console.log(`Test ${i+1}: ${t.name} (pages ${t.page}-${nextPage-1}) -> found Qs:`, qMatches.map(m => m[1]).join(', '));
});

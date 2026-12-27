const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

// Let's inspect Fasikül 1 (pages 1 to 145)
// Find lines where Kavramları Kavra, Öğrendiğini Kanıtla, Becerini Sergile, Becerini Değerlendir appear as section headers
const found = [];

for (let i = 0; i < 145; i++) {
  const p = pages[i];
  const pNum = i + 1;
  
  // Check for test header pattern
  // Matches e.g. "01 Kavramları Kavra" or "Kavramları Kavra"
  // Let's look at the text
  const match = p.match(/(?:(\d{2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{2}))?/i);
  if (match) {
    // Let's see what topic title is nearby
    const lines = p.split('\n').map(l => l.trim()).filter(Boolean);
    found.push({
      page: pNum,
      matched: match[0].replace(/\s+/g, ' '),
      firstLines: lines.slice(0, 4).join(' | ')
    });
  }
}

console.log(`Found ${found.length} test mentions on pages 1-145:`);
found.forEach(f => console.log(`P.${f.page}: [${f.matched}] => ${f.firstLines}`));

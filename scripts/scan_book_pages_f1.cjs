const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

// Let's inspect pages from page 4 to page 140 (Fasikül 1)
// Let's search for lines that start a test:
// In HiperZeka Max:
// "01 Kavramları Kavra" or "Kavramları Kavra 01" or "Öğrendiğini Kanıtla" or "Becerini Sergile" or "Becerini Değerlendir"

const testsFound = [];

for (let pIdx = 4; pIdx < 140; pIdx++) {
  const pText = pages[pIdx];
  const pNum = pIdx + 1;
  const lines = pText.split('\n').map(l => l.trim()).filter(Boolean);
  
  // Look for any line that contains Kavramları Kavra, Öğrendiğini Kanıtla, Becerini Sergile, Becerini Değerlendir
  for (let lIdx = 0; lIdx < Math.min(10, lines.length); lIdx++) {
    const line = lines[lIdx];
    if (/(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)/i.test(line)) {
      // Let's get surrounding lines to find the test number and the topic title
      testsFound.push({
        page: pNum,
        line: line.replace(/\s+/g, ' '),
        surrounding: lines.slice(0, 6).map(l => l.replace(/\s+/g, ' '))
      });
      break;
    }
  }
}

console.log(`Found ${testsFound.length} test pages in Fasikül 1:`);
testsFound.forEach(t => {
  console.log(`Page ${t.page}: [${t.line}]`);
  console.log(`   Headers: ${t.surrounding.join(' | ')}`);
});

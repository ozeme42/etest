const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const ansPages = [142, 143, 144, 239, 240, 241, 335, 336, 337, 430, 431, 432, 433, 495, 496, 497, 527, 528, 529];

const allHeaders = [];

for (let pIdx = 0; pIdx < pages.length; pIdx++) {
  const pNum = pIdx + 1;
  // Skip TOC and Answer pages
  if (pNum <= 3 || ansPages.includes(pNum)) continue;

  const text = pages[pIdx];
  // Match header lines
  // Usually at top of page or contains Kavramları Kavra, Öğrendiğini Kanıtla, Becerini Sergile, Becerini Değerlendir
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  
  for (let lIdx = 0; lIdx < Math.min(10, lines.length); lIdx++) {
    const l = lines[lIdx];
    const m = l.match(/(?:(\d{1,2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{1,2}))?/i);
    if (m) {
      allHeaders.push({
        page: pNum,
        lineIdx: lIdx,
        line: l.replace(/\s+/g, ' '),
        surrounding: lines.slice(0, 6).map(s => s.replace(/\s+/g, ' ')).join(' | ')
      });
      break;
    }
  }
}

console.log(`Total headers found: ${allHeaders.length}`);
allHeaders.slice(0, 30).forEach(h => console.log(`P.${h.page}: ${h.line}`));

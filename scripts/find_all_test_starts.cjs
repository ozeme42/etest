const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const testStarts = [];

for (let pIdx = 0; pIdx < pages.length; pIdx++) {
  const text = pages[pIdx];
  const pNum = pIdx + 1;

  // We are looking for test headers where question 1 appears:
  // e.g. "1." or "1 )"
  // And has Kavramları Kavra, Öğrendiğini Kanıtla, Becerini Sergile, Becerini Değerlendir
  const hasQ1 = /(?:^|\s)1\.\s+[A-ZÇĞİÖŞÜ“"']/m.test(text);
  
  const headerMatch = text.match(/(?:(\d{1,2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{1,2}))?/i);
  
  if (headerMatch && hasQ1) {
    // Let's find what text follows or surrounds the header
    const matchIndex = headerMatch.index;
    const slice = text.substring(Math.max(0, matchIndex - 50), Math.min(text.length, matchIndex + 200));
    testStarts.push({
      page: pNum,
      header: headerMatch[0].replace(/\s+/g, ' '),
      type: headerMatch[2],
      num: headerMatch[1] || headerMatch[3] || '',
      slice: slice.replace(/\s+/g, ' ')
    });
  }
}

console.log(`Found ${testStarts.length} test starts with Q1 across all pages:`);
testStarts.forEach((t, i) => {
  console.log(`${i+1}. Page ${t.page}: [${t.header}] => ${t.slice}`);
});

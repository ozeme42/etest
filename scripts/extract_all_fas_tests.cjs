const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const ansPages = [142, 143, 144, 239, 240, 241, 335, 336, 337, 430, 431, 432, 433, 495, 496, 497, 527, 528, 529];

// Let's scan all pages and detect every test
// A test page usually has a header like:
// "[Num] Kavramları Kavra [Topic]" or "Kavramları Kavra [Num] [Topic]"
// or "Öğrendiğini Kanıtla [Num] [Topic]"
// or "Becerini Sergile [Num] [Topic]"
// or "Becerini Değerlendir [Num] [Topic]"

const fascicles = [
  { no: 1, start: 4, end: 142 },
  { no: 2, start: 146, end: 239 },
  { no: 3, start: 243, end: 335 },
  { no: 4, start: 339, end: 430 },
  { no: 5, start: 435, end: 495 },
  { no: 6, start: 499, end: 527 }
];

for (const fas of fascicles) {
  console.log(`\n======================================================`);
  console.log(`FASİKÜL ${fas.no} (pages ${fas.start} to ${fas.end})`);
  console.log(`======================================================`);

  const testsInFas = [];
  let currentTestKey = '';

  for (let p = fas.start; p <= fas.end; p++) {
    const text = pages[p - 1] || '';
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    for (let i = 0; i < Math.min(6, lines.length); i++) {
      const line = lines[i];
      const m = line.match(/(?:(\d{1,2})\s+)?(Kavramları\s+Kavra|Öğrendiğini\s+Kanıtla|Becerini\s+Sergile|Becerini\s+Değerlendir)(?:\s+(\d{1,2}))?/i);
      if (m) {
        const type = m[2];
        const num = m[1] || m[3] || '';
        const key = `${type}_${num}`;
        
        // If this is a new test key or if question 1 is on this page
        const hasQ1 = /(?:^|\s)1\.\s+[A-ZÇĞİÖŞÜ“"']/m.test(text);

        if (key !== currentTestKey || hasQ1) {
          // Extract topic title from line
          // Remove the matched part and trim
          let title = line.replace(m[0], '').trim();
          // If title is empty, check next line
          if (!title && lines[i+1] && !lines[i+1].startsWith('1.')) {
            title = lines[i+1];
          }

          // Clean title (remove question text if it started on same line)
          title = title.split(/\s+1\.\s+/)[0].trim();

          testsInFas.push({
            page: p,
            type,
            num,
            title,
            fullHeader: `${type} ${num}: ${title}`.trim()
          });
          currentTestKey = key;
        }
        break;
      }
    }
  }

  console.log(`Found ${testsInFas.length} tests in Fasikül ${fas.no}:`);
  testsInFas.forEach((t, idx) => {
    console.log(`  ${idx + 1}. [Page ${t.page}] ${t.fullHeader}`);
  });
}

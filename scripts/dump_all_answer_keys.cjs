const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const ansPages = [
  { fas: 1, pages: [143, 144, 145] },
  { fas: 2, pages: [240, 241] },
  { fas: 3, pages: [336, 337] },
  { fas: 4, pages: [431, 432, 433] },
  { fas: 5, pages: [496, 497] },
  { fas: 6, pages: [528, 529] }
];

ansPages.forEach(f => {
  console.log(`\n========================================`);
  console.log(`FASİKÜL ${f.fas} ANSWER KEY PAGES: ${f.pages.join(', ')}`);
  console.log(`========================================`);
  f.pages.forEach(pNum => {
    console.log(`--- Page ${pNum} ---`);
    console.log(pages[pNum - 1]);
  });
});

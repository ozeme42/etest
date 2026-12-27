const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

const fasAnswerPages = {
  1: [143, 144, 145],
  2: [240, 241],
  3: [336, 337],
  4: [431, 432, 433],
  5: [496, 497],
  6: [528, 529]
};

// For each fascicle, let's dump the text with markers
for (let f = 1; f <= 6; f++) {
  console.log(`\n========================================`);
  console.log(`FASİKÜL ${f}`);
  console.log(`========================================`);
  const text = fasAnswerPages[f].map(p => pages[p - 1] || '').join('\n');
  console.log(text);
}

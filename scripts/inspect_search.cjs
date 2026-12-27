const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

for (let p = 138; p <= 147; p++) {
  console.log(`=== Page ${p} ===`);
  const text = pages[p - 1] || '';
  console.log(text.slice(0, 300).replace(/\s+/g, ' '));
}

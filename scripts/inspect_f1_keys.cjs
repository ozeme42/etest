const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

// Let's inspect answer key pages 143, 144, 145 for Fasikül 1
console.log('=== Fasikül 1 Answer Key Pages ===');
[142, 143, 144].forEach(idx => {
  console.log(`--- Page ${idx + 1} ---`);
  console.log(pages[idx]);
});

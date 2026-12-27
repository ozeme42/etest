const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

console.log('--- PAGE 144 ---');
console.log(pages[143]);
console.log('--- PAGE 145 ---');
console.log(pages[144]);

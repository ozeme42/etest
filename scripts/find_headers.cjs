const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

console.log('Searching for test headers in pages...');

// Let's inspect pages 5 to 50
for (let i = 4; i < 40; i++) {
  const p = pages[i];
  // check for Kavramları Kavra or Öğrendiğini Kanıtla or Becerini Sergile or Becerini Değerlendir
  const lines = p.split('\n').map(l => l.trim()).filter(Boolean);
  const matched = lines.filter(l => 
    /Kavramları\s+Kavra/i.test(l) || 
    /Öğrendiğini\s+Kanıtla/i.test(l) || 
    /Becerini\s+Sergile/i.test(l) || 
    /Becerini\s+Değerlendir/i.test(l) ||
    /Doğru\s+Yorumla/i.test(l)
  );
  if (matched.length > 0) {
    console.log(`Page ${i + 1}:`, matched.join(' --- '));
    // Also print surrounding lines
    console.log('   All top lines:', lines.slice(0, 5).join(' // '));
  }
}

const vm = require('vm');
const fs = require('fs');
const code = fs.readFileSync('scripts/search_config.js', 'utf8');
const sandbox = {};
vm.runInNewContext(code, sandbox);
const pages = sandbox.textForPages;

function printFasAns(fasNo, pNums) {
  console.log(`\n================== FASİKÜL ${fasNo} ANSWERS ==================`);
  pNums.forEach(p => {
    console.log(`--- Page ${p} ---`);
    const lines = pages[p-1].split('\n');
    lines.forEach((l, idx) => {
      // Print lines with 1.[A-D] or section headers
      if (/(Kavramları|Öğrendiğini|Becerini|1\.[A-D])/i.test(l)) {
        console.log(`L${idx}: ${l.replace(/\s+/g, ' ')}`);
      }
    });
  });
}

printFasAns(2, [240, 241]);
printFasAns(3, [336, 337]);
printFasAns(4, [431, 432, 433]);
printFasAns(5, [496, 497]);
printFasAns(6, [528, 529]);

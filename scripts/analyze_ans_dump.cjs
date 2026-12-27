const fs = require('fs');

const text = fs.readFileSync('scripts/mat_open_answers_full.txt', 'utf8');

// Let's see how each fasikül is structured
const fasBlocks = text.split(/######################################################################\n### /);

console.log('Total fasikül blocks:', fasBlocks.length - 1);

for (let i = 1; i < fasBlocks.length; i++) {
  const block = fasBlocks[i];
  const name = block.split('\n')[0];
  console.log(`\nBlock ${i}: ${name} (Length: ${block.length})`);
  // Count how many "Şimdi Uygula" or numbered answers appear
  const numbers = block.match(/\b0?[1-9]\d?\b/g) || [];
  console.log(`Numbers found: ${numbers.length}`);
}

const fs = require('fs');

function parsePageText(text) {
  // Let's find sections: Kavramları Kavra, Öğrendiğini Kanıtla, Becerini Sergile
  const sections = [];
  const sMatches = [...text.matchAll(/(Kavramları\s*Kavra|Öğrendiğini\s*Kanıtla|Becerini\s*Sergile)/gi)];
  
  for (let i = 0; i < sMatches.length; i++) {
    const cur = sMatches[i];
    const next = sMatches[i + 1];
    const sectionName = cur[1].replace(/\s+/g, ' ').trim();
    const sectionBody = text.slice(cur.index + cur[0].length, next ? next.index : text.length);
    sections.push({ name: sectionName, body: sectionBody });
  }

  return sections;
}

for (let f = 2; f <= 6; f++) {
  const text = fs.readFileSync(`scripts/mc_page_fas${f}.txt`, 'utf8');
  console.log(`\n================ FASİKÜL ${f} ================`);
  const sections = parsePageText(text);
  sections.forEach(s => {
    // Find all tests in this section
    const testMatches = [...s.body.matchAll(/(\d{1,2})\s+((?:\d+\.[A-D]\s*)+)/gi)];
    console.log(`Section: ${s.name} (${testMatches.length} tests found)`);
    testMatches.forEach(tm => {
      const qCount = (tm[2].match(/\d+\.[A-D]/gi) || []).length;
      console.log(`  Test ${tm[1]}: ${qCount} questions`);
    });
  });
}

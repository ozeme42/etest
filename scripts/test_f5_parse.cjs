const fs = require('fs');

const fFull = fs.readFileSync('scripts/mat_open_answers_full.txt', 'utf8');

function extractAnswersFromPage(pageText) {
  // Replace multiple spaces and newlines
  const lines = pageText.split('\n');
  return lines;
}

// Let's test on Fasikül 5 (since it's only 2 pages: 415 and 416)
const f5Text = fFull.split('### 5. Fasikül: İstatistiksel Araştırma Süreci')[1].split('### 6. Fasikül')[0];
console.log('F5 Text:\n', f5Text);

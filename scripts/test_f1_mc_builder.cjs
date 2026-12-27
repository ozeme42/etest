const fs = require('fs');

// Helper to parse answer string like "1.C 2.D 3.B 4.D 5.B 6.A 7.C 8.B 9.C 10.C 11.A 12.B"
function parseAnswerString(str) {
  const answers = {};
  const regex = /(\d+)\s*\.\s*([A-D])/gi;
  let m;
  while ((m = regex.exec(str)) !== null) {
    answers[m[1]] = m[2].toUpperCase();
  }
  return answers;
}

// Let's verify Fasikül 1 from the user's uploaded image exactly:
const f1KavramlariKavra = [
  { no: '01', ans: '1.C 2.D 3.B 4.D 5.B 6.A 7.C 8.B 9.C 10.C 11.A 12.B' },
  { no: '02', ans: '1.D 2.C 3.C 4.B 5.C 6.D 7.D 8.C 9.A 10.D 11.C 12.A' },
  { no: '03', ans: '1.C 2.A 3.B 4.D 5.C 6.C 7.D 8.A 9.C 10.C 11.D 12.C' },
  { no: '04', ans: '1.D 2.B 3.C 4.B 5.C 6.B 7.A 8.B 9.C 10.C 11.C 12.B' },
  { no: '05', ans: '1.D 2.C 3.B 4.A 5.C 6.B 7.A 8.D 9.D 10.C 11.C 12.A' },
  { no: '06', ans: '1.C 2.C 3.A 4.B 5.D 6.D 7.C 8.C 9.B 10.C 11.A 12.C' },
  { no: '07', ans: '1.A 2.B 3.D 4.C 5.A 6.D 7.B 8.C 9.B 10.A 11.B' }
];

const f1Ogren = [
  { no: '01', ans: '1.D 2.B 3.D 4.B 5.D 6.C 7.C 8.D 9.B 10.A 11.A 12.D' },
  { no: '02', ans: '1.D 2.C 3.D 4.D 5.C 6.A 7.B 8.A 9.D 10.A' },
  { no: '03', ans: '1.D 2.C 3.C 4.B 5.A 6.A 7.C 8.D 9.B 10.C 11.A' },
  { no: '04', ans: '1.D 2.A 3.A 4.A 5.B 6.A 7.B 8.D 9.C' },
  { no: '05', ans: '1.D 2.A 3.C 4.D 5.A 6.B 7.D 8.B 9.B 10.D' },
  { no: '06', ans: '1.C 2.A 3.A 4.C 5.B 6.C 7.D 8.A 9.C 10.A' },
  { no: '07', ans: '1.D 2.D 3.A 4.A 5.C 6.B 7.A 8.D 9.C 10.C' }
];

const f1Beceri = [
  { no: '01', ans: '1.B 2.A 3.A 4.C' },
  { no: '02', ans: '1.D 2.B 3.A 4.D' },
  { no: '03', ans: '1.C 2.A 3.A 4.B' },
  { no: '04', ans: '1.A 2.C 3.B 4.C 5.D 6.B' }
];

console.log('Fasikül 1 Tests Check:');
[...f1KavramlariKavra, ...f1Ogren, ...f1Beceri].forEach(t => {
  const parsed = parseAnswerString(t.ans);
  console.log(`Test ${t.no} (${Object.keys(parsed).length} Qs):`, Object.keys(parsed).map(k => `${k}.${parsed[k]}`).join(' '));
});

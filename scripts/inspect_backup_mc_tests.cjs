const fs = require('fs');

const backup = JSON.parse(fs.readFileSync('backup.json', 'utf8'));
const tests = (backup[0].backup_data.tracked_book_tests || []).filter(t => t.book_id === 'tb_hiperzeka_5_mat_cilt3');
const mcTests = tests.filter(t => !t.id.includes('open') && !t.id.includes('oe'));

console.log('Total MC tests in backup:', mcTests.length);
mcTests.forEach((t, idx) => {
  console.log(`${idx + 1}. [${t.topic_id}] ${t.name} -> ${t.question_count} Qs | Keys: ${Object.keys(t.answer_key || {}).length}`);
});

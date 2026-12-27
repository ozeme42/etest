const fs = require('fs');
const backup = JSON.parse(fs.readFileSync('backup.json', 'utf8'));
const data = backup[0].backup_data;
const book = (data.tracked_books || []).find(b => b.id === 'tb_hiperzeka_5_mat_cilt3');
console.log('Book title:', book.title);
console.log('Subjects:', JSON.stringify(book.subjects, null, 2));

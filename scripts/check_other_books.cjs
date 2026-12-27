const { createClient } = require('@supabase/supabase-js');
const url = 'https://bstcisckpnmwmcggmtfi.supabase.co';
const key = 'sb_publishable_7Cl0FqN78pFePi0J-rf1wA_maOE4sJ9';
const supabase = createClient(url, key);

async function checkOtherBooks() {
  const books = ['tb_hiperzeka_5_fen_max', 'tb_hiperzeka_5_matematik', 'tb_hiperzeka_5_sosyal'];
  for (const bId of books) {
    const { data: tests } = await supabase
      .from('tracked_book_tests')
      .select('name')
      .eq('book_id', bId)
      .limit(6);
    console.log(`\n=== Book: ${bId} ===`);
    tests?.forEach(t => console.log('  ', t.name));
  }
}
checkOtherBooks();

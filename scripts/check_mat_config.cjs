const https = require('https');

https.get('https://www.uzmankariyer.com/hiperzeka/uploads/ebooks/2026/max/5/5_max_mat/mobile/javascript/config.js', {
  headers: { 'User-Agent': 'Mozilla/5.0' }
}, res => {
  let js = '';
  res.on('data', c => js += c);
  res.on('end', () => {
    console.log('config.js length:', js.length);
    const totalPageCount = js.match(/totalPageCount\s*=\s*(\d+)/i);
    const bookTitle = js.match(/bookTitle\s*=\s*["']([^"']+)["']/i);
    console.log('totalPageCount:', totalPageCount ? totalPageCount[1] : null);
    console.log('bookTitle:', bookTitle ? bookTitle[1] : null);
  });
}).on('error', err => console.error(err));

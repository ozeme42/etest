const https = require('https');

https.get('https://www.uzmankariyer.com/hiperzeka/uploads/ebooks/2026/max/5/5_max_mat/mobile/javascript/search_config.js', {
  headers: { 'User-Agent': 'Mozilla/5.0' }
}, res => {
  console.log('Status:', res.statusCode);
  let js = '';
  res.on('data', c => js += c);
  res.on('end', () => {
    console.log('search_config.js length:', js.length);
    console.log(js.substring(0, 300));
  });
}).on('error', err => console.error(err));

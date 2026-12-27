const https = require('https');

https.get('https://www.uzmankariyer.com/hiperzeka/uploads/ebooks/2026/max/5/5_max_mat/mobile/index.html', {
  headers: { 'User-Agent': 'Mozilla/5.0' }
}, res => {
  console.log('Status:', res.statusCode);
  let html = '';
  res.on('data', c => html += c);
  res.on('end', () => {
    console.log('HTML length:', html.length);
    const scripts = html.match(/<script[^>]+src=["']([^"']+)["']/gi) || [];
    console.log('Scripts:', scripts);
  });
}).on('error', err => console.error(err));

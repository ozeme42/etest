const fs = require('fs');
const raw = fs.readFileSync('C:/Users/mahmut/.gemini/antigravity/brain/602e7fcd-8fa0-4825-8afe-e3d07dddec13/scratch/cilt3_mat_search.js', 'latin1');

function parsePages(content) {
  const start = content.indexOf('var textForPages = [');
  const end = content.lastIndexOf('];');
  let pages = [];
  let inStr = false, escaped = false, cur = '';
  let i = start + 'var textForPages = ['.length;
  while (i <= end) {
    const c = content[i];
    if (escaped) {
      if (c === 'n') cur += '\n';
      else if (c === 't') cur += '\t';
      else if (c === 'r') cur += '\r';
      else cur += c;
      escaped = false; i++; continue;
    }
    if (c === '\\') { escaped = true; i++; continue; }
    if (c === '"') {
      if (inStr) { pages.push(cur); cur = ''; inStr = false; }
      else { inStr = true; }
      i++; continue;
    }
    if (inStr) cur += c;
    i++;
  }
  return pages;
}

const pages = parsePages(raw);
function clean(s) {
  try {
    return Buffer.from(s, 'latin1').toString('utf8');
  } catch(e) {
    return s;
  }
}

// Print snippet of open pages
const openPageList = [92, 93, 94, 95, 96, 204, 205, 206, 207, 208, 267, 268, 269, 270, 271, 272, 363, 364, 365, 366, 367, 368, 415, 416, 511, 512];
openPageList.forEach(pNum => {
  const pText = clean(pages[pNum - 1] || '');
  console.log(`\n=================== PAGE ${pNum} (Length: ${pText.length}) ===================`);
  console.log(pText.substring(0, 500));
});

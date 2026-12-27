import json, os, glob

ocr_dir = r'C:\Users\mahmut\.gemini\antigravity\brain\602e7fcd-8fa0-4825-8afe-e3d07dddec13\scratch\fen_ocr'
out_dir = r'C:\Users\mahmut\.gemini\antigravity\brain\602e7fcd-8fa0-4825-8afe-e3d07dddec13\scratch\fen_reconstructed'
os.makedirs(out_dir, exist_ok=True)

def reconstruct_column(lines):
    rows = []
    lines_sorted = sorted(lines, key=lambda l: (l['min_y'], l['min_x']))
    used = set()
    for i, l in enumerate(lines_sorted):
        if i in used: continue
        row = [l]
        used.add(i)
        for j in range(i + 1, len(lines_sorted)):
            if j in used: continue
            if abs(lines_sorted[j]['min_y'] - l['min_y']) < 12:
                row.append(lines_sorted[j])
                used.add(j)
        row.sort(key=lambda x: x['min_x'])
        rows.append('   '.join([x['text'] for x in row]))
    return rows

files = sorted(glob.glob(os.path.join(ocr_dir, '*.json')))
for f in files:
    base = os.path.basename(f).replace('.json', '')
    with open(f, encoding='utf-8') as fp:
        d = json.load(fp)
    left_rows = reconstruct_column(d['left'])
    right_rows = reconstruct_column(d['right'])
    
    out_txt = os.path.join(out_dir, f'{base}.txt')
    with open(out_txt, 'w', encoding='utf-8') as out_fp:
        out_fp.write(f'=== {base} LEFT COLUMN ===\n')
        out_fp.write('\n'.join(left_rows))
        out_fp.write(f'\n\n=== {base} RIGHT COLUMN ===\n')
        out_fp.write('\n'.join(right_rows))
        out_fp.write('\n')

print(f'Successfully reconstructed {len(files)} answer pages!')

import asyncio, os, json, re
import winocr
from PIL import Image

ans_dir = r'C:\Users\mahmut\.gemini\antigravity\brain\602e7fcd-8fa0-4825-8afe-e3d07dddec13\scratch\fen_answers'
out_dir = r'C:\Users\mahmut\.gemini\antigravity\brain\602e7fcd-8fa0-4825-8afe-e3d07dddec13\scratch\fen_ocr'
os.makedirs(out_dir, exist_ok=True)

async def ocr_page(filename):
    path = os.path.join(ans_dir, filename)
    img = Image.open(path)
    res = await winocr.recognize_pil(img, lang='tr')
    
    # Store words and lines with bounding rects
    lines_data = []
    for l in res.lines:
        xs = [w.bounding_rect.x for w in l.words]
        ys = [w.bounding_rect.y for w in l.words]
        ws = [w.bounding_rect.width for w in l.words]
        hs = [w.bounding_rect.height for w in l.words]
        min_x = min(xs) if xs else 0
        min_y = min(ys) if ys else 0
        max_x = max([xs[i] + ws[i] for i in range(len(xs))]) if xs else 0
        max_y = max([ys[i] + hs[i] for i in range(len(ys))]) if ys else 0
        lines_data.append({
            'text': l.text.strip(),
            'min_x': min_x,
            'min_y': min_y,
            'max_x': max_x,
            'max_y': max_y
        })
    
    # Sort into 2 main columns: left (x < 680) and right (x >= 680)
    left = sorted([l for l in lines_data if l['min_x'] < 680], key=lambda x: x['min_y'])
    right = sorted([l for l in lines_data if l['min_x'] >= 680], key=lambda x: x['min_y'])
    
    out_file = os.path.join(out_dir, filename.replace('.webp', '.json'))
    with open(out_file, 'w', encoding='utf-8') as f:
        json.dump({'filename': filename, 'left': left, 'right': right}, f, ensure_ascii=False, indent=2)
    print(f'Processed {filename}: {len(left)} left lines, {len(right)} right lines')

async def main():
    files = [
        # F1
        'ans_61.webp', 'ans_62.webp', 'ans_63.webp',
        # F2
        'ans_140.webp', 'ans_141.webp', 'ans_142.webp', 'ans_143.webp', 'ans_144.webp',
        # F3
        'ans_218.webp', 'ans_219.webp', 'ans_220.webp', 'ans_221.webp', 'ans_222.webp',
        # F4
        'ans_284.webp', 'ans_285.webp', 'ans_286.webp',
        # F5
        'ans_380.webp', 'ans_381.webp', 'ans_382.webp', 'ans_383.webp', 'ans_384.webp',
        # F6
        'ans_430.webp', 'ans_431.webp', 'ans_432.webp',
        # F7
        'ans_463.webp', 'ans_464.webp'
    ]
    for f in files:
        await ocr_page(f)

asyncio.run(main())

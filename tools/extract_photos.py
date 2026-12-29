"""從活動日誌（docx / pdf）抽出照片，並產生帶編號的縮圖總覽供挑選。

用法：.venv/Scripts/python -I tools/extract_photos.py <日誌檔> <輸出資料夾>
輸出資料夾請放在 repo 外：日誌含有電話、Email 與學生姓名。
"""
import hashlib
import io
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

MIN_SIDE = 250  # 小於此尺寸的多半是圖示或印章


def images(path):
    if path.suffix.lower() == '.docx':
        with zipfile.ZipFile(path) as z:
            for name in sorted(n for n in z.namelist() if n.startswith('word/media/')):
                yield name.rsplit('/', 1)[1], z.read(name)
    elif path.suffix.lower() == '.pdf':
        import pymupdf
        with pymupdf.open(path) as doc:
            seen = set()
            for page in doc:
                for info in page.get_images(full=True):
                    if info[0] not in seen:
                        seen.add(info[0])
                        yield f'p{page.number + 1}-x{info[0]}', doc.extract_image(info[0])['image']
    else:
        sys.exit(f'不支援的格式：{path.suffix}')


def main(source, out):
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        sys.exit(f'輸出資料夾不是空的：{out}')
    hashes, thumbs = set(), []
    for origin, data in images(source):
        digest = hashlib.sha256(data).digest()
        if digest in hashes:
            continue
        hashes.add(digest)
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB')
        except Exception as e:
            print(f'略過 {origin}：{e}')
            continue
        if min(im.size) < MIN_SIDE:
            print(f'略過 {origin}：尺寸太小 {im.size}')
            continue
        n = len(thumbs) + 1
        im.save(out / f'{n:02}.png', compress_level=1)
        print(f'{n:02} {origin} {im.width}x{im.height}')
        im.thumbnail((380, 300))
        thumbs.append(im)
    if not thumbs:
        sys.exit('找不到照片')
    cols = 4
    for start in range(0, len(thumbs), 16):
        part = thumbs[start:start + 16]
        sheet = Image.new('RGB', (cols * 400, -(-len(part) // cols) * 340), 'white')
        draw = ImageDraw.Draw(sheet)
        for i, im in enumerate(part):
            x, y = i % cols * 400 + 10, i // cols * 340
            draw.text((x, y + 4), f'{start + i + 1:02}', fill='red', font_size=26)
            sheet.paste(im, (x, y + 36))
        sheet.save(out / f'sheet{start // 16 + 1}.jpg', quality=85)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(Path(sys.argv[1]), Path(sys.argv[2]))

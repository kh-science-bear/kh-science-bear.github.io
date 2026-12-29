"""把一筆活動紀錄與照片寫入網站。

用法：.venv/Scripts/python -I tools/add_record.py <record.json> [--dry-run]

record.json（UTF-8）：
{"source": "<Drive 檔案 ID>", "slug": "dingjin",
 "record": {"year":114,"district":"三民區","school":"鼎金國中","title":"…","teachers":"張喦升",
            "date":"114 年 12 月 19 日","count":147,"url":"",
            "log":{"place":"…","target":"…","science":["…"],"link":"…","activity":["…"],"feedback":["…"],"reflection":["…"]}},
 "photos": ["C:/…/03.png", {"path": "C:/…/06.png", "ratio": [4, 3]}]}
log 的各項都可省略，值為文字或文字清單。
"update": true 可更新既有紀錄：record 只需 year、district、school 與要改的欄位；已有照片時省略 photos。
"noPhotos": true 可先寫入沒有照片的紀錄，之後再用 update 補照片。
ratio 選填：老師在文件中把照片拉變形時，用來還原成原始長寬比。
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'js/data.js'
PHOTOS = ROOT / 'assets/records'
IMPORTED = ROOT / 'tools/imported.json'
TYPES = {'year': int, 'district': str, 'school': str, 'title': str, 'teachers': str, 'date': str, 'count': int, 'url': str}
LOG = ('place', 'target', 'science', 'link', 'activity', 'feedback', 'reflection')
ident = lambda r: tuple(r.get(k) for k in ('year', 'district', 'school'))


def site_data(text):
    js = "globalThis.window={};eval(require('fs').readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(window.siteData))"
    return json.loads(subprocess.run(['node', '-e', js], input=text.encode(), stdout=subprocess.PIPE, check=True).stdout)


def problems(r, data, slug, photos, old, no_photos):
    if set(r) - {'log', 'photos'} != set(TYPES):
        return [f'欄位應為 {list(TYPES)}，log 可省略']
    bad = [f'{k} 型別錯誤' for k, t in TYPES.items() if type(r[k]) is not t]
    if bad:
        return bad
    bad = [f'{k} 不可空白' for k in ('school', 'title', 'teachers', 'date') if not r[k].strip()]
    if r['district'] not in data['districts']:
        bad.append(f"行政區不存在：{r['district']}")
    if r['count'] <= 0:
        bad.append('count 應大於 0')
    if re.search(r'老師|主任|組長|校長', r['teachers']):
        bad.append('teachers 只填姓名，網站會自動加「老師」')
    if not re.match(r'\d{3} 年 \d{1,2} 月 \d{1,2} 日', r['date']):
        bad.append('date 格式應如「114 年 12 月 9 日至 11 日」')
    if r['url'] and not r['url'].startswith('https://'):
        bad.append('url 應為 https:// 開頭或留空')
    if re.search(r'09\d{2}-?\d{3}-?\d{3}|[\w.]+@[\w.]+', json.dumps(r, ensure_ascii=False)):
        bad.append('內容含電話或 Email')
    for k, v in r.get('log', {}).items():
        if k not in LOG or not v or not all(isinstance(s, str) and s.strip() for s in (v if isinstance(v, list) else [v])):
            bad.append(f'log.{k} 欄位或內容不正確')
    if not old and any(ident(x) == ident(r) for x in data['records']):
        bad.append(f"{r['year']} 年度 {r['school']} 已有紀錄")
    if not re.fullmatch(r'[a-z0-9-]+', slug):
        bad.append('slug 只能用小寫英文、數字、連字號')
    if old and old.get('photos') and photos:
        bad.append('此紀錄已有照片，請省略 photos')
    if not (old and old.get('photos')) and not (no_photos and not photos) and not 2 <= len(photos) <= 3:
        bad.append('照片應為 2～3 張')
    return bad + [f"找不到照片：{p['path']}" for p in photos if not Path(p['path']).is_file()]


def main(path, dry):
    job = json.loads(Path(path).read_text(encoding='utf-8'))
    r, slug, photos = job['record'], job['slug'], [p if isinstance(p, dict) else {'path': p} for p in job.get('photos', [])]
    raw = DATA.read_bytes().decode('utf-8')
    nl = '\r\n' if '\r\n' in raw else '\n'
    before = site_data(raw)
    imported = json.loads(IMPORTED.read_text(encoding='utf-8')) if IMPORTED.exists() else {}
    # 只存雜湊，避免把含個資的雲端檔案 ID 公開
    key = hashlib.sha256(job['source'].encode()).hexdigest()[:16]
    old = None
    if job.get('update'):
        old = next((x for x in before['records'] if ident(x) == ident(r)), None)
        if not old:
            sys.exit(f'未寫入：找不到要更新的紀錄 {ident(r)}')
        r = {**old, **r}
    bad = problems(r, before, slug, photos, old, job.get('noPhotos'))
    if key in imported and not old:
        bad.append(f'此日誌已匯入：{imported[key]}')
    names = [f"assets/records/{r.get('year')}-{slug}-{i}.webp" for i in range(1, len(photos) + 1)]
    bad += [f'照片檔名已存在：{n}' for n in names if (ROOT / n).exists()]
    if bad:
        sys.exit('未寫入：\n- ' + '\n- '.join(bad))

    q = lambda v: str(v) if isinstance(v, int) else "'" + v.replace('\\', '\\\\').replace("'", "\\'").replace('\n', ' ') + "'"
    names = names or (old or {}).get('photos', [])
    if names:
        r = {**r, 'photos': names}
    qv = lambda v: '[' + ', '.join(map(q, v)) + ']' if isinstance(v, list) else q(v)
    log = ''.join(f'{nl}       {k}:{qv(r["log"][k])},' for k in LOG if k in r.get('log', {}))
    line = '    {' + ', '.join(f'{k}:{q(r[k])}' for k in TYPES) + (f",{nl}     photos:[{', '.join(map(q, names))}]" if names else '') + (f',{nl}     log:{{{log}}}' if log else '') + '},' + nl
    if old:
        head = re.escape(f"    {{year:{r['year']}, district:'{r['district']}', school:'{r['school']}',")
        text, n = re.subn(rf'(?ms)^{head}.*?(?=^    \{{|^  \],)', lambda m: line, raw)
    else:
        text, n = re.subn(r'(?ms)(^  records: \[\r?\n.*?)(?=^  \],)', lambda m: m[1] + line, raw, count=1)
    if n != 1:
        sys.exit('未寫入：在 data.js 找不到要寫入的位置')
    after = site_data(text)
    expected = [r if x is old else x for x in before['records']] + ([] if old else [r])
    if after != {**before, 'records': expected}:
        sys.exit('未寫入：寫入後的資料與預期不符')
    print(line)
    if dry:
        return
    PHOTOS.mkdir(exist_ok=True)
    for src, name in zip(photos, names):
        im = ImageOps.exif_transpose(Image.open(src['path'])).convert('RGB')
        if 'ratio' in src:
            w, h = src['ratio']
            im = im.resize((im.width, round(im.width * h / w)))
        im.thumbnail((1200, 1200))
        im.save(ROOT / name, quality=80, method=6)  # 不帶 EXIF
        print(name, im.size, (ROOT / name).stat().st_size // 1024, 'KB')
    DATA.write_bytes(text.encode('utf-8'))
    imported[key] = f"{r['year']} {r['school']}"
    IMPORTED.write_text(json.dumps(imported, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--dry-run']
    if len(args) != 1:
        sys.exit(__doc__)
    main(args[0], '--dry-run' in sys.argv)

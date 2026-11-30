"""Validate deliverables and generate a source archive and submission-review ZIP.
Usage: python scripts/package-release.py <release-folder>
Requires pypdf, openpyxl, python-pptx and imageio-ffmpeg.
"""
from pathlib import Path
import re
import shutil
import subprocess
import sys
from zipfile import ZIP_DEFLATED, ZipFile

import imageio_ffmpeg
from openpyxl import load_workbook
from pypdf import PdfReader
from pptx import Presentation

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

root = Path(__file__).resolve().parents[1]
folder = Path(sys.argv[1]).resolve()
work = folder / '02_作品本体'
process = folder / '06_过程材料'
offline = work / '离线工作台'
process.mkdir(parents=True, exist_ok=True)
offline.mkdir(parents=True, exist_ok=True)
shutil.copyfile(root / 'dist/index.html', offline / 'index.html')
shutil.copyfile(root / 'README.md', offline / 'README.md')
shutil.copyfile(root / 'docs/交付与答辩检查单.md', process / '交付与答辩检查单.md')

for path, needle in [(folder/'01_作品说明.pdf', '作品说明表'), (folder/'04_分工与贡献表.pdf', '分工与贡献表'),
                     (work/'设计文档.pdf', '离线架构'), (process/'交付与答辩检查单.pdf', '答辩排练')]:
    pdf = PdfReader(path)
    text = ''.join(page.extract_text() or '' for page in pdf.pages)
    assert needle in ''.join(text.split()), (path.name, text[:400])
    print(f'{path.name}: {len(pdf.pages)} page(s)')

wb = load_workbook(folder / '03_AI使用日志.xlsx', read_only=True, data_only=True)
assert len(wb.sheetnames) == 3 and wb.worksheets[0].max_row == 9
assert '量词混淆' in wb.worksheets[0]['B2'].value
assert 'FOURIER DEBUG' in wb.worksheets[1]['C7'].value
wb.close()
prs = Presentation(folder / '05_答辩PPT.pptx')
assert len(prs.slides) == 6
print('XLSX: 8 documented corrections; PPTX: 6 editable outline slides')

video = work/'演示视频.mp4'
assert video.is_file() and video.stat().st_size > 100_000, 'Expected completed MP4'
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
info = subprocess.run([ffmpeg, '-hide_banner', '-i', str(video)], capture_output=True).stderr.decode('utf-8', errors='replace')
match = re.search(r'Duration: (\d+):(\d+):(\d+(?:\.\d+)?)', info)
assert match and '1920x1080' in info and 'Video: h264' in info, info
h, m, s = map(float, match.groups())
duration = h*3600 + m*60 + s
assert 180 <= duration <= 300, duration
subprocess.run([ffmpeg, '-v', 'error', '-xerror', '-i', str(video), '-f', 'null', '-'], check=True)
print(f'MP4: {duration:.2f}s, H.264, 1920x1080, full decode OK')

licenses = []
for name in ('react', 'react-dom', 'scheduler', 'katex', 'lucide-react'):
    found = sorted((root/'node_modules'/name).glob('LICENSE*'))
    assert found, f'License missing: {name}'
    licenses.extend((name, path) for path in found if path.is_file())
    fonts = root/'node_modules'/name/'LICENSE-fonts'
    if fonts.is_file() and (name,fonts) not in licenses:
        licenses.append((name,fonts))

for where in [offline / 'THIRD_PARTY_LICENSES.txt']:
    notices = ['MathDesk · bundled dependency notices']
    notices.extend(f'\n----- {name} / {path.name} -----\n{path.read_text(encoding="utf-8", errors="replace")}' for name,path in licenses)
    where.write_text('\n'.join(notices), encoding='utf-8')

with ZipFile(work/'源码.zip', 'w', ZIP_DEFLATED) as z:
    for name in ('README.md','package.json','package-lock.json','index.html','tsconfig.json','vite.config.ts','.gitignore'):
        z.write(root/name, name)
    for dirname in ('src','docs','scripts'):
        for path in sorted((root/dirname).rglob('*')):
            if path.is_file() and '__pycache__' not in path.parts and path.suffix != '.pyc':
                z.write(path, path.relative_to(root).as_posix())
    for name,path in licenses:
        z.write(path, f'LICENSES/{name}/{path.name}')
with ZipFile(work/'源码.zip') as z:
    assert z.testzip() is None and 'README.md' in z.namelist() and 'src/App.tsx' in z.namelist()

out = folder.with_suffix('.zip')
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for path in sorted(folder.rglob('*')):
        if path.is_file():
            z.write(path, path.relative_to(folder.parent).as_posix())
with ZipFile(out) as z:
    assert z.testzip() is None
    assert any(n.endswith('/离线工作台/index.html') for n in z.namelist())
    print(f'ZIP: {len(z.namelist())} files; integrity OK')
print(out)

"""Generate release PDFs, an editable outline PPTX, and real development logs.
Requires: playwright, markdown, python-pptx, openpyxl (plus Chromium).
Usage: python scripts/release-docs.py <release-folder>
"""
from html import escape
from pathlib import Path
import sys

import markdown
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches, Pt

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

ROOT = Path(__file__).resolve().parents[1]
INK, TEAL, PAPER, MUTED, LINE = '17324D', '147D7E', 'F3F6F6', '526676', 'D7E0E2'
TITLE = 'MathDesk｜高等数学学习与验证工作台'
TASK = 'https://app.chengzijiaoyujishu.com/api/html/ymxyD3DAEr'
PROMPT_BETA = 'Now follow the plan and make a beta version first'
INTRO = ('MathDesk 将高等数学十二章知识导航、交互数学实验、练习题库和错题／AI 纠错本整合到同一离线工作台。'
         '学习者可检索公式与适用条件，调节参数观察反例，并保存原始回答、纠正过程与教材依据。'
         '实验图区分数值观察和严格结论；记录仅保存在浏览器，可导出备份。')

# Verbatim excerpts from this project's actual dialogue, source edits, and test outputs.
ISSUES = [
    ('重极限：量词混淆', '路径 y=kx 必须包含任意 k',
     '复查 Beta 多元知识卡的条件清单，并与同一案例的路径实验对照：沿 y=0 恒为 0；沿 y=x 恒为 1/2。',
     '否定重极限，只需给出两条极限不同的路径；即使验证了所有直线路径，也不能单独证明重极限存在。依据：《高等数学》多元函数极限定义。',
     PROMPT_BETA, '原文位于 src/data/knowledge.ts 的 multivariable-path；1.0 改为“找两条极限不同的路径即可证伪，例如 k=0 和 k=1”。'),
    ('类型声明', "export type ViewId = 'knowledge' | 'lab' | 'notebook';\nexport type ViewId = 'knowledge' | 'lab' | 'notebook';",
     '首次执行 npm run build，TypeScript 返回 TS2300。',
     '保留一个 ViewId 声明；依据：TypeScript 类型别名不得同作用域重复声明。',
     PROMPT_BETA, "src/types.ts(1,13): error TS2300: Duplicate identifier 'ViewId'.\n删除重复声明后构建通过。"),
    ('Riemann 容差', 'assert.ok(fineError < 0.002, `${id}/${method} n=128 时应充分接近精确值`);',
     'x² 左端点法触发失败；打印各方法误差，x² 左端点约 0.00389608，eˣ 右端点约 0.00672078。',
     '按测试目的设置容差，并保留加密误差下降和小分割已知值断言。依据：《高等数学》定积分近似计算；闭式平方和。',
     PROMPT_BETA, 'AssertionError [ERR_ASSERTION]: square/left n=128 时应充分接近精确值\n统一展示阈值改为 0.01，不改应用结果。'),
    ('极限取点', 'const ratio = (Math.tan(0.01) - Math.sin(0.01)) / 0.01 ** 3;\nclose(ratio, 0.5, 1e-6, …);',
     '有限取点得到 0.5000125005427679；该偏差不是极限值错误。',
     '幂级数展开给出极限 1/2，有限取点仍有高阶误差。将数值取点改为 0.001；依据：《高等数学》Taylor 公式。',
     PROMPT_BETA, '期望 0.5，得到 0.5000125005427679\n缩小步长后通过；数值检查不是证明。'),
    ('浮点零值', "close(fourierPartial(wave, Math.PI, 31), 0, 0, `${wave} 在 π 的正弦级数`);",
     '方波在 π 的断言返回 2.78945297488542e-15；程序中的 π 和 sin 运算不是精确实数算术。',
     '应用数学结论仍为 0；测试改用 1e-12 容差。依据：《高等数学》Fourier 级数与浮点近似。',
     PROMPT_BETA, 'square 在 π 的正弦级数：期望 0，得到 2.78945297488542e-15'),
    ('Fourier 滑块', 'min={-Math.PI} max={Math.PI} step={Math.PI / 100}',
     'Playwright 尝试把滑块设为 π，实际值被截到 3.1101767270539，页面显示为 0.99π。',
     '滑块使用整数刻度 −100 至 100，再映射到 x。依据：周期端点必须用左右极限平均值，而非用邻近点替代。',
     PROMPT_BETA, "FOURIER DEBUG: 3.1101767270539 ['1', '3.110（0.99π）'] ['0.06282152', '3.11017673']\n改整数后端点回归通过。"),
    ('内容转义', "'Rolle：$f(a)=f(b)$ 时 $\\exists\\xi:f\\'(\\xi)=0$，是拉格朗日的特例。'",
     '扩充 72 张知识卡后执行 npm run build，TypeScript 连续报 8 处 TS1125：Hexadecimal digit expected。',
     '普通字符串中的 LaTeX 反斜杠必须写成 \\\\（或改用 String.raw 模板）；\\x 会被当作十六进制转义。依据：JavaScript 字符串转义规则。',
     'now finish the rest with the same style of desgin',
     "src/data/cards/analysis1.ts(371,40): error TS1125: Hexadecimal digit expected.\n逐行保留 String.raw 模板、其余行将单个反斜杠加倍后构建通过。"),
    ('悬停与点击冲突', 'onMouseEnter={() => setOpen(true)} … onClick={() => setOpen((v) => !v)}',
     '浏览器回归中，鼠标停在卡片上点“展开细节”，抽屉闪一下就关闭；aria-expanded 断言失败。',
     '把“悬停预览”与“点击固定”拆成两个状态：open = pinned || hovering。依据：交互状态机设计，悬停与点击不应写同一个布尔量。',
     'now finish the rest with the same style of desgin',
     'AssertionError: Locator expected to have attribute \'false\'\nActual value: true\n拆分 pinned/hovering 后悬停、固定、收起三条路径分别通过。'),
]


def log(path):
    wb = Workbook()
    sh = wb.active
    sh.title = '附录二｜纠错记录'
    sh.append(['序号', 'AI 的错误内容', '我们如何发现', '正确内容及依据'])
    for i, (kind, original, find, correction, _, _) in enumerate(ISSUES, 1):
        sh.append([i, f'【{kind}】\n{original}', find, correction])
    sources = wb.create_sheet('原始证据与使用说明')
    sources.append(['序号', '关键 Prompt', '原始输出／验证证据', '来源与范围'])
    for i, (_, original, _, _, prompt, proof) in enumerate(ISSUES, 1):
        sources.append([i, prompt, f'{original}\n\n{proof}', '本项目 Cyber-Pi 生成及复测；原对话与工具输出摘录'])
    notes = wb.create_sheet('工具声明')
    notes.append(['项目', '说明'])
    for key, val in [('作品', TITLE), ('工具', 'Cyber-Pi 用于代码与文档辅助；Playwright 和 Node 用于回归验证。'),
                     ('实录范围', '记录真实开发过程，不是外部模型测评，也不声称由学生独立发现。'),
                     ('摘录约定', '保留相关原文；省略的无关参数用 … 标注。'),
                     ('本人复核', '提交人须复验并如实注明本人贡献；按教师要求添加实际模型对话。'),
                     ('后续 Prompt', 'now finish the rest with the same style of desgin'),
                     ('后续输出', '在保留 Beta 视觉风格的前提下扩充九章知识与实验，并整理离线交付材料。')]:
        notes.append([key, val])
    for sheet, widths in [(sh, [9, 49, 53, 60]), (sources, [9, 48, 71, 31]), (notes, [22, 102])]:
        sheet.freeze_panes = 'B2'
        sheet.auto_filter.ref = sheet.dimensions
        for col, width in zip('ABCD', widths):
            sheet.column_dimensions[col].width = width
        for cells in sheet.iter_rows():
            head = cells[0].row == 1
            sheet.row_dimensions[cells[0].row].height = (27 if head else 43 if sheet == notes else 105)
            for cell in cells:
                cell.font = Font(name='Microsoft YaHei', size=11, bold=head, color='FFFFFF' if head else INK)
                cell.fill = PatternFill('solid', fgColor=INK if head else ('E8F2F0' if cell.row % 2 == 0 else 'FBFDFC'))
                cell.alignment = Alignment(vertical='center', wrap_text=True)
    wb.save(path)


CSS = f'''@page {{size:A4; margin:17mm 18mm 17mm}}
* {{box-sizing:border-box}} body {{color:#{INK}; font: 11pt/1.65 "Microsoft YaHei",sans-serif;}}
h1,h2,h3 {{font-family:SimSun,serif; line-height:1.25; break-after:avoid;}} h1 {{font-size:24pt; margin:5mm 0;}} h2 {{font-size:16pt; border-bottom:1px solid #{LINE}; padding-bottom:1mm;}}
.kicker {{font-size:10pt; color:#{TEAL}; border-top:4px solid #{INK}; padding-top:3mm;}}
table {{width:100%; border-collapse:collapse; margin:5mm 0; font-size:10pt;}} td, th {{border:1px solid #{LINE}; padding:2.8mm; text-align:left; vertical-align:top;}} th {{background:#{INK}; color:white}} tr {{break-inside:avoid}} td:first-child {{min-width:30mm;}} code,pre {{background:#{PAPER}; overflow-wrap:anywhere;}} pre {{white-space:pre-wrap; padding:3mm;}} .callout {{background:#E8F2F0; border-left:3px solid #{TEAL}; padding:3mm;}}
'''


def table(rows, headings=('填报项', '内容')):
    return '<table><thead><tr>' + ''.join(f'<th>{escape(v)}</th>' for v in headings) + '</tr></thead><tbody>' + ''.join('<tr>'+''.join(f'<td>{escape(v)}</td>' for v in row)+'</tr>' for row in rows) + '</tbody></table>'


def pdfs(folder):
    work = folder / '02_作品本体'
    checks = ROOT / 'docs/交付与答辩检查单.md'
    tech = ROOT / 'docs/正式版设计.md'
    pages = [
        (folder / '01_作品说明.pdf', '01 / 作品说明表', '<h1>作品说明表</h1>'+table([
            ('组号', 'G + 组长学号（待填）'), ('选题编号与名称', 'C4 数学分析学习工作台'), ('作品名称', TITLE),
            ('涉及数学知识点', '极限与连续、导数与微分、中值定理与导数应用、不定积分、定积分、定积分应用、常微分方程、空间解析几何、多元微分、重积分、曲线与曲面积分、无穷级数（十二章 72 张知识卡）'),
            ('组长', '姓名／学号／联系方式：待本人填写'), ('组员及角色', '待本人按教师确认的参赛方式填写'),
            ('使用的 AI 工具', 'Cyber-Pi：代码、排版及材料草案辅助；实际纠错见 03_AI使用日志。'),
            ('作品简介（200 字内）', INTRO), ('其他说明', '浏览器打开 02_作品本体/离线工作台/index.html。核心功能无需联网，无公开部署。'),
            ('任务书来源', TASK)])),
        (folder / '04_分工与贡献表.pdf', '04 / 签署前模板', '<h1>分工与贡献表</h1><p class="callout">空表，不代表组队要求已获豁免。请按教师确认的参赛方式填写，工作量总计 100%，由实际参与者签字。</p>'+table([('　　　　　', '　　　　　　　', '　　　　　', '　　　　　') for _ in range(6)], ('姓名／学号', '实际贡献', '占比', '签名'))+'<p>合计：________　日期：________</p>'),
        (work / '设计文档.pdf', '02 / 作品本体技术文档', markdown.markdown(tech.read_text(encoding='utf-8'), extensions=['tables', 'fenced_code'])),
        (folder / '06_过程材料' / '交付与答辩检查单.pdf', '06 / 本人复核与排练', markdown.markdown(checks.read_text(encoding='utf-8'), extensions=['tables', 'fenced_code'])),
    ]
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        for path, label, body in pages:
            path.parent.mkdir(parents=True, exist_ok=True)
            page.set_content(f'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>{CSS}</style><title>{escape(label)}</title><body><div class="kicker">MathDesk · {escape(label)}</div>{body}</body></html>')
            page.pdf(path=str(path), print_background=True, prefer_css_page_size=True)
        browser.close()


def rgb(value):
    return RGBColor.from_string(value)


def txt(slide, x, y, w, h, text, size, color=INK, font='Microsoft YaHei', bold=False):
    frame = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
    frame.word_wrap = True
    for i, line in enumerate(text.split('\n')):
        para = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        r = para.add_run()
        r.text = line
        r.font.name, r.font.size, r.font.bold, r.font.color.rgb = font, Pt(size), bold, rgb(color)
        para.space_after = Pt(16)


def block(slide, x, y, w, h, color):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(color)
    shape.line.fill.background()


def deck(path):
    pres = Presentation()
    pres.slide_width, pres.slide_height = Inches(13.333), Inches(7.5)
    slides = [
        ('0:00–0:45', '高等数学学习与验证工作台', '从知识点出发，调参数、查条件、记纠错。', '待本人填写：姓名、课程与真实学习痛点。'),
        ('0:45–2:00', '从知识卡到实验', '搜索「可微」 → 选择反例卡 → 打开路径实验。\n比较卡片中的公式、适用条件与易错点。', '待本人讲清：为什么不是只背一个公式？'),
        ('2:00–4:05', '数学要点：路径与重极限', '实机操作：对比 y=0 与 y=x。\n讨论：偏导数、连续、可微分别断言什么？', '留白：本人填写两条路径的独立推导，并准备板书。'),
        ('4:05–5:20', '端点不是邻近点', '切换 Fourier 锯齿波，把观察滑块移到 π。\n指出当前部分和与理论极限各是什么。', '留白：本人写出周期延拓后的左右极限计算。'),
        ('5:20–6:40', 'AI 开发纠错：一次真实复验', '打开 03_AI使用日志，选一条真实失败记录。\n对照原始输出、修复前现象与修复后检查。', '留白：填入本人复验结果，说明发现者和自己的贡献。'),
        ('6:40–8:00', '作品边界与抽查', '离线、本地存储、可导出。\n图像与数值辅助发现，不代替证明。', '准备：换一个极限路径；解释换元因子；说清数值容差。'),
    ]
    for i, (time, name, body, own) in enumerate(slides, 1):
        s = pres.slides.add_slide(pres.slide_layouts[6])
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = rgb(PAPER)
        block(s, 0, 0, 2.25, 7.5, INK)
        txt(s, .25, .45, 1.8, .55, 'MathDesk', 21, 'FFFFFF', 'Georgia')
        txt(s, .25, 1.22, 1.8, .55, 'C4 · 答辩提纲', 13, 'A9D8D4')
        txt(s, .25, 3.08, 1.8, .8, f'{i:02}', 44, 'A9D8D4', 'Georgia')
        txt(s, .25, 6.76, 1.9, .5, time, 12, 'FFFFFF')
        block(s, 2.9, .72, 9.55, .045, TEAL)
        txt(s, 2.85, 1.03, 9.55, 1, name, 34, INK, 'SimSun', True)
        txt(s, 2.85, 2.46, 9.4, 2.25, body, 23)
        block(s, 2.9, 5.15, 9.55, 1.15, 'E8F2F0')
        txt(s, 3.12, 5.38, 9.02, .72, own, 16, MUTED)
    pres.save(path)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    pdfs(folder)
    log(folder / '03_AI使用日志.xlsx')
    deck(folder / '05_答辩PPT.pptx')

"""Record the built offline UI with burned-in Chinese captions (no voice/music).
Requires playwright, Chromium and imageio-ffmpeg.
Usage: python scripts/record-demo.py <offline-index.html> <output.mp4> <scratch-dir>
"""
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

source, output, scratch = (Path(arg).resolve() for arg in sys.argv[1:4])
scratch.mkdir(parents=True, exist_ok=True)
output.parent.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    size = {'width': 1920, 'height': 1080}
    ctx = browser.new_context(viewport=size, record_video_dir=scratch, record_video_size=size,
                              accept_downloads=True, reduced_motion='reduce', offline=True)
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.goto(source.as_uri(), wait_until='load')
    page.wait_for_selector('.knowledge-article')
    page.evaluate('document.fonts.ready')
    page.add_style_tag(content='''#demo-caption {position:fixed;z-index:999;pointer-events:none;left:226px;right:0;bottom:0;
      min-height:90px;background:#17324d;color:white;border-top:4px solid #147d7e;padding:14px 44px;
      font:24px/1.5 "Microsoft YaHei",sans-serif} #demo-caption span{display:block;color:#a9d8d4;font-size:14px}''')

    def mark(msg):
        print(msg, flush=True)

    def caption(section, text, duration):
        mark('caption: ' + section)
        page.evaluate('''([title,text]) => {
          let node = document.querySelector('#demo-caption');
          if(!node) { node = document.createElement('div'); node.id='demo-caption'; document.body.append(node); }
          const label=document.createElement('span'); label.textContent='MathDesk · '+title;
          node.replaceChildren(label, document.createTextNode(text));
        }''', [section, text])
        page.wait_for_timeout(duration * 1000)

    def nav(name):
        page.locator('.side-nav').get_by_role('button', name=re.compile(name)).click()
        page.evaluate('window.scrollTo(0,0)')

    def lab(name):
        page.locator('.lab-tabs').get_by_role('button', name=re.compile(name)).click()
        page.locator('.experiment-header').scroll_into_view_if_needed()

    def graph():
        page.evaluate("window.scrollTo(0,Math.max(0,document.querySelector('.experiment-header').getBoundingClientRect().top+scrollY-30))")

    caption('离线工作台', '从知识卡查条件，到实验观察反例，再把发现过程记进纠错本。整个演示在禁网环境完成。', 14)
    caption('01 / 章节与细节', '章节索引悬停展开小节清单；知识卡停留约 2.4 秒，圆环走完才展开，避免鼠标扫过时页面跳动。', 13)
    page.locator('.chapter-index button').nth(5).hover()
    page.wait_for_timeout(750)
    assert page.locator('.chapter-topics.is-open').count() == 1
    page.mouse.move(1000, 320)
    page.wait_for_timeout(400)
    assert page.locator('.chapter-topics.is-open').count() == 0
    page.get_by_label('搜索概念、定理或易错点').fill('可微')
    caption('01 / 知识导航', '搜索“可微”，不只查标题，也能找到解释、易错点和关联概念中的匹配。', 11)
    page.get_by_role('button', name=re.compile('偏导存在却不可微的路径反例')).click()
    card = page.locator('#card-multivariable-path')
    page.evaluate("window.scrollTo(0,document.querySelector('#card-multivariable-path').getBoundingClientRect().top+scrollY-30)")
    page.emulate_media(reduced_motion='no-preference')
    card.hover()
    page.wait_for_timeout(900)
    assert page.locator('.dwell-ring').count() == 1
    caption('01 / 悬停确认', '按钮里的圆环是停留确认：只有指针持续停在卡片上，预览才会打开。', 3)
    assert card.locator('.detail-drawer.is-open').count() == 1
    page.emulate_media(reduced_motion='reduce')
    caption('01 / 悬停展开细节', '滑出层按原来的正文流展开，下一张卡随动画下移；当前视口不会自动跳动，页尾仍可正常下拉。', 18)
    card.get_by_role('button', name='去实验台').click()
    graph()
    graph()
    kn = page.get_by_label('路径参数 k', exact=True)
    for _ in range(20):
        kn.press('ArrowLeft', delay=35)
    caption('02 / 比较路径', '将直线路径参数 k 调到 0；沿 x 轴趋近原点时，函数值为 0。', 15)
    for _ in range(20):
        kn.press('ArrowRight', delay=35)
    caption('02 / 比较路径', '将 k 改回 1；沿对角线趋近时得到 1/2。两条路径给出不同结果，足以否定重极限。', 16)
    page.get_by_role('button', name='抛物线 y = kx²').click()
    graph()
    caption('02 / 核查结论', '再切换到抛物线。有限条路径可以证伪，但即使结果相同，也不能证明重极限存在。', 14)
    lab('Riemann')
    graph()
    page.get_by_role('button', name='左端点', exact=True).click()
    caption('02 / Riemann 和', '以平方函数为例：先选左端点法，对照图形、数值近似与精确积分。', 14)
    page.get_by_label('等分数 n', exact=True).press('End')
    page.get_by_role('button', name='中点', exact=True).click()
    caption('02 / 近似与精确值', '增加等分数并改用中点法，可以观察误差变化。有限分割上的近似值不是积分定义。', 16)
    lab('Fourier')
    graph()
    page.get_by_role('button', name='锯齿波', exact=True).click()
    page.get_by_label('观察位置 x', exact=True).press('End')
    caption('02 / Fourier 端点', '在周期端点 π，级数收敛到左右极限的平均值 0。整数刻度保证滑块确实到达端点。', 16)
    page.get_by_role('button', name='记录这次级数观察').click()
    page.get_by_role('dialog').wait_for()
    page.get_by_label('如何发现／反例').fill('将滑块移到 π，并检查跳跃点的左右极限。')
    caption('03 / 从实验记一条错题', '实验可预填问题、错误和正确内容。此处添加的是演示用普通记录，不是真实 AI 日志。', 16)
    page.get_by_role('button', name='保存记录', exact=True).click()
    page.evaluate('window.scrollTo(0,0)')
    page.get_by_role('button', name='已掌握', exact=True).click()
    caption('03 / 复习与原始证据', '记录可编辑并更新复习状态。若记录 AI 错误，请保留实际 Prompt、原始回答和验证依据。', 17)
    with page.expect_download() as download:
        page.get_by_role('button', name='导出', exact=True).click()
    assert download.value.suggested_filename.endswith('.json')
    caption('03 / 保留数据', '导出 JSON 可备份或在其他浏览器恢复。工作台无需登录，记录不会自动上传。', 15)
    nav('练习题库')
    page.locator('.question-list .entry-list-item').filter(has_text='和差中的等价无穷小').click()
    page.get_by_label('我的答案').fill('0')
    page.get_by_role('button', name='核对答案', exact=True).click()
    assert page.locator('.notice-warning').count() == 1
    caption('04 / 题库与纠错本', '数值型简答题直接输入最终答案，由系统自动判定；答错后把原题与解析带到纠错本，不必重新抄写。', 17)
    page.get_by_role('button', name='把这道题记入纠错本', exact=True).click()
    page.get_by_role('button', name='保存记录', exact=True).click()
    page.get_by_role('button', name='回到题库查看原题').click()
    page.locator('.question-links ul li button').wait_for()
    caption('04 / 原题双向关联', '纠错本保存题目 ID，题库也显示关联记录。可以回到原题，也能返回这条纠错过程。', 17)
    nav('知识导航')
    caption('MathDesk', '先问条件，再用结论。作品目录中另附技术设计文档、源代码和真实开发纠错记录。', 16)
    video_path = page.video.path()
    ctx.close()
    browser.close()

subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
                '-i', str(video_path), '-vf', 'fps=25', '-c:v', 'libx264', '-crf', '23',
                '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', str(output)], check=True)
print(output)

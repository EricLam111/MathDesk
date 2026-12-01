"""Regression check for the built single-file release. Requires Python Playwright and Chromium.
Usage: python scripts/verify-release.py [offline HTML] [optional screenshots folder]
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'dist/index.html'
captures = Path(sys.argv[2]) if len(sys.argv) > 2 else None

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={'width': 1440, 'height': 950}, offline=True, reduced_motion='reduce', accept_downloads=True)
    page = ctx.new_page()
    errors, network, formula_warnings = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: network.append(r.url) if r.url.startswith(('http://', 'https://')) else None)
    page.on('console', lambda m: formula_warnings.append(m.text) if m.type in ('warning', 'error') else None)
    page.goto(source.as_uri(), wait_until='load')

    def snapshot(name):
        if captures:
            captures.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(captures / f'{name}.png'), animations='disabled')

    def nav(name):
        if page.locator('.mobile-menu').is_visible():
            page.locator('.mobile-menu').click()
        page.locator('.side-nav').get_by_role('button', name=re.compile(name)).click()

    def no_overflow():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    def formulas(expected):
        expect(page.locator('main .formula-sheet .katex')).to_have_count(expected)
        assert page.locator('main .katex').count() > expected
        expect(page.locator('.katex-error')).to_have_count(0)
        expect(page.locator('.katex-error')).to_have_count(0)

    expect(page.locator('.sidebar-edition')).to_contain_text('1.1')
    snapshot('knowledge-desktop')
    chapters = page.locator('.chapter-index button')
    expect(chapters).to_have_count(12)
    for i in range(12):
        chapters.nth(i).click()
        expect(page.locator('.knowledge-article')).to_have_count(6)
        formulas(6)
        no_overflow()
    page.locator('.chapter-index button').nth(3).focus()
    expect(page.locator('.chapter-topics.is-open')).to_have_count(1)
    page.locator('.detail-toggle').first.focus()
    expect(page.locator('.chapter-topics.is-open')).to_have_count(0)

    # 悬停展开：章节小节清单与卡片细节抽屉
    page.locator('.chapter-index button').nth(2).hover()
    expect(page.locator('.chapter-topics.is-open')).to_have_count(1)
    expect(page.locator('.chapter-topics.is-open li')).to_have_count(6)
    first = page.locator('.knowledge-article').first
    next_card = page.locator('.knowledge-article').nth(1)
    first.scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    next_top = next_card.bounding_box()['y']
    page_height = page.evaluate('document.documentElement.scrollHeight')
    scroll_top = page.evaluate('scrollY')
    page.emulate_media(reduced_motion='no-preference')
    first.hover()
    expect(first.locator('.dwell-ring')).to_have_count(1)
    assert first.locator('.detail-toggle').inner_text().strip() == '', 'countdown ring has adjacent text'
    next_top = next_card.bounding_box()['y']
    page_height = page.evaluate('document.documentElement.scrollHeight')
    assert first.locator('.detail-drawer.is-open').count() == 0
    expect(first.locator('.detail-drawer.is-open')).to_have_count(1, timeout=4000)
    page.wait_for_timeout(550)
    expect(first.locator('.detail-drawer')).to_have_css('position', 'static')
    assert next_card.bounding_box()['y'] > next_top + 100, 'next topic did not move down'
    assert page.evaluate('document.documentElement.scrollHeight') > page_height, 'drawer did not expand page flow'
    assert page.evaluate('scrollY') == scroll_top, 'hover drawer moved the viewport'
    expect(first.locator('.detail-drawer.is-open .detail-block')).to_have_count(2)
    expect(first.locator('.detail-drawer.is-open .example-steps li')).to_have_count(3)
    expect(first.locator('.detail-drawer.is-open .detail-tips li')).to_have_count(2)
    page.mouse.move(5, 5)
    expect(page.locator('.detail-drawer.is-open')).to_have_count(0)
    page.wait_for_timeout(550)
    assert abs(next_card.bounding_box()['y'] - next_top) < 0.5, 'next topic did not return after close'
    assert page.evaluate('scrollY') == scroll_top, 'closing drawer moved the viewport'
    last = page.locator('.knowledge-article').last
    last.scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    last_height = page.evaluate('document.documentElement.scrollHeight')
    last.hover()
    expect(last.locator('.detail-drawer.is-open')).to_have_count(1, timeout=4000)
    page.wait_for_timeout(650)
    assert page.evaluate('document.documentElement.scrollHeight') > last_height, 'last preview has no scroll room'
    last_scroll = page.evaluate('scrollY')
    drawer_box = last.locator('.detail-drawer').bounding_box()
    page.mouse.move(drawer_box['x'] + drawer_box['width'] / 2, min(920, drawer_box['y'] + drawer_box['height'] - 20))
    page.mouse.wheel(0, 200)
    page.wait_for_timeout(200)
    assert page.evaluate('scrollY') > last_scroll + 50, 'last preview cannot scroll down'
    expect(last.locator('.detail-drawer.is-open')).to_have_count(1)
    page.mouse.move(5, 5)
    expect(last.locator('.detail-drawer.is-open')).to_have_count(0)
    first.scroll_into_view_if_needed()
    page.emulate_media(reduced_motion='reduce')
    toggle = first.locator('.detail-toggle')
    toggle.click()
    expect(toggle).to_have_attribute('aria-expanded', 'true')
    page.mouse.move(5, 5)
    expect(page.locator('.detail-drawer.is-open')).to_have_count(1)  # 点击固定后，移开仍保持展开
    toggle.click()
    page.mouse.move(5, 5)
    expect(toggle).to_have_attribute('aria-expanded', 'false')
    expect(page.locator('.detail-drawer.is-open')).to_have_count(0)
    page.get_by_label('搜索概念、定理或易错点').fill('可微')
    page.get_by_role('button', name=re.compile('偏导存在却不可微的路径反例')).click()
    expect(page.locator('#card-multivariable-path')).to_be_focused()
    page.wait_for_timeout(600)
    page.locator('#card-multivariable-path').hover()
    expect(page.locator('#card-multivariable-path .detail-drawer.is-open')).to_have_count(1)
    page.locator('#card-multivariable-path').get_by_role('button', name='去实验台').click()
    snapshot('path-desktop')

    names = page.locator('.lab-tabs button').all_inner_texts()
    assert len(names) == 9, names
    for width in [390, 768, 1024, 1440]:
        page.set_viewport_size({'width': width, 'height': 950})
        nav('知识导航')
        no_overflow()
        nav('数学实验')
        for i, name in enumerate(names):
            page.locator('.lab-tabs button').nth(i).click()
            expect(page.locator('.plot-panel svg')).to_have_count(1)
            expect(page.locator('.katex-error')).to_have_count(0)
            no_overflow()
            sliders = page.locator('.experiment-controls input[type=range]')
            assert sliders.count() >= 1 and page.locator('.experiment-controls input[type=range], .experiment-controls fieldset').count() >= 2, name
            before = page.locator('.experiment-grid').inner_text()
            sliders.first.press('End')
            after = page.locator('.experiment-grid').inner_text()
            assert before != after, name
        nav('纠错本')
        no_overflow()
        if width == 390:
            snapshot('notebook-mobile')
        print(f'{width}px: 9 interactive SVG labs, knowledge and notebook OK')

    page.get_by_role('button', name='新建记录', exact=True).click()
    page.get_by_role('button', name='AI 纠错', exact=True).click()
    fields = {'标题 *':'自动回归测试：不会被交付', '题目／问题 *':'连续一定可导吗？',
              'AI 的错误内容 *':'测试用错误文本', '正确内容 *':'测试用修正文本',
              '完整 Prompt *':'测试 Prompt', 'AI 原始回答 *':'测试原始文本'}
    for label, content in fields.items():
        page.get_by_label(label, exact=True).fill(content)
    if page.get_by_label('模型／工具', exact=True).count():
        page.get_by_label('模型／工具', exact=True).fill('测试工具')
        page.get_by_label('对话日期', exact=True).fill('2026-01-01')
    page.get_by_role('button', name='保存记录', exact=True).click()
    expect(page.locator('.entry-detail h2')).to_have_text(fields['标题 *'])
    expect(page.locator('.raw-response')).to_have_text(fields['AI 原始回答 *'])
    page.get_by_role('button', name='已掌握', exact=True).click()
    with page.expect_download() as event:
        page.get_by_role('button', name='导出', exact=True).click()
    exported = json.loads(event.value.path().read_text(encoding='utf-8'))
    assert len(exported['entries']) == 3
    entry = next(e for e in exported['entries'] if e['kind'] == 'ai')
    assert entry['status'] == 'mastered'
    page.reload(wait_until='load')
    nav('纠错本')
    expect(page.locator('.entry-list-item')).to_have_count(3)
    upload = page.locator('input[type=file]')
    payload = {'name':'invalid.json', 'mimeType':'application/json', 'buffer':b'{}'}
    upload.set_input_files(payload)
    expect(page.locator('.toast')).to_contain_text('未找到有效记录')
    expect(page.locator('.entry-list-item')).to_have_count(3)
    imported = {**entry, 'id':'qa-import', 'title':'导入副本'}
    payload = {'name':'backup.json', 'mimeType':'application/json', 'buffer':json.dumps({**exported, 'entries':[imported]}).encode()}
    upload.set_input_files(payload)
    expect(page.locator('.entry-list-item')).to_have_count(4)
    expect(page.locator('.entry-detail h2')).to_have_text('导入副本')
    page.once('dialog', lambda d: d.accept())
    page.get_by_role('button', name='删除记录', exact=True).click()
    expect(page.locator('.entry-list-item')).to_have_count(3)
    assert not errors, errors
    assert not network, network
    assert not formula_warnings, formula_warnings
    print('72 cards / 12 chapters, hover + pinned drawers, filtered search focus, notebook persistence/export/import merge/delete, zero network/errors: OK')
    ctx.close()
    browser.close()

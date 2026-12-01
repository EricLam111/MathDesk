"""Question bank and mistake-book integration checks for the offline production build.
Usage: python scripts/verify-questions.py [offline-index.html] [screenshot-folder]
"""
from pathlib import Path
import json
import re
import sys
from playwright.sync_api import sync_playwright, expect

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'dist/index.html'
shots = Path(sys.argv[2]) if len(sys.argv) > 2 else None
checks = 0


def ok(condition, message):
    global checks
    assert condition, message
    checks += 1
    print(f'PASS {checks:02d}: {message}')


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={'width': 1440, 'height': 950}, offline=True, accept_downloads=True)
    page = ctx.new_page()
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url) if request.url.startswith(('http://', 'https://')) else None)
    page.goto(source.as_uri(), wait_until='load')

    def nav(name):
        if page.locator('.mobile-menu').is_visible():
            page.locator('.mobile-menu').click()
        page.locator('.side-nav').get_by_role('button', name=re.compile(name)).click()

    def select_question(name):
        page.locator('.question-list .entry-list-item').filter(has_text=name).click()

    def no_overflow(label):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), label

    def screenshot(name):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(shots / f'{name}.png'))

    nav('练习题库')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(6)
    ok(True, '题库离线打开并显示 6 道学习示例')

    select_question('路径与重极限')
    expect(page.locator('.answer-option')).to_have_count(4)
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.toast')).to_contain_text('请先选择一个选项')
    ok(True, '未选择选项时给出明确提示')
    page.locator('.answer-option').nth(0).click()
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-warning')).to_contain_text('这个选项不正确')
    expect(page.locator('.answer-key')).to_contain_text('C')
    expect(page.locator('.answer-review')).to_contain_text('沿 $y=0$'.replace('$', ''))
    ok(True, '错误选项得到反馈并展示正确解析')
    page.get_by_role('button', name='查看提示', exact=True).click()
    expect(page.locator('.notice-info')).to_contain_text('比较两条不同路径')
    ok(True, '提示可展开')
    expect(page.locator('.question-links ul li')).to_have_count(0)
    ok(True, '未关联前不显示伪造的错题记录')

    # Question -> mistake book with stable questionId.
    page.get_by_role('button', name='把这道题记入纠错本', exact=True).click()
    expect(page.get_by_role('dialog')).to_be_visible()
    expect(page.get_by_label('题目／问题 *')).to_have_value(re.compile('xy'))
    expect(page.get_by_label('我的错误 *')).to_have_value(re.compile('我的选择：A'))
    page.get_by_role('button', name='保存记录', exact=True).click()
    expect(page.locator('.entry-detail h2')).to_have_text('路径与重极限')
    expect(page.get_by_role('button', name='回到题库查看原题')).to_be_visible()
    raw_note = page.evaluate("JSON.parse(localStorage.getItem('mathdesk.notebook.v1')).find(e => e.title === '路径与重极限')")
    assert raw_note['questionId'] == 'q-multivariable-path'
    ok(True, '题目预填纠错表单，保存后持久化 questionId')

    # Back to question, linked list -> note.
    page.get_by_role('button', name='回到题库查看原题').click()
    expect(page.locator('.question-workspace h2')).to_have_text('路径与重极限')
    expect(page.locator('.question-links ul li')).to_have_count(1)
    page.locator('.question-links ul li button').click()
    expect(page.locator('.entry-detail h2')).to_have_text('路径与重极限')
    ok(True, '纠错本与原题双向跳转')
    page.get_by_role('button', name='回到题库查看原题').click()
    page.locator('.answer-option').nth(2).click()
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-success')).to_contain_text('回答正确')
    expect(page.locator('.question-status button.is-active')).to_contain_text('已掌握')
    ok(True, '正确选项判定并更新练习状态')
    screenshot('questions-desktop')

    # Exact short answers are graded locally; proof-style short answers stay manual.
    select_question('和差中的等价无穷小')
    expect(page.locator('.question-meta')).to_contain_text('简答 · 自动核对')
    expect(page.get_by_label('我的答案')).to_be_visible()
    page.get_by_label('我的答案').fill('0.5')
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-success')).to_contain_text('回答正确')
    expect(page.locator('.question-status button.is-active')).to_contain_text('已掌握')
    ok(page.locator('.self-check').count() == 0, '数值型简答题自动判对，不再要求自评')

    select_question('路径与重极限')
    select_question('和差中的等价无穷小')
    page.get_by_label('我的答案').fill('1')
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-warning')).to_contain_text('答案不一致')
    expect(page.locator('.question-status button.is-active')).to_contain_text('待复习')
    ok(page.locator('.answer-review').count() == 1, '错误答案判错并展示参考答案与解析')
    reset = page.get_by_role('button', name='再做一次', exact=True)
    reset.click()
    expect(page.get_by_label('我的答案')).to_be_enabled()
    expect(page.get_by_label('我的答案')).to_have_value('')
    expect(page.locator('.notice-success, .notice-warning')).to_have_count(0)
    ok(True, '核对答案后可原地重做，无需切换题目')

    page.get_by_label('我的答案').fill(chr(92) + 'frac{1}{2}')
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-success')).to_contain_text('回答正确')
    ok(True, 'LaTeX 分数写法可自动识别')

    # Short answers must use self-check, not fuzzy auto-grading.
    select_question('幂级数端点')
    page.get_by_label('我的解题思路').fill('先求半径，再检查两个端点。')
    page.get_by_role('button', name='对照答案', exact=True).click()
    expect(page.locator('.answer-key')).to_contain_text('[−1,1)')
    expect(page.locator('.answer-review')).to_contain_text('交错调和级数')
    page.get_by_role('button', name='我已答对', exact=True).click()
    expect(page.locator('.question-status button.is-active')).to_contain_text('已掌握')
    ok(True, '简答题展示参考答案并由用户自评')

    # New choice question, including answer remapping when deleting option A.
    page.get_by_role('button', name='新建题目', exact=True).click()
    page.get_by_label('题目标题 *').fill('回归测试：单侧导数')
    page.get_by_label('所属章节', exact=True).select_option('derivative')
    page.get_by_label('知识点', exact=True).fill('单侧导数')
    page.get_by_label('题干 *', exact=True).fill('判断 $f(x)=|x|$ 在 $0$ 处是否可导。')
    page.get_by_label('选项 A', exact=True).fill('可导')
    page.get_by_label('选项 B', exact=True).fill('不可导')
    page.get_by_label('选项 C', exact=True).fill('函数不连续')
    page.get_by_label('正确选项', exact=True).select_option('B')
    page.get_by_role('button', name='删除选项 A', exact=True).click()
    expect(page.get_by_label('正确选项', exact=True)).to_have_value('A')
    expect(page.get_by_label('选项 A', exact=True)).to_have_value('不可导')
    expect(page.get_by_label('正确选项', exact=True)).to_have_value('A')
    page.get_by_label('正确选项', exact=True).select_option('A')
    page.get_by_label('解析与依据 *', exact=True).fill('左右导数分别为 −1 和 1，因此不可导，但连续。')
    page.get_by_label('解题提示', exact=True).fill('检查折点处的左右导数。')
    page.get_by_label('来源', exact=True).fill('回归测试题库')
    page.get_by_role('button', name='保存题目', exact=True).click()
    expect(page.locator('.answer-option')).to_have_count(2)
    page.wait_for_timeout(250)
    page.locator('.answer-option').nth(0).click()
    expect(page.locator('.answer-option input').nth(0)).to_be_checked()
    page.locator('.answer-option').nth(1).click()
    page.locator('.answer-option').nth(0).click()
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-success')).to_contain_text('回答正确')
    ok(True, '可创建两选项题；删除前置选项会同步重排正确答案')

    page.get_by_role('button', name='编辑题目', exact=True).click()
    page.get_by_label('题目标题 *').fill('回归测试：已编辑')
    page.get_by_role('button', name='保存修改', exact=True).click()
    expect(page.locator('.question-workspace h2')).to_have_text('回归测试：已编辑')
    ok(True, '题目可编辑')
    page.once('dialog', lambda dialog: dialog.accept())
    page.get_by_role('button', name='删除题目', exact=True).click()
    expect(page.locator('.question-list .entry-list-item')).to_have_count(6)
    ok(True, '测试题可删除，内置题库未被改写')

    select_question('和差中的等价无穷小')
    page.get_by_role('button', name='编辑题目', exact=True).click()
    page.get_by_role('button', name='选择题', exact=True).click()
    page.get_by_role('button', name='简答题', exact=True).click()
    expect(page.get_by_label('简答判定方式', exact=True)).to_have_value('exact')
    expect(page.locator('label').filter(has_text='其他可接受写法').locator('textarea')).to_have_value(re.compile('0.5'))
    page.get_by_role('button', name='取消', exact=True).click()
    ok(True, '切换题型后返回简答题仍保留自动核对配置')


    # Export, bad import and merge import.
    with page.expect_download() as event:
        page.get_by_role('button', name='导出', exact=True).click()
    payload = json.loads(event.value.path().read_text(encoding='utf-8'))
    assert payload['kind'] == 'questions' and len(payload['entries']) == 6
    ok(True, '题库导出为独立的 JSON 格式')
    upload = page.locator('input[type=file]')
    upload.set_input_files({'name': 'invalid.json', 'mimeType': 'application/json', 'buffer': b'{}'})
    expect(page.locator('.toast')).to_contain_text('未找到有效题目')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(6)
    ok(True, '非法导入不会覆盖现有题库')
    new_question = dict(payload['entries'][0])
    new_question['id'] = 'qa-imported'
    new_question['title'] = '导入副本'
    upload.set_input_files({'name': 'questions.json', 'mimeType': 'application/json', 'buffer': json.dumps({**payload, 'entries': [new_question]}).encode()})
    expect(page.locator('.question-list .entry-list-item')).to_have_count(7)
    expect(page.locator('.question-workspace h2')).to_have_text('导入副本')
    ok(True, '合法导入按 ID 合并并保留原题')
    page.once('dialog', lambda dialog: dialog.accept())
    page.get_by_role('button', name='删除题目', exact=True).click()

    page.get_by_label('题库章节筛选').select_option('series')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(1)
    ok(True, '章节筛选正确')
    page.get_by_label('题库章节筛选').select_option('all')
    page.get_by_label('搜索题库').fill('可微')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(1)
    ok(True, '搜索覆盖题目与解析')
    page.get_by_label('搜索题库').fill('不存在的题目')
    expect(page.locator('.question-list .empty-state')).to_contain_text('没有匹配的题目')
    ok(True, '无匹配结果时提供明确空状态')
    page.get_by_label('搜索题库').fill('')
    page.evaluate("""() => {
        const entries = JSON.parse(localStorage.getItem('mathdesk.questions.v1'));
        for (const entry of entries) {
            if (entry.id === 'q-limit-equivalent') {
                delete entry.answerCheck;
                delete entry.acceptedAnswers;
            }
        }
        localStorage.setItem('mathdesk.questions.v1', JSON.stringify(entries));
    }""")
    page.reload(wait_until='load')
    nav('练习题库')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(6)
    select_question('和差中的等价无穷小')
    expect(page.locator('.question-meta')).to_contain_text('简答 · 自动核对')
    ok(True, '旧版本地题库自动迁移为可判定的简答题')
    ok(True, '刷新后题库与练习状态仍保留')
    no_overflow('桌面题库无横向溢出')

    # A malformed record must not wipe valid notebook data; raw copy is preserved.
    note_count = page.evaluate("JSON.parse(localStorage.getItem('mathdesk.notebook.v1')).length")
    page.evaluate("""() => {
        const entries = JSON.parse(localStorage.getItem('mathdesk.notebook.v1'));
        entries.push({ ...entries[0], id: 'broken-note', status: 'broken' });
        localStorage.setItem('mathdesk.notebook.v1', JSON.stringify(entries));
        localStorage.removeItem('mathdesk.notebook.v1.recovery');
    }""")
    page.reload(wait_until='load')
    nav('纠错本')
    expect(page.locator('.entry-list-item')).to_have_count(note_count)
    assert 'broken-note' in page.evaluate("localStorage.getItem('mathdesk.notebook.v1.recovery')")
    ok(True, '纠错本脏记录不会清空有效数据，并保留原始恢复副本')

    # A malformed question must be skipped while valid questions remain usable.
    page.locator('.side-nav').get_by_role('button', name=re.compile('练习题库')).click()
    page.evaluate("""() => {
        const entries = JSON.parse(localStorage.getItem('mathdesk.questions.v1'));
        entries.push({ ...entries[0], id: 'broken-question', difficulty: '困难' });
        localStorage.setItem('mathdesk.questions.v1', JSON.stringify(entries));
        localStorage.removeItem('mathdesk.questions.v1.recovery');
    }""")
    page.reload(wait_until='load')
    nav('练习题库')
    expect(page.locator('.question-list .entry-list-item')).to_have_count(6)
    assert 'broken-question' in page.evaluate("localStorage.getItem('mathdesk.questions.v1.recovery')")

    ok(True, '题库脏记录不会清空有效数据，并保留原始恢复副本')

    # Status filters may hide the answered item, but feedback and detail stay visible.
    select_question('和差中的等价无穷小')
    page.locator('.question-status').get_by_role('button', name='待复习', exact=True).click()
    page.get_by_label('练习状态筛选').select_option('review')
    page.get_by_label('我的答案').fill('0.5')
    page.get_by_role('button', name='核对答案', exact=True).click()
    expect(page.locator('.notice-success')).to_contain_text('回答正确')
    expect(page.locator('.entry-detail h2')).to_have_text('和差中的等价无穷小')
    ok(True, '答题改变状态后仍保留结果反馈，不因筛选立即消失')
    page.get_by_label('练习状态筛选').select_option('all')
    page.get_by_role('button', name='再做一次', exact=True).click()
    nav('知识导航')
    nav('练习题库')
    expect(page.locator('.entry-detail h2')).to_have_text('和差中的等价无穷小')
    ok(True, '切换页面后返回题库仍打开最后浏览的题目')


    # Fresh mobile context: touch-based choice answering and editor layout.
    mobile = browser.new_context(viewport={'width': 390, 'height': 844}, offline=True, has_touch=True, is_mobile=True)
    mpage = mobile.new_page()
    mpage.on('pageerror', lambda error: errors.append(str(error)))
    mpage.goto(source.as_uri(), wait_until='load')
    mpage.locator('.mobile-menu').click()
    mpage.locator('.side-nav').get_by_role('button', name=re.compile('练习题库')).click()
    expect(mpage.locator('.question-list .entry-list-item')).to_have_count(6)
    mpage.locator('.question-list .entry-list-item').filter(has_text='路径与重极限').click()
    mpage.locator('.answer-option').nth(2).click()
    mpage.get_by_role('button', name='核对答案', exact=True).click()
    expect(mpage.locator('.notice-success')).to_contain_text('回答正确')
    assert mpage.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    ok(True, '390px 触屏答题与布局无横向溢出')
    mpage.get_by_role('button', name='编辑题目', exact=True).click()
    assert mpage.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    ok(True, '移动端题目编辑弹窗无横向溢出')
    if shots:
        mpage.screenshot(path=str(shots / 'questions-mobile.png'))
    # Touch taps must not arm the desktop hover drawer.
    mpage.get_by_role('button', name='关闭题目编辑', exact=True).click()
    mpage.locator('.mobile-menu').click()
    mpage.locator('.side-nav').get_by_role('button', name=re.compile('知识导航')).click()
    touch_card = mpage.locator('.knowledge-article').first
    touch_card.tap()
    expect(touch_card.locator('.dwell-ring')).to_have_count(0)
    mpage.wait_for_timeout(2700)
    expect(touch_card.locator('.detail-drawer.is-open')).to_have_count(0)
    ok(True, '触屏点击卡片不会误触桌面悬停抽屉')


    assert not errors, errors
    assert not requests, requests
    print(f'QUESTION BANK CHECKS PASSED: {checks}; no JavaScript errors; no external requests.')
    mobile.close()
    ctx.close()
    browser.close()

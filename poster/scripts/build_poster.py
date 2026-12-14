"""Build script for the MathDesk exhibition poster.

Usage:
  python poster/scripts/build_poster.py               # Capture 4 live UI shots + render poster PNG
  python poster/scripts/build_poster.py --capture-only
  python poster/scripts/build_poster.py --render-only
"""
import argparse
import re
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8')

ROOT = Path(__file__).resolve().parents[2]
POSTER_DIR = ROOT / 'poster'
ASSETS_DIR = POSTER_DIR / 'assets'
DIST_HTML = ROOT / 'dist' / 'index.html'
POSTER_HTML = POSTER_DIR / 'poster.html'
OUTPUT_PNG = POSTER_DIR / 'MathDesk_团队展示海报.png'


def launch_browser(p):
    try:
        return p.chromium.launch(channel='msedge', headless=True)
    except Exception:
        return p.chromium.launch(headless=True)


def capture_app_screenshots() -> None:
    if not DIST_HTML.exists():
        raise FileNotFoundError(f'Missing offline bundle: {DIST_HTML}')

    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = launch_browser(p)
        ctx = browser.new_context(
            viewport={'width': 1280, 'height': 800},
            device_scale_factor=2,
            offline=True,
            reduced_motion='reduce',
        )
        page = ctx.new_page()
        page.add_init_script("window.localStorage.setItem('mathdesk.theme.v1', 'light');")
        page.goto(DIST_HTML.as_uri(), wait_until='load')
        page.wait_for_timeout(900)

        # 1. Earth Hub
        page.screenshot(path=str(ASSETS_DIR / 'shot-earth.png'), animations='disabled')

        # 2. Knowledge Card + Concept Stage (dive into centered University Node)
        page.locator('.earth-gear-slot.is-center').click()
        page.wait_for_selector('.knowledge-article', timeout=10000)
        page.wait_for_timeout(600)
        # Expand Concept Stage animation and scroll so Concept Stage + first Knowledge Card are framed
        stage_btn = page.locator('button:has-text("概念动画剧场")').first
        if stage_btn.count() > 0:
            stage_btn.click()
            page.wait_for_timeout(800)
        page.evaluate("""() => {
            const stage = document.querySelector('.concept-stage') || document.querySelector('button:has-text("概念动画剧场")');
            if (stage) {
                stage.scrollIntoView({ block: 'start', behavior: 'instant' });
                window.scrollBy(0, -16);
            }
        }""")
        page.wait_for_timeout(400)
        page.screenshot(path=str(ASSETS_DIR / 'shot-knowledge.png'), animations='disabled')

        # 3. GeoDraw 3D surface
        page.locator('.side-nav').get_by_role('button', name=re.compile('自由绘图')).click()
        page.wait_for_selector('.geodraw-mode-switch', timeout=10000)
        page.get_by_role('button', name=re.compile('3D 曲面绘图')).click()
        page.wait_for_timeout(700)
        page.screenshot(path=str(ASSETS_DIR / 'shot-geodraw.png'), animations='disabled')

        # 4. AI Tutor + AI Error Audit button
        page.locator('.side-nav').get_by_role('button', name=re.compile('AI 助教')).click()
        page.wait_for_selector('.tutor-quick-prompts button', timeout=10000)
        page.locator('.tutor-quick-prompts button').first.click()
        page.wait_for_selector('button:has-text("发现 AI 出错")', timeout=10000)
        page.wait_for_timeout(600)
        page.evaluate("""() => {
            const btn = Array.from(document.querySelectorAll('button')).find(
                b => b.textContent && b.textContent.includes('发现 AI 出错')
            );
            if (btn) btn.scrollIntoView({ block: 'end', behavior: 'instant' });
        }""")
        page.wait_for_timeout(300)
        page.screenshot(path=str(ASSETS_DIR / 'shot-aitutor.png'), animations='disabled')

        browser.close()

    print(f'Captured 4 MathDesk screenshots in {ASSETS_DIR}')


def render_poster() -> None:
    if not POSTER_HTML.exists():
        raise FileNotFoundError(f'Missing poster HTML: {POSTER_HTML}')

    with sync_playwright() as p:
        browser = launch_browser(p)
        ctx = browser.new_context(
            viewport={'width': 1080, 'height': 1920},
            device_scale_factor=2,
            offline=True,
        )
        page = ctx.new_page()
        page.goto(POSTER_HTML.as_uri(), wait_until='load')
        page.wait_for_timeout(500)

        metrics = page.evaluate("""() => ({
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight,
            innerWidth: window.innerWidth,
            innerHeight: window.innerHeight
        })""")
        print('Poster layout metrics:', metrics)
        if metrics['scrollWidth'] > 1080 or metrics['scrollHeight'] > 1920:
            browser.close()
            raise RuntimeError(
                f"Poster overflow detected: {metrics['scrollWidth']}x{metrics['scrollHeight']} > 1080x1920"
            )

        page.screenshot(path=str(OUTPUT_PNG), full_page=False, animations='disabled')
        browser.close()

    with Image.open(OUTPUT_PNG) as im:
        print(f'Exported poster: {OUTPUT_PNG} ({im.width}x{im.height})')
        if (im.width, im.height) != (2160, 3840):
            raise RuntimeError(f'Unexpected PNG size: {im.width}x{im.height}')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--capture-only', action='store_true')
    parser.add_argument('--render-only', action='store_true')
    args = parser.parse_args()

    if not args.render_only:
        capture_app_screenshots()
    if not args.capture_only:
        render_poster()


if __name__ == '__main__':
    main()

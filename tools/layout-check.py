"""Layout check for the digital table (table/LAYOUT-PLAN.md, section 3).

Opens table/index.html at several window sizes, loads a Quick battle and checks that
  - the page never scrolls sideways,
  - every top-bar control is on screen (or tucked in the Menu),
  - the board gets enough of the window.
Screenshots go to tools/layout-check-out/ (git-ignored).

Needs Playwright:  pip install playwright  then  python -m playwright install chromium
Run from the repo root:  python tools/layout-check.py   (exit code 1 if anything fails)
"""
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "layout-check-out"

# name, width, height, touch/mobile, minimum board width as a share of the window
VIEWPORTS = [
    ("desktop-1920", 1920, 1080, False, 0.55),
    ("desktop-1440", 1440, 900, False, 0.55),
    ("desktop-1366", 1366, 768, False, 0.55),
    ("laptop-1280", 1280, 720, False, 0.55),
    ("half-1100", 1100, 700, False, 0.55),
    ("desktop-2560", 2560, 1440, False, 0.55),
    ("ipad-1180", 1180, 820, True, 0.55),
    ("phone-390", 390, 844, True, 0.90),
    # Landscape phone: the board is square, so it can't be wider than the screen is tall (~40%).
    ("phone-844", 844, 390, True, 0.38),
]

MEASURE = """() => {
  const W = innerWidth, H = innerHeight, menu = document.getElementById('menu-list');
  const off = [...document.querySelectorAll('#bar button, #bar .btn, #bar summary, #phase')]
    .filter(e => e.offsetParent && !menu.contains(e))
    .filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 0.5 || r.left < -0.5 || r.bottom > H; })
    .map(e => e.id || e.textContent.trim());
  const b = document.getElementById('board').getBoundingClientRect();
  return { W, H, scrollW: document.documentElement.scrollWidth, board: [Math.round(b.width), Math.round(b.height)], off,
           fontSize: getComputedStyle(document.documentElement).fontSize };
}"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    OUT.mkdir(exist_ok=True)
    httpd = serve()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/table/index.html"
    failures = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, w, h, touch, min_share in VIEWPORTS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch and w < 1000)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_load_state("networkidle")
            # Quick battle may sit in the Menu: click it through JS so the menu state doesn't matter.
            page.evaluate("() => document.getElementById('btn-quick').click()")
            # Quick battle sets two random armies up with the AI: wait until it is ready.
            page.wait_for_function("() => /Ready for Round 1/.test(document.getElementById('phase').textContent)", timeout=60000)
            page.wait_for_timeout(300)
            m = page.evaluate(MEASURE)
            problems = []
            if m["scrollW"] > m["W"]:
                problems.append(f"page scrolls sideways ({m['scrollW']} > {m['W']})")
            if m["off"]:
                problems.append("off screen: " + ", ".join(m["off"]))
            if m["board"][0] < min_share * m["W"]:
                problems.append(f"board {m['board'][0]}px is under {int(min_share * 100)}% of the width")
            if errors:
                problems.append("page errors: " + "; ".join(errors))
            page.screenshot(path=str(OUT / f"{name}.png"))
            status = "FAIL" if problems else "ok"
            print(f"{status:4} {name:14} board {m['board'][0]}x{m['board'][1]}  text {m['fontSize']}" + ("  " + " | ".join(problems) if problems else ""))
            failures += bool(problems)
            ctx.close()
        browser.close()
    httpd.shutdown()
    print(f"\n{failures} of {len(VIEWPORTS)} viewports failed. Screenshots: {OUT}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

"""Build the Syrrhēxis rulebook PDF (8x10, two-column) from rulebook/src.

The rulebook source is one HTML fragment per chapter in rulebook/src, read in file-name order.
Each fragment starts with its <h1>; images point at ../../diagrams/*.svg.
Pencil spot art is written as <img src="art:NAME">: the build takes art/illustrations/NAME.png,
gives it a torn-paper edge and embeds a small JPEG.

    python3 tools/rulebook-pdf/build.py

writes rulebook/Syrrhexis_Rulebook.pdf. Fonts come from tools/fonts (or $SYRRHEXIS_FONTS).
"""
import glob
import html as H
import logging
import os
import re
import subprocess
import tempfile

import sys

import weasyprint

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from torn_paper import torn  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(ROOT, 'rulebook', 'src')
OUT = os.path.join(ROOT, 'rulebook', 'Syrrhexis_Rulebook.pdf')
FONT_DIR = os.environ.get('SYRRHEXIS_FONTS', os.path.join(ROOT, 'tools', 'fonts'))
TITLE = 'Syrrhēxis: Ancient Battles'
COVER_VERSION = 'Core Rules · Version 1.3 · December 2026'
TOC_SKIP = {'Update History'}

FACES = [('Cinzel', 'Cinzel', 400, 'normal'), ('Cinzel', 'Cinzel', 600, 'normal'), ('Cinzel', 'Cinzel', 700, 'normal'),
         ('EB Garamond', 'EBGaramond', 400, 'normal'), ('EB Garamond', 'EBGaramond', 600, 'normal'), ('EB Garamond', 'EBGaramond', 700, 'normal'),
         ('EB Garamond', 'EBGaramond-Italic', 400, 'italic'), ('EB Garamond', 'EBGaramond-Italic', 600, 'italic'),
         ('Source Sans 3', 'SourceSans3', 400, 'normal'), ('Source Sans 3', 'SourceSans3', 600, 'normal'), ('Source Sans 3', 'SourceSans3', 700, 'normal')]


ART_DIR = os.path.join(ROOT, 'art', 'illustrations')
ART_CACHE = os.path.join(tempfile.gettempdir(), 'syrrhexis-rulebook-art')


def spot_art(name):
    """art/illustrations/<name>.png with the torn-paper edge (no torn corner), as a file:// JPEG."""
    from PIL import Image
    im = Image.open(os.path.join(ART_DIR, name + '.png')).convert('RGB')
    im.thumbnail((1000, 1000))
    os.makedirs(ART_CACHE, exist_ok=True)
    out = os.path.join(ART_CACHE, name + '.jpg')
    torn(im, name, corners=False).save(out, 'JPEG', quality=84)
    return 'file://' + out


def fonts_css():
    return '<style>' + ''.join(
        f"@font-face{{font-family:'{fam}';src:url('file://{FONT_DIR}/{fn}-{w}.ttf');font-weight:{w};font-style:{sty}}}"
        for fam, fn, w, sty in FACES) + '</style>'


def quickref():
    """The two-page Quick Reference from js/quickref.js (the list builder prints the same pages), as the last appendix.

    Its CSS is copied from css/style.css (every top-level rule whose selector starts with .qr), using the rulebook's fonts."""
    js = os.path.join(ROOT, 'js', 'quickref.js')
    html = subprocess.run(['node', '-e', 'global.window={};require(process.argv[1]);process.stdout.write(window.NHB_QUICKREF.html)', js],
                          capture_output=True, text=True, check=True).stdout
    # The table's Reference menu opens the PDF here (#nameddest=quick-reference).
    html = html.replace('<section class="qr-page">', '<section class="qr-page" id="quick-reference">', 1)
    assert 'id="quick-reference"' in html
    css_src = open(os.path.join(ROOT, 'css', 'style.css'), encoding='utf-8').read()
    rules, depth, start = [], 0, 0
    for i, ch in enumerate(css_src):
        if ch == '{':
            if depth == 0:
                sel_start = start
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                rule = css_src[sel_start:i + 1].strip()
                rule = re.sub(r'^/\*.*?\*/\s*', '', rule, flags=re.S)
                if rule.startswith('.qr'):
                    rules.append(rule)
                start = i + 1
    css = '\n'.join(rules).replace('var(--body)', "'Source Sans 3', sans-serif").replace('var(--display)', "'Cinzel', serif")
    css += """
@page { size: 8in 10in; margin: 0.05in 0.3in; }
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }
.qr-page { margin: 0 auto; border: 0; border-radius: 0; break-inside: avoid; }
.qr-page + .qr-page { break-before: page; }
.qr-page { font-size: 6.9pt; }
"""
    return f'''<!doctype html><html><head><meta charset="utf-8">{fonts_css()}<style>{css}</style></head><body>{html}</body></html>'''


QR_TITLE = 'Appendix II: Quick Reference'


def assemble(qr_page=0):
    files = sorted(glob.glob(os.path.join(SRC, '*.html')))
    content = '\n'.join(open(f, encoding='utf-8').read() for f in files)
    content = re.sub(r'src="art:([\w-]+)"', lambda m: f'src="{spot_art(m.group(1))}"', content)
    ids = re.findall(r'<h[1-6] id="([^"]+)"', content)
    dup = {i for i in ids if ids.count(i) > 1}
    assert not dup, ('duplicate heading ids', dup)
    targets = set(re.findall(r'\sid="([^"]+)"', content))   # a link may point at any element, e.g. a bold paragraph lead
    broken = sorted(set(re.findall(r'href="#([^"]+)"', content)) - targets)
    if broken:
        print('warning: cross-references to missing ids:', broken)
    toc = [(int(l), i, t) for l, i, t in re.findall(r'<h([12]) id="([^"]+)"[^>]*>([^<]+)</h\1>', content)]
    toc_html = ''.join(f'<li class="t{l}"><a href="#{i}">{t}</a></li>' for l, i, t in toc if H.unescape(t) not in TOC_SKIP)
    toc_html += f'<li class="t1"><a class="qrtoc">{QR_TITLE}</a></li><style>.toc li a.qrtoc::after {{ content: leader(".") "{qr_page}" }}</style>'
    fonts = fonts_css()
    return f'''<!doctype html><html><head><meta charset="utf-8">{fonts}
<link rel="stylesheet" href="file://{HERE}/book.css"><title>{TITLE}</title></head><body>
<section class="cover">
  <div class="frame">
    <div class="kicker">Rules for Wargaming in 1/72 Scale</div>
    <div class="ctitle">Syrrhēxis</div>
    <div class="csub">Ancient Battles</div>
    <div class="cgreek">σύρρηξις · the clash of battle lines</div>
    <div class="cera">From the Bronze Age to the end of Classical Antiquity</div>
    <div class="cauth">by Kevin Stanzione</div>
    <div class="cver">{COVER_VERSION}</div>
  </div>
</section>
<section class="toc"><h1 class="toch">Contents</h1><ul>{toc_html}</ul></section>
<main>{content}</main>
</body></html>'''


def render(s):
    return weasyprint.HTML(string=s, base_url=SRC + '/').render()


def headings(s):
    return [H.unescape(t) for t in re.findall(r'<h[1-4][^>]*>([^<]+)</h[1-4]>', s)]


def missing(doc, heads):
    """Headings that never made it onto a page (WeasyPrint can drop content after some column splits)."""
    seen = set()

    def walk(b):
        if getattr(b, 'element_tag', '') in ('h1', 'h2', 'h3', 'h4') and b.element is not None:
            seen.add(''.join(b.element.itertext()).strip())
        for c in getattr(b, 'children', []) or []:
            walk(c)
    for p in doc.pages:
        walk(p._page_box)
    return [h for h in heads if h.strip() not in seen]


def split(s, hid):
    return re.sub(rf'<(h1) id="{hid}">', rf'</main><main class="pb"><\1 class="brk" id="{hid}">', s, count=1)


def main():
    logging.getLogger('weasyprint').setLevel(logging.ERROR)
    src = assemble()
    heads = headings(src)
    bad = set()
    for it in range(6):
        doc = render(src)
        low = []
        for page in doc.pages:
            h = page._page_box.height + page._page_box.margin_top

            def walk(b):
                el = getattr(b, 'element', None)
                if el is not None and getattr(b, 'element_tag', '') == 'h1' and b.position_y > 0.75 * h:
                    low.append(el.get('id'))
                for c in getattr(b, 'children', []) or []:
                    walk(c)
            walk(page._page_box)
        low = [x for x in dict.fromkeys(low) if x and x not in bad and f'class="brk" id="{x}"' not in src]
        print('pass', it, len(doc.pages), 'pages; low chapter headings:', low)
        if not low:
            break
        for hid in low:
            trial = split(src, hid)
            if missing(render(trial), heads):
                bad.add(hid)
                print('  skipped split before', hid, '(would drop content)')
            else:
                src = trial
    miss = missing(doc, heads)
    assert not miss, ('content dropped', miss[:5])
    n = len(doc.pages)
    src = src.replace(f'content: leader(".") "0"', f'content: leader(".") "{n + 1}"')
    doc = render(src)
    assert len(doc.pages) == n, ('Quick Reference TOC line changed the page count', n, len(doc.pages))
    qr = weasyprint.HTML(string=quickref(), base_url=SRC + '/').render()
    assert len(qr.pages) == 2, ('Quick Reference should be 2 pages', len(qr.pages))
    doc.copy(doc.pages + qr.pages).write_pdf(OUT)
    print('ok', n + 2, 'pages ->', OUT)


if __name__ == '__main__':
    main()

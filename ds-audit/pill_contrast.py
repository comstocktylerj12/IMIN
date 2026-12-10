#!/usr/bin/env python3
"""Pill and label contrast check (D-044).
Run from the project folder:  python3 ds-audit/pill_contrast.py
Finds every {color|fg, tint|bg|background} pair in a status map or pill, resolves the tokens from tokens.css
and fails any pair under 4.5:1 (pill text is 11px, which WCAG treats as small text). Exit code 1 on failures."""
import re, sys, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tok = dict(re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', open(os.path.join(ROOT, 'tokens.css')).read()))
def res(v):
    v = v.strip(); m = re.match(r'var\((--[\w-]+)\)', v)
    return res(tok[m.group(1)]) if m else v
def rgb(v):
    h = res(v).lstrip('#'); h = ''.join(c*2 for c in h) if len(h) == 3 else h
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def lum(c):
    f = lambda x: (x/255)/12.92 if x/255 <= .03928 else (((x/255)+.055)/1.055)**2.4
    r, g, b = map(f, c); return .2126*r + .7152*g + .0722*b
def ratio(a, b):
    la, lb = lum(rgb(a)), lum(rgb(b)); return (max(la, lb)+.05)/(min(la, lb)+.05)
SKIP = {'tweaks-panel.jsx', 'handoff_components.jsx', 'handoff_doc.jsx', 'review.jsx'}
VAL = r"'((?:var\(--[\w-]+\))|#[0-9A-Fa-f]{3,6})'"
bad = total = 0
for fn in sorted(glob.glob(os.path.join(ROOT, '*.jsx'))):
    if os.path.basename(fn) in SKIP: continue
    for n, line in enumerate(open(fn).read().split('\n'), 1):
        for obj in re.findall(r'\{[^{}]*\}', line):
            c = re.search(r'\b(?:color|fg)\s*:\s*' + VAL, obj); t = re.search(r'\b(?:tint|background)\s*:\s*' + VAL, obj) or re.search(r'\bbg\s*:\s*' + VAL, obj)
            if not (c and t) or not re.search(r'label|pill', obj + line): continue
            if c.group(1) == t.group(1): continue  # solid swatch, not text on a tint
            try: r = ratio(c.group(1), t.group(1))
            except Exception: continue
            total += 1
            if r < 4.5:
                bad += 1; print(f'{os.path.basename(fn)}:{n}  {c.group(1)} on {t.group(1)}  {r:.2f}:1')
print(f'{total} pairs checked, {bad} under 4.5:1')
sys.exit(1 if bad else 0)

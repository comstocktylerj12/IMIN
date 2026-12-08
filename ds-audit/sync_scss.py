#!/usr/bin/env python3
"""sync_scss.py — regenerate the Sass token variables in _design-system.scss from tokens.css (decision D-007).

tokens.css is the only place token values are edited. This script:
  1. reads every custom property in tokens.css's light block (`:root, [data-theme="light"]`), resolving var() chains;
  2. writes them as `$name: value;` between the GENERATED markers near the top of _design-system.scss;
  3. removes hand-written `$name:` declarations elsewhere in the file that the generated block now provides,
     so the two can never drift again. Sass-only variables (chart palette, grid, z-index maps) are left alone.

Run from the project folder:  python3 ds-audit/sync_scss.py
"""
import re, sys

TOKENS, SCSS = 'tokens.css', '_design-system.scss'
BEGIN = '// >>> GENERATED from tokens.css by ds-audit/sync_scss.py — do not edit by hand'
END = '// <<< END GENERATED'

css = open(TOKENS, encoding='utf-8').read()
light = css.split('[data-theme="dark"]')[0]
light = re.sub(r'/\*.*?\*/', '', light, flags=re.S)
toks = {}
for m in re.finditer(r'(?<=[\s;{])--([A-Za-z0-9_-]+)\s*:\s*([^;{}]+);', light):
    toks.setdefault(m.group(1), m.group(2).strip())

def resolve(v, depth=0):
    def sub(m):
        name = m.group(1)
        return resolve(toks[name], depth + 1) if name in toks and depth < 8 else m.group(0)
    return re.sub(r'var\(\s*--([A-Za-z0-9_-]+)\s*(?:,[^)]*)?\)', sub, v)

lines = [BEGIN, '// Values mirror tokens.css (light). Edit tokens.css, then re-run this script.']
for name, val in toks.items():
    lines.append(f'${name}: {resolve(val)};')
lines.append(END)
block = '\n'.join(lines)

scss = open(SCSS, encoding='utf-8').read()
if BEGIN in scss:
    scss = re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END), lambda m: block, scss, flags=re.S)
else:
    anchor = scss.find('// ── SCSS VARIABLES')
    if anchor < 0: anchor = 0
    scss = scss[:anchor] + block + '\n\n' + scss[anchor:]

# drop hand-written duplicates outside the generated block (statements like `$x: ...;`, several may share a line)
head, gen, tail = scss.partition(block)
removed = []
def drop(seg):
    def kill(m):
        if m.group(1) in toks:
            removed.append(m.group(1)); return ''
        return m.group(0)
    seg = re.sub(r'\$([A-Za-z0-9_-]+)\s*:\s*[^;{}]+;[ \t]*(?://[^\n]*)?', kill, seg)
    return re.sub(r'\n[ \t]*\n(?:[ \t]*\n)+', '\n\n', seg)
scss = drop(head) + gen + drop(tail)
open(SCSS, 'w', encoding='utf-8').write(scss)
print(f'generated {len(toks)} variables; removed {len(removed)} hand-written duplicates')

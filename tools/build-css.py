#!/usr/bin/env python3
"""Bundle + minify the stylesheets into css/site.css (one request instead of ten).
Run after editing any file in css/:   python tools/build-css.py
Pages only load css/site.css."""
import re, os
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'css')
order = ['fonts', 'variables', 'main', 'slideshow', 'components', 'results', 'hero', 'responsive', 'motion', 'polish', 'v6', 'rtl', 'intro']
out = []
for n in order:
    css = open(os.path.join(base, n + '.css'), encoding='utf-8').read()
    css = re.sub(r"@import url\('fonts\.css'\);", '', css)
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    css = re.sub(r'\s+', ' ', css)
    css = re.sub(r'\s*([{};])\s*', r'\1', css)
    out.append(css.strip())
open(os.path.join(base, 'site.css'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('css/site.css', sum(len(x) for x in out), 'bytes')

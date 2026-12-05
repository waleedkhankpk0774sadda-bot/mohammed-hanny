#!/usr/bin/env python3
"""Builds the Arabic (RTL) pages in /ar from the English pages.

  python tools/build-ar.py            -> writes ar/*.html
  python tools/build-ar.py --missing  -> lists English text that has no Arabic yet

The Arabic wording lives in tools/ar_dict.json  ( "English text": "Arabic text" ).
To change a sentence: edit it in the dictionary (or in the English page and add
the new sentence to the dictionary), then run this script again.
"""
import json, os, re, sys, copy, urllib.parse
from bs4 import BeautifulSoup, NavigableString, Comment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
DICT_PATH = os.path.join('tools', 'ar_dict.json')
NUM = "971524462082"
MSG_AR = {
 "orientation": "مرحبًا كوتش محمد، أرغب في حجز جلسة التعريف المجانية للتدريب الشخصي 1:1 في دبي.",
 "online": "مرحبًا كوتش محمد، أرغب في التدريب أونلاين وأريد معرفة كيفية البدء.",
 "packages": "مرحبًا كوتش محمد، أرغب في معرفة المزيد عن باقات التدريب التي تقدّمها.",
}
def wa_ar(k):
    if k == 'general' or k not in MSG_AR: return "https://wa.me/" + NUM
    return "https://wa.me/%s?text=%s" % (NUM, urllib.parse.quote(MSG_AR[k], safe=''))

PAGES = ['index.html'] + ['pages/' + f for f in sorted(os.listdir('pages')) if f.endswith('.html')]
INLINE = {'span', 'strong', 'b', 'em', 'i', 'small', 'br', 'sup', 'sub', 'mark', 'u'}
SKIP_TAGS = {'script', 'style', 'noscript', 'svg', 'code'}
ATTRS = ['alt', 'aria-label', 'title', 'placeholder']
META_CONTENT = [('name', 'description'), ('property', 'og:title'), ('property', 'og:description'), ('name', 'twitter:title'), ('name', 'twitter:description')]
HAS_LETTERS = re.compile(r'[A-Za-z\u0600-\u06FF]')

def norm(s): return re.sub(r'\s+', ' ', s).strip()
def inner(el): return norm(''.join(str(c) for c in el.contents))

def skipped(el):
    for p in [el] + list(el.parents):
        if getattr(p, 'name', None) in SKIP_TAGS: return True
        if p.get('data-notranslate') is not None or 'phone-mockup-frame' in (p.get('class') or []): return True
    return False

def collect(soup):
    """yield (kind, key, apply_fn) for every translatable unit in document order"""
    out = []
    done = set()
    for el in soup.find_all(True):
        if id(el) in done or skipped(el): continue
        # attributes
        for a in ATTRS:
            v = el.get(a)
            if v and HAS_LETTERS.search(v): out.append(('attr', norm(v), (el, a)))
        if el.name == 'meta':
            for k, v in META_CONTENT:
                if el.get(k) == v and el.get('content'): out.append(('attr', norm(el['content']), (el, 'content')))
        if el.name == 'title' and el.string: out.append(('text', norm(el.string), ('title', el))); continue
        texts = [c for c in el.children if isinstance(c, NavigableString) and not isinstance(c, Comment) and c.strip()]
        if not texts: continue
        kids = [c for c in el.children if getattr(c, 'name', None)]
        if kids and all(k.name in INLINE and not k.find(['svg', 'img']) for k in kids):
            out.append(('html', inner(el), ('html', el)))
            for d in el.descendants: done.add(id(d))
        else:
            for t in texts:
                k = norm(str(t))
                if HAS_LETTERS.search(k): out.append(('text', k, ('node', t)))
    return out

def load_pages():
    return {p: BeautifulSoup(open(p, encoding='utf-8').read(), 'html.parser') for p in PAGES}

# ----------------------------------------------------------------- paths
def to_ar_href(page, href):
    if not href or href.startswith(('http://', 'https://', 'mailto:', 'tel:', '#', 'data:', 'javascript:')): return href
    frag = ''
    if '#' in href: href, frag = href.split('#', 1); frag = '#' + frag
    q = ''
    if '?' in href: href, q = href.split('?', 1); q = '?' + q
    base = os.path.dirname(page)
    path = os.path.normpath(os.path.join(base, href)).replace('\\', '/') if href else page
    if path == '.': path = 'index.html'
    if path.endswith('.html'):
        name = 'index.html' if path == 'index.html' else os.path.basename(path)
        return name + q + frag
    return '../' + path + q + frag

def to_en_href(page):
    """link from the Arabic version of `page` to its English original"""
    return '../index.html' if page == 'index.html' else '../' + page

def ar_name(page): return 'index.html' if page == 'index.html' else os.path.basename(page)

# ----------------------------------------------------------------- build
def translate_json_ld(script, D, missing):
    try: data = json.loads(script.string)
    except Exception: return
    def walk(o):
        if isinstance(o, dict): return {k: (walk(v) if k not in ('@type', '@context', 'url', 'sameAs', 'knowsLanguage') else v) for k, v in o.items()}
        if isinstance(o, list): return [walk(x) for x in o]
        if isinstance(o, str):
            k = norm(o)
            if k in D: return D[k]
            return o
        return o
    script.string = json.dumps(walk(data), ensure_ascii=False)

def build(missing_only=False):
    D = json.load(open(DICT_PATH, encoding='utf-8')) if os.path.exists(DICT_PATH) else {}
    pages = load_pages()
    missing = {}
    os.makedirs('ar', exist_ok=True)
    for page, soup in pages.items():
        units = collect(soup)
        for kind, key, ref in units:
            if key in D:
                ar = D[key]
                if kind == 'attr':
                    el, a = ref; el[a] = ar
                elif kind == 'text':
                    if ref[0] == 'title': ref[1].string = ar
                    else:
                        n = ref[1]; s = str(n)
                        lead = ' ' if s[:1].isspace() else ''; trail = ' ' if s[-1:].isspace() else ''
                        n.replace_with(NavigableString(lead + ar + trail))
                else:
                    el = ref[1]; el.clear()
                    el.append(BeautifulSoup(ar, 'html.parser'))
            else:
                if not HAS_LETTERS.search(key): continue
                missing.setdefault(key, []).append(page)
        if missing_only: continue
        h = soup.find('html'); h['lang'] = 'ar'; h['dir'] = 'rtl'
        # JSON-LD
        for sc in soup.find_all('script', type='application/ld+json'): translate_json_ld(sc, D, missing)
        # paths
        for el in soup.find_all(True):
            for a in ('href', 'src'):
                if el.get(a) is not None and el.name != 'html': el[a] = to_ar_href(page, el[a])
            for a in ('data-src', 'data-base'):
                if el.get(a): el[a] = '../' + os.path.normpath(os.path.join(os.path.dirname(page), el[a])).replace('\\', '/') + ('/' if el[a].endswith('/') else '')
            if el.get('data-root') is not None: el['data-root'] = '../'
            if el.get('data-wa'): el['href'] = wa_ar(el['data-wa'])
        # language switch -> English
        for a in soup.select('.lang-switch'):
            a['href'] = to_en_href(page); a['hreflang'] = 'en'; a['lang'] = 'en'; a['data-lang-switch'] = 'en'
            a['aria-label'] = 'Switch to English'
            for s in a.find_all('span'): s.string = 'English'
        # phone simulator is the (English) app screen
        for fr in soup.select('.phone-mockup-frame'): fr['dir'] = 'ltr'; fr['lang'] = 'en'
        # locale hint
        head = soup.find('head')
        if head and not head.find('meta', property='og:locale'):
            m = soup.new_tag('meta'); m['property'] = 'og:locale'; m['content'] = 'ar_AE'; head.append(m)
        # remove the English-only "remember language" redirect script if present
        for sc in soup.find_all('script'):
            if sc.string and 'pwp_lang' in sc.string: sc.decompose()
        open(os.path.join('ar', ar_name(page)), 'w', encoding='utf-8', newline='\n').write(str(soup))
    if missing:
        print('MISSING Arabic for %d texts:' % len(missing))
        for k, v in missing.items(): print('  -', k[:110], '  [%s]' % v[0])
    else:
        print('All text translated.')
    return missing

if __name__ == '__main__':
    if '--extract' in sys.argv:
        pages = load_pages(); seen = {}
        for page, soup in pages.items():
            for kind, key, ref in collect(soup):
                if key not in seen and HAS_LETTERS.search(key): seen[key] = (kind, page)
        with open('/home/claude/work/units.txt', 'w', encoding='utf-8') as f:
            for i, (k, (kind, page)) in enumerate(seen.items(), 1): f.write('%d\t%s\t%s\n' % (i, kind, k))
        print(len(seen), 'units')
    else:
        build(missing_only='--missing' in sys.argv)

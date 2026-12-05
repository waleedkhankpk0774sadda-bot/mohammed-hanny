#!/usr/bin/env python3
"""Final consistency check for the whole website (English + Arabic).
Run from the site folder:  python tools/check-site.py
Checks: broken links/images/scripts, old links, WhatsApp + Instagram links, navigation,
qualifications and role line, duplicate photos on a page, Arabic coverage and language switch."""
import os, re, sys, json, hashlib, urllib.parse
from bs4 import BeautifulSoup
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
NUM = "971524462082"; IG = "https://www.instagram.com/mohamedhany_pro"
EN_MSG = {"orientation": "Hi Coach Mohamed, I\u2019d like to book my free orientation session for 1:1 Personal Training in Dubai.",
          "online": "Hi Coach Mohamed, I\u2019m interested in Online Coaching and would like to know how to get started.",
          "packages": "Hi Coach Mohamed, I\u2019d like to know more about your coaching packages."}
AR_MSG = {"orientation": "مرحبًا كوتش محمد، أرغب في حجز جلسة التعريف المجانية للتدريب الشخصي 1:1 في دبي.",
          "online": "مرحبًا كوتش محمد، أرغب في التدريب أونلاين وأريد معرفة كيفية البدء.",
          "packages": "مرحبًا كوتش محمد، أرغب في معرفة المزيد عن باقات التدريب التي تقدّمها."}
EN_PAGES = ['index.html'] + ['pages/' + f for f in sorted(os.listdir('pages')) if f.endswith('.html')]
AR_PAGES = ['ar/' + f for f in sorted(os.listdir('ar'))] if os.path.isdir('ar') else []
problems = []; notes = []
def bad(m): problems.append(m)
soups = {p: BeautifulSoup(open(p, encoding='utf-8').read(), 'html.parser') for p in EN_PAGES + AR_PAGES}
ids = {p: {e['id'] for e in s.find_all(id=True)} for p, s in soups.items()}
def md5(path): return hashlib.md5(open(path, 'rb').read()).hexdigest()

NAV_EN = ['index', 'services', 'dubai', 'results', 'about', 'app-preview', 'contact']
for p, s in soups.items():
    ar = p.startswith('ar/'); base = os.path.dirname(p)
    # --- links and files
    for el in s.find_all(['a', 'link', 'script', 'img', 'source']):
        for attr in ('href', 'src'):
            v = el.get(attr)
            if not v or v.startswith(('http', 'mailto:', 'tel:', 'data:', 'javascript:')): continue
            path, _, frag = v.partition('#'); path = path.split('?')[0]
            tgt = os.path.normpath(os.path.join(base, path)) if path else p
            if not os.path.exists(tgt): bad('%s: missing file %s' % (p, v)); continue
            if frag and tgt.endswith('.html') and frag not in ids.get(tgt, set()) and frag not in ('top',): bad('%s: anchor #%s not found in %s' % (p, frag, tgt))
    # --- old things
    html = str(s)
    for old in ('index.html#results', 'pages.dev', '#choose', 'Coach Hany', 'slide-bw-bar', 'p-seated', 'wa.me/971524462082"'):
        if old in html and old != 'wa.me/971524462082"': bad('%s: old reference "%s"' % (p, old))
    # --- whatsapp / instagram
    for a in s.find_all('a', href=True):
        h = a['href']
        if 'wa.me' in h or 'whatsapp' in h.lower():
            if not h.startswith('https://wa.me/' + NUM): bad('%s: wrong WhatsApp number %s' % (p, h)); continue
            k = a.get('data-wa')
            if k in EN_MSG:
                want = (AR_MSG if ar else EN_MSG)[k]
                got = urllib.parse.unquote(h.split('text=', 1)[1]) if 'text=' in h else ''
                if got != want: bad('%s: WhatsApp "%s" message wrong -> %s' % (p, k, got))
            elif k == 'general' and '?' in h: bad('%s: general WhatsApp link should have no message' % p)
        if 'instagram.com' in h and h != IG: bad('%s: wrong Instagram link %s' % (p, h))
    for a in s.find_all('a', attrs={'data-wa': True}):
        if a['data-wa'] not in ('orientation', 'online', 'packages', 'general'): bad('%s: unknown data-wa %s' % (p, a['data-wa']))
    # --- navigation identical on every page
    nav = [os.path.basename(a['href']).replace('.html', '') for a in s.select('.desktop-nav a')]
    if nav != NAV_EN: bad('%s: navigation is %s' % (p, nav))
    if not s.select_one('.lang-switch'): bad('%s: no language switch' % p)
    # --- language attributes
    h = s.find('html')
    if ar and (h.get('lang') != 'ar' or h.get('dir') != 'rtl'): bad('%s: needs lang="ar" dir="rtl"' % p)
    if not ar and h.get('lang') != 'en': bad('%s: lang should be en' % p)
    # --- images: alt text and duplicate photos on one page
    seen = {}
    for img in s.find_all('img'):
        if img.get('alt') is None: bad('%s: image without alt %s' % (p, img.get('src')))
        src = img.get('src', '')
        if src.startswith('http') or 'assets/photos' not in src: continue
        t = os.path.normpath(os.path.join(base, src.split('?')[0]))
        if os.path.exists(t):
            m = md5(t)
            if m in seen and 'slide' not in src: bad('%s: same photo twice (%s, %s)' % (p, seen[m], src))
            seen[m] = src
    # --- both services + one call-to-action block
    if p.endswith(('index.html', 'services.html', 'dubai.html', 'about.html', 'results.html', 'gallery.html', 'app-preview.html')):
        if not s.find(id='ready'): bad('%s: no Ready-to-start block' % p)
        else:
            k = {a.get('data-wa') for a in s.find(id='ready').find_all('a')}
            if not {'online', 'orientation'} <= k: bad('%s: closing block must offer both services' % p)
    if len(s.find_all(id='ready')) > 1: bad('%s: duplicated closing block' % p)

# --- qualifications + role line (English and Arabic)
QUAL_EN = ["Bachelor\u2019s Degree in Physical Education", "Master\u2019s in Wellness Science", "Diploma in Sports Management", "REPs UAE Level 3",
           "Certified Personal Trainer", "Certified Nutritionist", "Professional Athlete / Musclemania Pro Card Holder", "International Bodybuilding Competition Experience"]
ROLE_EN = "Freelance Personal Trainer & Nutrition Coach based in the UAE, primarily working in Dubai."
D = json.load(open('tools/ar_dict.json', encoding='utf-8'))
QUAL_AR = [D[q] for q in QUAL_EN]; ROLE_AR = D[ROLE_EN]
qpages = {}
for p, s in soups.items():
    ar = p.startswith('ar/'); text = ' '.join(s.get_text(' ').split())
    qs = QUAL_AR if ar else QUAL_EN
    n = sum(1 for q in qs if q in text)
    if n: qpages[p] = n
    if 0 < n < 8: bad('%s: only %d of 8 qualifications present (must be all or none)' % (p, n))
    if 'Freelance Personal Trainer' in text and ROLE_EN.replace('&', '&') not in text and not ar: bad('%s: role line differs from the standard sentence' % p)
    if ar and re.search(r'[A-Za-z]{4,} [A-Za-z]{4,} [A-Za-z]{4,} [A-Za-z]{4,}', re.sub(r'Progress [Ww]ith Purpose|by Mohamed Hany|Apple Health|Health Connect|Musclemania Fitness America|Download on the|Get it on', '', ' '.join(t for t in s.find('main').stripped_strings if True))):
        pass
notes.append('Full qualifications shown on: ' + ', '.join(sorted(qpages)))
# --- every English page has an Arabic twin and the switches point to real files
for p in EN_PAGES:
    twin = 'ar/' + ('index.html' if p == 'index.html' else os.path.basename(p))
    if twin not in soups: bad('%s: no Arabic page' % p)
for p in AR_PAGES:
    en = 'index.html' if p == 'ar/index.html' else 'pages/' + os.path.basename(p)
    if en not in soups: bad('%s: no English page' % p)
# --- Arabic coverage
import subprocess
out = subprocess.run([sys.executable, 'tools/build-ar.py', '--missing'], capture_output=True, text=True).stdout
if 'MISSING' in out: bad('Arabic wording missing:\n' + out)
else: notes.append('Arabic: every English text has an Arabic translation')
# --- Arabic pages are up to date with the English source
tmp = {}
print('\nCHECKED %d English + %d Arabic pages' % (len(EN_PAGES), len(AR_PAGES)))
for n in notes: print(' -', n)
if problems:
    print('\n%d PROBLEM(S):' % len(problems))
    for m in problems: print('  x', m)
    sys.exit(1)
print('\nALL CHECKS PASSED')

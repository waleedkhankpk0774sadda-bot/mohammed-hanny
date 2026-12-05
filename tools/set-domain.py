"""Run once the domain is known (English AND Arabic pages):
  1. Put it in tools/site.json, e.g. "baseUrl": "https://your-domain"
  2. From the site folder run:  python tools/build-ar.py   (only if you changed English text)
                                python tools/set-domain.py
Writes canonical, social and language-alternate (hreflang) URLs into every page,
plus sitemap.xml and robots.txt."""
import json, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base = json.load(open(os.path.join(root, "tools", "site.json")))["baseUrl"].rstrip("/")
if not base.startswith("https://"):
    raise SystemExit("Set baseUrl in tools/site.json to your https:// address first.")
names = ["index"] + [n[:-5] for n in sorted(os.listdir(os.path.join(root, "pages"))) if n.endswith(".html")]
def en(n): return base + "/" + ("" if n == "index" else "pages/" + n)
def ar(n): return base + "/ar/" + ("" if n == "index" else n)
urls = []
for lang in ("en", "ar"):
    for n in names:
        path = os.path.join(root, ("index.html" if n == "index" else "pages/" + n + ".html") if lang == "en" else os.path.join("ar", n + ".html"))
        if not os.path.exists(path): continue
        html = open(path, encoding="utf-8").read()
        url = en(n) if lang == "en" else ar(n)
        urls.append((en(n), ar(n)) if lang == "en" else None)
        block = ('<!-- seo:url (written by tools/set-domain.py) -->\n  <link rel="canonical" href="%s">\n  <meta property="og:url" content="%s">\n'
                 '  <link rel="alternate" hreflang="en" href="%s">\n  <link rel="alternate" hreflang="ar" href="%s">\n'
                 '  <link rel="alternate" hreflang="x-default" href="%s">\n  <!-- /seo:url -->') % (url, url, en(n), ar(n), en(n))
        if "<!-- seo:url" in html:
            html = re.sub(r"<!-- seo:url.*?<!-- /seo:url -->", lambda m: block, html, flags=re.S)
        else:
            html = html.replace("</head>", "  " + block + "\n</head>", 1)
        html = re.sub(r'(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(">)',
                      lambda m: m.group(1) + base + "/assets/images/og-image.jpg" + m.group(2), html)
        open(path, "w", encoding="utf-8", newline="\n").write(html)
urls = [u for u in urls if u]
xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n')
for e, a in urls:
    for u in (e, a):
        xml += ('  <url><loc>%s</loc>\n    <xhtml:link rel="alternate" hreflang="en" href="%s"/>\n    <xhtml:link rel="alternate" hreflang="ar" href="%s"/>\n  </url>\n') % (u, e, a)
xml += "</urlset>\n"
open(os.path.join(root, "sitemap.xml"), "w", newline="\n").write(xml)
open(os.path.join(root, "robots.txt"), "w", newline="\n").write("User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n" % base)
print("Done:", len(urls) * 2, "pages (English + Arabic)")

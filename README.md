# Progress With Purpose - website (English + Arabic)

## Languages
- English pages: `index.html` and `pages/*.html`. Arabic (right-to-left) pages: `ar/*.html`.
- The Arabic pages are generated from the English pages. All Arabic wording lives in `tools/ar_dict.json`
  (English sentence -> Arabic sentence). To change a sentence: change it in the English page, change its Arabic in
  `ar_dict.json`, then run `python tools/build-ar.py`. `python tools/build-ar.py --missing` lists English text without Arabic.
- WhatsApp messages (English + Arabic) are in `js/config.js` (and written into every button, so they work without JavaScript).
- Never edit files in `ar/` by hand: they are rebuilt from the English pages.

## Checking the website before you publish
    python tools/build-ar.py
    python tools/check-site.py      (broken links, WhatsApp/Instagram links, navigation, qualifications, Arabic coverage)

## Moving to your own domain
1. Add the domain to the Cloudflare Pages project (Custom domains).
2. Put it in `tools/site.json`:  { "baseUrl": "https://your-domain" }
3. Run `python tools/set-domain.py`  (writes canonical, hreflang, sitemap and robots for both languages), then upload again.

## Pages
Home, Online Coaching (services), Dubai 1:1, Results (dedicated page, data in `data/results.json`), About, Client App, Contact, Gallery, Privacy.
Full qualifications appear only on Home and About; every other page uses the short role line.

---
(Original notes below)

# Progress with Purpose by Mohamed Hany

A production-quality, multi-page static website for **Progress with Purpose by Mohamed Hany** (Musclemania Pro athlete & transformation specialist).

Designed to match the exact visual identity, colors, typography, and component styling of the client's official mobile and web application.

---

## 🚀 Live Demo & Folder Structure

```text
/
├── index.html                   # Home page
├── pages/
│   ├── services.html            # Online Coaching page built on the 6 Pillars
│   ├── about.html               # Coach Mohamed Hany biography, Musclemania titles, credentials, slideshow
│   ├── gallery.html             # Training photo gallery
│   ├── dubai.html               # 1:1 personal training in Dubai
│   ├── app-preview.html         # Interactive mobile app simulator (Home, Chat, Food Log, Notes, Profile)
│   ├── contact.html             # Two coaching routes with WhatsApp and Instagram links
│   └── privacy.html             # Privacy & Client Data Protection standards
├── css/
│   ├── site.css                 # >>> LOADED BY ALL PAGES: bundle of the files below. Rebuild with: python tools/build-css.py
│   ├── intro.css                # Logo intro colours (circle colour, ring colour)
│   ├── fonts.css                # Font stacks
│   ├── motion.css               # Photo mosaic, image reveals, app button, lightbox
│   ├── hero.css                 # Video hero, brand lockup, word-by-word text reveal
│   ├── responsive.css           # Phone / tablet / large-screen refinements
│   ├── variables.css            # Design tokens, color palette, typography, shadows, borders
│   ├── main.css                 # Base resets, header, nav, drawer, buttons, cards, footer, animations
│   ├── slideshow.css            # 5-image auto-rotating slideshows, transitions, dots, arrows, pause-on-hover
│   └── components.css           # 6 Pillars cards, macro calculator, phone simulator, service feature lists, FAQ
├── js/
│   ├── config.js                # >>> EDIT THIS: app store links, WhatsApp number and messages, Instagram
│   ├── motion.js                # Scroll progress, image reveals, parallax, lightbox, page cross-fade
│   ├── intro.js                 # Logo intro (home page, once per visit). Add ?intro to the URL to replay it
│   ├── hero.js                  # Hero reel: clip-01..11 in order, 0.6s crossfade, preloads only the next clip
│   ├── slideshow.js             # Vanilla JS slideshow engine with 3.5s timer, touch swipe, keyboard nav
│   ├── main.js                  # Sticky header, mobile drawer, scroll reveal, interactive macro calculator
│   └── app-preview.js           # Interactive phone mockup logic & chat response simulator
└── assets/
    ├── images/                  # Logos (transparent PNG), favicon, app icon, banner
    ├── photos/                  # Optimised coach photography used across the site
    ├── video/                   # Hero reel clips (clip-01.mp4 ... clip-11.mp4)
    └── fonts/                   # Self-hosted fonts
```

---

## 🎨 Design System Extracted from App

- **Background Palette**:
  - Base: `#080C15`
  - Elevated / Dock: `#101421` / `rgba(22, 25, 40, 0.85)`
  - Surface Cards: `#161928`
  - Hover Surface: `#1D2134`
- **Brand Accents**:
  - Primary Purple: `#7059AB` (Buttons, active pills, badges)
  - Logo Coral / Peach: `#EFA888`
  - Logo Teal / Cyan: `#4ED2C9`
- **Text Palette**:
  - Primary: `#F5F1E5` (Warm cream-white)
  - Secondary: `#A6A5B8` (Slate lavender)
  - Muted: `#747387`
- **Typography** (self-hosted in `assets/fonts`, declared in `css/fonts.css`):
  - Display / H1 / H2 / nav: `Anton` - ultra-condensed heavy caps
  - Wide labels, buttons, H3/H4: `Archivo Black`
  - Editorial accent: `Lora Italic`
  - Brush-script accent (hero word "Purpose"): `Yellowtail`, loaded from Google Fonts (falls back to Lora Italic if offline)
  - Body: `Inter`
  - To swap in your own licensed fonts, edit `css/fonts.css` and the `--font-*` variables in `css/variables.css`.

---

## ⚡ How to Run Locally

You can run this project locally with any static web server:

### Option 1: Using Python
```bash
python -m http.server 3000
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Option 2: Using Node.js (npx serve or http-server)
```bash
npx serve .
```
or
```bash
npx http-server -p 8080
```

### Option 3: Direct File Opening
Double click `index.html` in your file browser. All links and assets use relative paths (`./` and `../`), allowing it to work cleanly without a server.

---

## ☁️ Cloudflare Pages Deployment Steps

This site is 100% static (HTML, CSS, JS) with zero build steps or server dependencies, making it optimal for **Cloudflare Pages**.

### Method 1: Git Integration (Recommended)
1. Push this repository to **GitHub** or **GitLab**.
2. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and navigate to **Workers & Pages**.
3. Click **Create Application** &rarr; **Pages** &rarr; **Connect to Git**.
4. Select your repository.
5. In the **Build Settings**:
   - **Framework preset**: None
   - **Build command**: *(leave blank)*
   - **Build output directory**: `.` (or root directory)
6. Click **Save and Deploy**. Cloudflare Pages will build and deploy the website across Cloudflare's global edge network in seconds.

### Method 2: Direct Upload (No Git Required)
1. In Cloudflare Dashboard, go to **Workers & Pages** &rarr; **Create Application** &rarr; **Pages**.
2. Select **Upload Assets**.
3. Give your project a name (e.g. `progress-with-purpose`).
4. Drag and drop this folder directly into Cloudflare.
5. Click **Deploy site**.


---

## 🎬 Hero reel

`js/hero.js` plays `assets/video/clip-01.mp4 ... clip-11.mp4` in order and loops, with a 0.6 s crossfade.
One set of clips serves phones and computers. Only the current and next clip are loaded. To change the number of clips, edit `data-clips` in `index.html`.
Visitors who prefer reduced motion see the poster image.

## 📲 App, WhatsApp and Instagram settings

Edit `js/config.js`: store links, WhatsApp number, prefilled messages and Instagram.

## Domain

Put the address in `tools/site.json`, then run `python tools/set-domain.py` (adds canonical and social URLs, creates sitemap.xml).


## Logo intro (home page)

`js/intro.js` + `css/intro.css`: black screen, a dot grows into a round badge, the logo rotates in, the name fades up, then a circle in the website theme colour rises from the bottom and expands over the whole screen, and the home page loads with word-by-word text.
It plays **once per visit** (remembered per browser tab), never on other pages, and is skipped for reduced-motion users and deep links such as `index.html#results`. Tap anywhere to skip. Add `?intro` to the address to replay it.
Colours: `--intro-circle` (keep equal to the page background) and `--intro-ring` at the top of `css/intro.css`, then run `python tools/build-css.py`.

## Text animation

Every heading, paragraph, list item, caption, button label and footer text reveals word by word as it scrolls into view (`js/motion.js`, styles at the end of `css/polish.css`). Add `data-nosplit` to any element to exclude it.

## Contact

No pricing is shown anywhere. All calls to action lead to WhatsApp or Instagram:
Book a Free Orientation opens WhatsApp; Start Online Coaching and Contact for Packages open a WhatsApp / Instagram chooser. Numbers and messages live in `js/config.js`.

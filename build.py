#!/usr/bin/env python3
"""Build the Aussie Mavericks site: wraps every src/pages/*.html body in the shared
head, header and footer, and writes the finished pages to the project root.

Each page starts with one JSON comment line:
<!-- {"title": "...", "desc": "...", "nav": "tennis", "preload": "img/x.jpg"} -->

Run: python3 build.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
TICKETS = "https://www.district.in/events/world-tennis-league-season-5-buy-tickets"
EMAIL = "aussiemavericks.official@gmail.com"
INSTAGRAM = "https://www.instagram.com/aussiemavericks_kites"
FACEBOOK = "https://www.facebook.com/939426459247381"

NAV = [
    ("tennis", "tennis.html", "Tennis"),
    ("padel", "padel.html", "Padel"),
    ("golf", "golf.html", "Golf"),
    ("events", "events.html", "Events"),
    ("team", "team.html", "Team"),
    ("news", "news.html", "News & media"),
    ("gallery", "gallery.html", "Gallery"),
    ("about", "about.html", "About"),
    ("contact", "contact.html", "Contact"),
]

HEAD = """<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0A1417">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="img/hero-confetti.jpg">
<link rel="icon" href="img/crest.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://api.fontshare.com">
<link rel="preconnect" href="https://cdn.fontshare.com" crossorigin>
<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&f[]=switzer@400,500,600,700&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders:opsz,wght@10..72,700..900&family=Instrument+Serif:ital@0;1&display=swap">
{preload}<link rel="stylesheet" href="styles.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="page-{nav}">

<a class="skip" href="#main">Skip to content</a>
"""

def header(active):
    links = "\n".join(
        f'    <a href="{href}"{" aria-current=\"page\"" if key == active else ""}>{label}</a>'
        for key, href, label in NAV
    )
    return f"""
<header class="bar" id="bar">
  <a class="brand" href="index.html" aria-label="Aussie Mavericks home">
    <img src="img/crest.png" alt="" width="44" height="41">
    <span class="brand-word">Aussie<br>Mavericks</span>
  </a>
  <nav class="nav" id="nav" aria-label="Main">
{links}
  </nav>
  <a class="btn btn-ice bar-cta" href="{TICKETS}" target="_blank" rel="noopener">Tickets</a>
  <button class="menu" id="menu" aria-expanded="false" aria-controls="nav"><span></span><span></span><span class="sr">Menu</span></button>
</header>
"""

FOOTER = f"""
<footer class="foot">
  <div class="foot-big">
    <img src="img/crest.png" alt="Aussie Mavericks Kites crest" loading="lazy">
    <p>One team.<br>Three sports.</p>
  </div>
  <div class="foot-cols">
    <div>
      <h2>Sports</h2>
      <a href="tennis.html">Tennis</a><a href="padel.html">Padel</a><a href="golf.html">Golf</a>
    </div>
    <div>
      <h2>Club</h2>
      <a href="about.html">About</a><a href="team.html">Team</a><a href="events.html">Events</a><a href="news.html">News</a><a href="gallery.html">Gallery</a>
    </div>
    <div>
      <h2>Contact</h2>
      <a href="mailto:{EMAIL}">{EMAIL}</a>
      <span>Office hours 9:00 am to 5:00 pm</span>
      <a href="contact.html">Contact page</a>
    </div>
    <div>
      <h2>Follow</h2>
      <a href="{INSTAGRAM}" target="_blank" rel="noopener">Instagram</a>
      <a href="{FACEBOOK}" target="_blank" rel="noopener">Facebook</a>
    </div>
  </div>
  <div class="foot-row">
    <p>© 2026 Aussie Mavericks. All rights reserved.</p>
    <a href="privacy.html">Privacy policy</a>
    <a href="https://www.devstrum.com" target="_blank" rel="noopener">Developed by Devstrum</a>
  </div>
</footer>

<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/ScrollTrigger.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/SplitText.min.js" defer></script>
<script src="main.js" defer></script>
</body>
</html>
"""

# Crop points so cropped photos never cut off heads. img/focus.json is generated from
# face positions (macOS Vision); FOCUS_OVERRIDES wins where detection picked the wrong face.
FOCUS_OVERRIDES = {"court-player.jpg": "50% 30%"}

def apply_focus(html):
    path = ROOT / "img" / "focus.json"
    focus = json.loads(path.read_text()) if path.exists() else {}
    focus.update(FOCUS_OVERRIDES)
    def add(m):
        tag, name = m.group(0), m.group(1)
        if name not in focus or "style=" in tag:
            return tag
        return tag[:-1] + f' style="object-position:{focus[name]}">'
    return re.sub(r'<img\b[^>]*\bsrc="img/([^"]+)"[^>]*>', add, html)

def jpeg_width(path):
    """Width of a JPEG from its SOF header (no image libraries needed)."""
    data = path.read_bytes()
    i = 2
    while i < len(data):
        if data[i] != 0xFF:
            i += 1; continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(data[i + 7:i + 9], "big")
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return None

def apply_srcset(html):
    """Phones get the 1200px copy in img/sm/, larger screens the original."""
    def add(m):
        tag, name = m.group(0), m.group(1)
        small, full = ROOT / "img" / "sm" / name, ROOT / "img" / name
        if "srcset=" in tag or not small.exists():
            return tag
        w = jpeg_width(full)
        if not w:
            return tag
        return tag[:-1] + f' srcset="img/sm/{name} 1200w, img/{name} {w}w" sizes="100vw">'
    return re.sub(r'<img\b[^>]*\bsrc="img/([^"/]+\.jpg)"[^>]*>', add, html)

def build():
    for src in sorted((ROOT / "src" / "pages").glob("*.html")):
        text = src.read_text()
        m = re.match(r"\s*<!--\s*(\{.*?\})\s*-->\s*\n", text)
        if not m:
            raise SystemExit(f"{src.name}: first line must be the JSON meta comment")
        meta = json.loads(m.group(1))
        body = text[m.end():]
        body = re.sub(r"<!--#include ([\w-]+)-->",
                      lambda mm: (ROOT / "src" / "partials" / f"{mm.group(1)}.html").read_text().strip(), body)
        body = body.replace("{{TICKETS}}", TICKETS).replace("{{EMAIL}}", EMAIL)
        body = body.replace("{{INSTAGRAM}}", INSTAGRAM).replace("{{FACEBOOK}}", FACEBOOK)
        body = apply_focus(body)
        body = apply_srcset(body)
        preload = f'<link rel="preload" as="image" href="{meta["preload"]}">\n' if meta.get("preload") else ""
        page = (
            HEAD.format(title=meta["title"], desc=meta["desc"], nav=meta.get("nav", ""), preload=preload)
            + header(meta.get("nav", ""))
            + '\n<main id="main">\n' + body.strip() + "\n</main>\n"
            + FOOTER
        )
        (ROOT / src.name).write_text(page)
        print("built", src.name)

if __name__ == "__main__":
    build()

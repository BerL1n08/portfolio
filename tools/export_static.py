"""Export the Django site to plain static files for GitHub Pages (no server needed).

    python tools/export_static.py OUT_DIR --base /portfolio/ --tg https://t.me/username [--pages / /about/]

- renders each page with Django's test client (projects come from the database)
- rewrites root-relative links (/static/..., /about/) to relative ones, so the site works under any sub-path
- marks the contact form with data-tg: on the static site it opens Telegram with the message pre-filled
"""
import argparse
import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django  # noqa: E402

django.setup()

from django.core.management import call_command  # noqa: E402
from django.test import Client  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--base", default="/", help="URL path the site is served from, e.g. /portfolio/")
ap.add_argument("--tg", required=True, help="Telegram link that accepts ?text=, e.g. https://t.me/username")
ap.add_argument("--pages", nargs="+", default=["/"])
args = ap.parse_args()

out = Path(args.out).resolve()
if out.exists():
    shutil.rmtree(out)
out.mkdir(parents=True)

call_command("migrate", verbosity=0)
client = Client(HTTP_HOST="localhost")

for page in args.pages:
    resp = client.get(page)
    if resp.status_code != 200:
        sys.exit(f"{page} -> HTTP {resp.status_code}")
    html = resp.content.decode("utf-8")
    depth = len([p for p in page.split("/") if p])
    prefix = "../" * depth
    html = re.sub(r'\b(href|src|action)="/(?!/)', lambda m: f'{m.group(1)}="{prefix}', html)
    html = html.replace('href=""', 'href="./"')
    html = html.replace("<head>", f'<head>\n  <meta name="base" content="{args.base}" />', 1)
    html = html.replace('id="contactForm"', f'id="contactForm" data-tg="{args.tg}"')
    dest = out / page.strip("/") / "index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    print("page", page, "->", dest.relative_to(out))

shutil.copytree(ROOT / "core" / "static" / "core", out / "static" / "core")
(out / ".nojekyll").write_text("")
print("done:", out)

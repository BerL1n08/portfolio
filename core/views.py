import json
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_POST

from . import telegram
from .models import Message, Project, Skill

RATE_LIMIT = 3          # max messages
RATE_WINDOW = 10 * 60   # per 10 minutes, per IP

PAGES = [("home", "01"), ("projects", "02"), ("about", "03"), ("contact", "04")]
STATIC_DIR = Path(__file__).resolve().parent / "static" / "core"


def _asset_version():
    """Cache-busting: changes whenever CSS/JS files change, so browsers never use stale copies."""
    files = [STATIC_DIR / "css" / "style.css", STATIC_DIR / "js" / "main.js", STATIC_DIR / "js" / "i18n.js"]
    return str(int(max(f.stat().st_mtime for f in files if f.exists())))


def _render(request, page, **ctx):
    idx = [p for p, _ in PAGES].index(page)
    ctx.update(
        asset_ver=_asset_version(),
        owner=settings.OWNER,
        page=page,
        page_num=PAGES[idx][1],
        next_page=PAGES[(idx + 1) % len(PAGES)][0],
        project_count=Project.objects.filter(is_active=True).count(),
    )
    return render(request, f"core/{page}.html", ctx)


def home(request):
    return _render(request, "home", projects=Project.objects.filter(is_active=True)[:3])


def projects(request):
    return _render(request, "projects", projects=Project.objects.filter(is_active=True))


def about(request):
    return _render(request, "about", skills=Skill.objects.all())


def contact_page(request):
    return _render(request, "contact")


def _client_ip(request):
    fwd = request.META.get("HTTP_X_FORWARDED_FOR")
    return fwd.split(",")[0].strip() if fwd else request.META.get("REMOTE_ADDR", "")


@require_POST
def contact(request):
    try:
        data = json.loads(request.body or "{}")
    except ValueError:
        return JsonResponse({"ok": False, "error": "invalid"}, status=400)

    # Honeypot: bots fill hidden fields
    if data.get("website"):
        return JsonResponse({"ok": True})

    name = str(data.get("name", "")).strip()[:100]
    contact_info = str(data.get("contact", "")).strip()[:150]
    text = str(data.get("message", "")).strip()[:3000]
    if len(name) < 2 or len(contact_info) < 3 or len(text) < 5:
        return JsonResponse({"ok": False, "error": "invalid"}, status=400)

    key = f"contact-rl:{_client_ip(request)}"
    count = cache.get(key, 0)
    if count >= RATE_LIMIT:
        return JsonResponse({"ok": False, "error": "ratelimit"}, status=429)
    cache.set(key, count + 1, RATE_WINDOW)

    msg = Message.objects.create(name=name, contact=contact_info, text=text)
    if telegram.send_contact_message(name, contact_info, text):
        msg.sent_to_telegram = True
        msg.save(update_fields=["sent_to_telegram"])

    return JsonResponse({"ok": True})

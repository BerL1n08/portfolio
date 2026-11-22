"""Send contact-form messages to the owner's Telegram via a bot."""
import json
import logging
import urllib.error
import urllib.request
from html import escape

from django.conf import settings

log = logging.getLogger(__name__)


def is_configured() -> bool:
    return bool(settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_CHAT_ID)


def send_contact_message(name: str, contact: str, text: str) -> bool:
    if not is_configured():
        log.warning("Telegram bot not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID).")
        return False

    body = (
        "📩 <b>Portfoliodan yangi xabar</b>\n\n"
        f"👤 <b>Ism:</b> {escape(name)}\n"
        f"📞 <b>Aloqa:</b> {escape(contact)}\n\n"
        f"💬 {escape(text)}"
    )
    url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = json.dumps(
        {"chat_id": settings.TELEGRAM_CHAT_ID, "text": body, "parse_mode": "HTML"}
    ).encode()
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return json.loads(resp.read()).get("ok", False)
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        log.error("Telegram send failed: %s", exc)
        return False

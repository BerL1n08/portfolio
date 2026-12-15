from urllib.parse import quote

from django.contrib.staticfiles import finders
from django.db import models
from django.templatetags.static import static
from django.utils.text import slugify


class Project(models.Model):
    KIND_WEB = "web"
    KIND_BOT = "bot"
    KIND_CHOICES = [(KIND_WEB, "Veb-sayt"), (KIND_BOT, "Telegram bot")]

    title = models.CharField("Nomi", max_length=120)
    kind = models.CharField("Turi", max_length=10, choices=KIND_CHOICES, default=KIND_WEB)
    category = models.CharField("Kategoriya (qisqa)", max_length=60, blank=True, help_text="Masalan: E-COMMERCE")
    icon = models.CharField("Emoji/ikonka", max_length=8, default="🚀")
    desc_uz = models.TextField("Tavsif (UZ)")
    desc_en = models.TextField("Description (EN)")
    desc_ru = models.TextField("Описание (RU)")
    tags = models.CharField("Texnologiyalar (vergul bilan)", max_length=200, help_text="Masalan: Django, DRF, React")
    image = models.ImageField("Skrinshot (ixtiyoriy)", upload_to="projects/", blank=True)
    live_url = models.URLField("Havola (sayt yoki t.me/bot)", blank=True)
    github_url = models.URLField("GitHub havolasi", blank=True)
    order = models.PositiveIntegerField("Tartib", default=0)
    is_active = models.BooleanField("Ko'rsatilsin", default=True)

    class Meta:
        ordering = ["order", "-id"]
        verbose_name = "Loyiha"
        verbose_name_plural = "Loyihalar"

    def __str__(self):
        return self.title

    @property
    def tag_list(self):
        return [t.strip() for t in self.tags.split(",") if t.strip()]

    @property
    def is_bot(self):
        return self.kind == self.KIND_BOT

    @property
    def bot_handle(self):
        return "@" + self.live_url.rstrip("/").rsplit("/", 1)[-1] if self.is_bot and self.live_url else ""

    @property
    def preview_url(self):
        """Uploaded screenshot, or an automatic live screenshot for websites."""
        if self.image:
            return self.image.url
        shot = f"core/img/projects/{slugify(self.title)}.webp"
        if finders.find(shot):  # repodagi statik skrinshot (GitHub Pages'da ham ishlaydi)
            return static(shot)
        if self.kind == self.KIND_WEB and self.live_url:
            return f"https://s0.wp.com/mshots/v1/{quote(self.live_url, safe='')}?w=900&h=560"
        return ""


class Skill(models.Model):
    name = models.CharField("Nomi", max_length=60)
    percent = models.PositiveSmallIntegerField("Foiz", default=80)
    order = models.PositiveIntegerField("Tartib", default=0)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Ko'nikma"
        verbose_name_plural = "Ko'nikmalar"

    def __str__(self):
        return f"{self.name} — {self.percent}%"


class Message(models.Model):
    name = models.CharField("Ism", max_length=100)
    contact = models.CharField("Aloqa (tel/telegram/email)", max_length=150)
    text = models.TextField("Xabar")
    sent_to_telegram = models.BooleanField("Telegramga yuborildi", default=False)
    created_at = models.DateTimeField("Vaqt", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Xabar"
        verbose_name_plural = "Xabarlar"

    def __str__(self):
        return f"{self.name}: {self.text[:40]}"

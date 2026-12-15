from django.db import migrations
from django.db.models import F

GITHUB = "https://github.com/BerL1n08/kumush-hovli"

KUMUSH = dict(
    title="Kumush Hovli", kind="web", category="BOOKING", icon="🏨",
    tags="Python, Django, PostgreSQL, JavaScript, Telegram API",
    github_url=GITHUB,
    desc_uz="Buxorodagi mehmon uyi uchun onlayn bron tizimi: band sanalar kalendari, akkaunt va \"Mening bronlarim\", egasi uchun admin panel, Telegram xabarnoma, 3 til.",
    desc_en="Online booking system for a Bukhara guest house: availability calendar, guest accounts with \"My bookings\", owner admin panel, Telegram alerts, 3 languages.",
    desc_ru="Система онлайн-бронирования для гестхауса в Бухаре: календарь занятости, аккаунты гостей и «Мои брони», админ-панель, уведомления в Telegram, 3 языка.",
)


def add(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    if Project.objects.filter(github_url=GITHUB).exists():
        return
    Project.objects.filter(order__gte=1).update(order=F("order") + 1)  # IMax Mobile'dan keyin
    Project.objects.create(order=1, **KUMUSH)


def remove(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    Project.objects.filter(github_url=GITHUB).delete()
    Project.objects.filter(order__gt=1).update(order=F("order") - 1)


class Migration(migrations.Migration):
    dependencies = [("core", "0004_imax_mobile")]
    operations = [migrations.RunPython(add, remove)]

from django.db import migrations
from django.db.models import F

IMAX = dict(
    title="IMax Mobile", kind="web", category="E-COMMERCE", icon="📱",
    tags="Python, Django, Telegram API, Render",
    live_url="https://imax-mobile.onrender.com/",
    desc_uz="Premium mobil aksessuarlar internet-do'koni: g'iloflar, quvvatlagichlar va quloqchinlar — buyurtma va O'zbekiston bo'ylab yetkazib berish bilan.",
    desc_en="An online store for premium phone accessories: cases, chargers and earphones, with ordering and delivery across Uzbekistan.",
    desc_ru="Интернет-магазин премиальных мобильных аксессуаров: чехлы, зарядки и наушники — с заказом и доставкой по Узбекистану.",
)


def add(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    if Project.objects.filter(live_url=IMAX["live_url"]).exists():
        return
    Project.objects.update(order=F("order") + 1)  # IMax Mobile goes first
    Project.objects.create(order=0, **IMAX)


def remove(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    Project.objects.filter(live_url=IMAX["live_url"]).delete()
    Project.objects.filter(order__gt=0).update(order=F("order") - 1)


class Migration(migrations.Migration):
    dependencies = [("core", "0003_real_projects")]
    operations = [migrations.RunPython(add, remove)]

from django.db import migrations

UPDATES = {
    "https://online-school-r6fu.onrender.com/": dict(
        category="VIRTUAL CLASSROOM", tags="Node.js, Express, Socket.IO, WebRTC",
        desc_uz="Video, chat va ekran ulashish bor jonli onlayn dars xonasi.",
        desc_en="Real-time virtual classroom with video, chat and screen sharing.",
        desc_ru="Виртуальный класс в реальном времени: видео, чат и демонстрация экрана.",
    ),
    "https://globevia.onrender.com/": dict(
        tags="React, Vite, Tailwind CSS",
        desc_uz="Turlar, aviachipta va mehmonxona qidiruvi hamda virtual sayrlar bor sayohat sayti (frontend demo).",
        desc_en="Travel site with tours, flight and hotel search, and virtual visits (front-end demo).",
        desc_ru="Сайт о путешествиях: туры, поиск авиабилетов и отелей, виртуальные прогулки (фронтенд-демо).",
    ),
}


def fix(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    for url, data in UPDATES.items():
        Project.objects.filter(live_url=url).update(**data)


class Migration(migrations.Migration):
    dependencies = [("core", "0006_kumush_hovli_live")]
    operations = [migrations.RunPython(fix, migrations.RunPython.noop)]

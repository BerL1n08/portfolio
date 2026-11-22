from django.db import migrations, models

PROJECTS = [
    dict(
        title="AURA Shop", kind="web", category="E-COMMERCE", icon="🛍️",
        tags="HTML, CSS, JavaScript", live_url="https://berl1n08.github.io/AURA-shop/",
        desc_uz="Premium elektronika va texnologiyalar uchun zamonaviy internet-do'kon.",
        desc_en="Next-gen online store for premium electronics and tech.",
        desc_ru="Современный интернет-магазин премиальной электроники и техники.",
    ),
    dict(
        title="Weather Now", kind="web", category="WEATHER APP", icon="🌤️",
        tags="JavaScript, Weather API, CSS", live_url="https://berl1n08.github.io/weather-now/",
        desc_uz="Shahar qidiruvi, soatlik va kunlik prognoz, namlik va shamol ko'rsatkichlari bilan ob-havo ilovasi.",
        desc_en="Weather app with city search, hourly & daily forecast, humidity and wind.",
        desc_ru="Приложение погоды: поиск города, почасовой и дневной прогноз, влажность и ветер.",
    ),
    dict(
        title="Online School", kind="web", category="E-LEARNING", icon="🎓",
        tags="Python, Django, Render", live_url="https://online-school-r6fu.onrender.com/",
        desc_uz="Kurslar va o'quvchilar uchun onlayn ta'lim platformasi.",
        desc_en="Online education platform for courses and students.",
        desc_ru="Онлайн-платформа обучения для курсов и учеников.",
    ),
    dict(
        title="President Game", kind="bot", category="TELEGRAM GAME", icon="🎮",
        tags="Python, Telegram Bot API", live_url="https://t.me/World_President_Game",
        desc_uz="Telegram ichidagi global strategik o'yin — davlat prezidenti bo'lib o'ynang.",
        desc_en="Global strategy game inside Telegram — play as a country's president.",
        desc_ru="Глобальная стратегическая игра в Telegram — играйте за президента страны.",
    ),
    dict(
        title="Gentleman Barber", kind="bot", category="BOOKING BOT", icon="💈",
        tags="Python, Telegram Bot API", live_url="https://t.me/BarberJasurbot",
        desc_uz="Sartaroshxona uchun onlayn navbat va buyurtma qabul qiluvchi Telegram bot.",
        desc_en="Telegram bot for barbershop online booking and appointments.",
        desc_ru="Telegram-бот для онлайн-записи в барбершоп.",
    ),
    dict(
        title="Globevia", kind="web", category="TRAVEL PLATFORM", icon="🌍",
        tags="Python, Django, Render", live_url="https://globevia.onrender.com/",
        desc_uz="Dunyoni o'zingizcha kashf eting — sayohat va yo'nalishlar platformasi.",
        desc_en="Explore the world your way — a travel & destinations platform.",
        desc_ru="Открывайте мир по-своему — платформа путешествий и направлений.",
    ),
]


def load(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    Project.objects.all().delete()
    for i, data in enumerate(PROJECTS):
        Project.objects.create(order=i, **data)


class Migration(migrations.Migration):
    dependencies = [("core", "0002_seed_data")]
    operations = [
        migrations.AddField(
            model_name="project", name="kind",
            field=models.CharField(choices=[("web", "Veb-sayt"), ("bot", "Telegram bot")], default="web", max_length=10, verbose_name="Turi"),
        ),
        migrations.AddField(
            model_name="project", name="category",
            field=models.CharField(blank=True, help_text="Masalan: E-COMMERCE", max_length=60, verbose_name="Kategoriya (qisqa)"),
        ),
        migrations.AlterField(
            model_name="project", name="image",
            field=models.ImageField(blank=True, upload_to="projects/", verbose_name="Skrinshot (ixtiyoriy)"),
        ),
        migrations.AlterField(
            model_name="project", name="live_url",
            field=models.URLField(blank=True, verbose_name="Havola (sayt yoki t.me/bot)"),
        ),
        migrations.RunPython(load, migrations.RunPython.noop),
    ]

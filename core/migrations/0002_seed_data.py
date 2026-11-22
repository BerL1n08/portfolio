from django.db import migrations

PROJECTS = [
    ("E-Commerce Platform", "🛒", "Django, DRF, React, PostgreSQL",
     "Savat, Click/Payme to'lovlari, buyurtmalarni kuzatish va admin panelga ega internet-do'kon.",
     "Online store with cart, Click/Payme payments, order tracking and admin panel.",
     "Интернет-магазин с корзиной, оплатой Click/Payme, отслеживанием заказов и админкой."),
    ("CRM Dashboard", "📊", "Django, Celery, Redis, Chart.js",
     "Analitika, rollar va hisobotlarga ega mijozlarni boshqarish tizimi.",
     "Customer management system with analytics, roles and reports.",
     "CRM-система с аналитикой, ролями и отчётами."),
    ("Smart Order Bot", "🤖", "Aiogram, Django, PostgreSQL",
     "Restoranlar uchun Telegram buyurtma bot, Django admin bilan bog'langan.",
     "Telegram ordering bot for restaurants, connected to a Django admin.",
     "Telegram-бот для заказов в ресторанах, связанный с Django-админкой."),
    ("Learning Platform", "📚", "Django, React, Docker",
     "Kurslar, video darslar, testlar va o'quvchi progressiga ega o'quv platformasi.",
     "LMS with courses, video lessons, quizzes and student progress.",
     "Образовательная платформа с курсами, видеоуроками, тестами и прогрессом."),
    ("REST API Service", "⚡", "Django REST, JWT, Swagger",
     "JWT autentifikatsiya va Swagger hujjatlariga ega mobil ilova uchun API.",
     "API for a mobile app with JWT authentication and Swagger docs.",
     "API для мобильного приложения с JWT-аутентификацией и Swagger."),
    ("News Portal", "📰", "Django, i18n, Nginx",
     "Kategoriyalar, izohlar va SEO bilan ko'p tilli yangiliklar sayti.",
     "Multilingual news site with categories, comments and SEO.",
     "Многоязычный новостной сайт с категориями, комментариями и SEO."),
]

SKILLS = [
    ("Python", 92), ("Django / DRF", 90), ("PostgreSQL", 85), ("JavaScript", 86),
    ("React", 80), ("HTML / CSS / Tailwind", 92), ("Docker / Linux", 75), ("Git / GitHub", 88),
]


def seed(apps, schema_editor):
    Project = apps.get_model("core", "Project")
    Skill = apps.get_model("core", "Skill")
    for i, (title, icon, tags, uz, en, ru) in enumerate(PROJECTS):
        Project.objects.create(title=title, icon=icon, tags=tags, desc_uz=uz, desc_en=en, desc_ru=ru,
                               github_url="https://github.com/", order=i)
    for i, (name, pct) in enumerate(SKILLS):
        Skill.objects.create(name=name, percent=pct, order=i)


def unseed(apps, schema_editor):
    apps.get_model("core", "Project").objects.all().delete()
    apps.get_model("core", "Skill").objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]
    operations = [migrations.RunPython(seed, unseed)]

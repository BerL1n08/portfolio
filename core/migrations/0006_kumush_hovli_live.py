from django.db import migrations

GITHUB = "https://github.com/BerL1n08/kumush-hovli"
LIVE = "https://berl1n08.github.io/kumush-hovli/"


def set_live(apps, schema_editor):
    apps.get_model("core", "Project").objects.filter(github_url=GITHUB).update(live_url=LIVE)


def unset_live(apps, schema_editor):
    apps.get_model("core", "Project").objects.filter(github_url=GITHUB).update(live_url="")


class Migration(migrations.Migration):
    dependencies = [("core", "0005_kumush_hovli")]
    operations = [migrations.RunPython(set_live, unset_live)]

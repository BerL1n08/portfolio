from django.contrib import admin

from .models import Message, Project, Skill


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "kind", "category", "live_url", "order", "is_active")
    list_editable = ("order", "is_active")
    search_fields = ("title", "tags")


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ("name", "percent", "order")
    list_editable = ("percent", "order")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("name", "contact", "short_text", "sent_to_telegram", "created_at")
    list_filter = ("sent_to_telegram",)
    readonly_fields = ("name", "contact", "text", "sent_to_telegram", "created_at")

    @admin.display(description="Xabar")
    def short_text(self, obj):
        return obj.text[:60]

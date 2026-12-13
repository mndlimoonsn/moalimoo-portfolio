from django.contrib import admin

from .models import Project, ProjectImage, SiteProfile, Skill


class ProjectImageInline(admin.TabularInline):
    model = ProjectImage
    extra = 1
    fields = ("image", "caption", "sort_order")


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "status", "featured", "category", "sort_order", "publication_date", "updated_at")
    list_filter = ("status", "featured", "category")
    search_fields = ("title", "short_description", "full_description", "technologies")
    list_editable = ("status", "featured", "sort_order")
    prepopulated_fields = {"slug": ("title",)}
    date_hierarchy = "publication_date"
    inlines = [ProjectImageInline]
    fieldsets = (
        ("Project", {"fields": ("title", "slug", "short_description", "full_description", "category", "technologies")}),
        ("Images", {"fields": ("cover_image",)}),
        ("Links", {"fields": ("github_url", "demo_url")}),
        ("Publishing", {"fields": ("status", "featured", "publication_date", "sort_order")}),
    )


@admin.register(SiteProfile)
class SiteProfileAdmin(admin.ModelAdmin):
    fieldsets = (
        ("Introduction", {"fields": ("name", "role", "intro", "about")}),
        ("Contact", {"fields": ("email", "github_url", "linkedin_url", "website_url")}),
    )

    def has_add_permission(self, request):
        return not SiteProfile.objects.exists()


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "sort_order")
    list_editable = ("category", "sort_order")
    ordering = ("category", "sort_order", "name")


admin.site.site_header = "Portfolio studio"
admin.site.site_title = "Portfolio admin"
admin.site.index_title = "Manage your portfolio"

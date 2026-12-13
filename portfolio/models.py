"""Database-backed content for the public portfolio."""
from django.core.validators import URLValidator
from django.db import models
from django.utils.text import slugify

from .validators import validate_portfolio_image


class SiteProfile(models.Model):
    name = models.CharField(max_length=100, default="Your Name")
    role = models.CharField(max_length=140, default="Software developer")
    intro = models.CharField(max_length=260, default="I build thoughtful, reliable digital experiences.")
    about = models.TextField(default="I enjoy turning practical problems into clear, useful software. This space is where I’ll share what I’m learning, how I work, and the projects I’m building.")
    email = models.EmailField(blank=True, help_text="Leave blank until you are ready to publish an address.")
    github_url = models.URLField(blank=True, validators=[URLValidator(schemes=["https"])] )
    linkedin_url = models.URLField(blank=True, validators=[URLValidator(schemes=["https"])] )
    website_url = models.URLField(blank=True, validators=[URLValidator(schemes=["https"])] )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "site profile"
        verbose_name_plural = "site profile"

    def __str__(self):
        return f"Profile — {self.name}"

    def save(self, *args, **kwargs):
        existing = type(self).objects.order_by("pk").first()
        if existing and self.pk != existing.pk:
            self.pk = existing.pk
            kwargs.pop("force_insert", None)
        elif existing is None and self.pk is None:
            self.pk = 1
        super().save(*args, **kwargs)
        type(self).objects.exclude(pk=self.pk).delete()


class Skill(models.Model):
    class Category(models.TextChoices):
        TECHNOLOGIES = "tech", "Technologies"
        DEVELOPMENT = "focus", "Development areas"

    name = models.CharField(max_length=70, unique=True)
    category = models.CharField(max_length=12, choices=Category.choices, default=Category.TECHNOLOGIES)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["category", "sort_order", "name"]

    def __str__(self):
        return self.name


def project_cover_upload_to(instance, filename):
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else "img"
    if extension not in {"jpg", "jpeg", "png", "webp", "gif"}:
        extension = "img"
    project_key = instance.pk or instance.slug or slugify(instance.title) or "new"
    return f"projects/{project_key}/cover.{extension}"


def project_screenshot_upload_to(instance, filename):
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else "img"
    if extension not in {"jpg", "jpeg", "png", "webp", "gif"}:
        extension = "img"
    project = instance.project
    project_key = project.pk or project.slug or slugify(project.title) or "new"
    image_key = slugify(filename.rsplit(".", 1)[0])[:50] or "screenshot"
    return f"projects/{project_key}/screenshots/{image_key}.{extension}"


class Project(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        ARCHIVED = "archived", "Archived"

    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    short_description = models.CharField(max_length=240)
    full_description = models.TextField(blank=True)
    cover_image = models.ImageField(upload_to=project_cover_upload_to, blank=True, validators=[validate_portfolio_image])
    technologies = models.CharField(max_length=300, blank=True, help_text="Separate technologies with commas.")
    category = models.CharField(max_length=70, blank=True)
    github_url = models.URLField(blank=True, validators=[URLValidator(schemes=["https"])] )
    demo_url = models.URLField(blank=True, validators=[URLValidator(schemes=["https"])] )
    featured = models.BooleanField(default=False)
    publication_date = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT)
    sort_order = models.PositiveSmallIntegerField(default=0, help_text="Lower numbers appear first.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "sort_order", "-publication_date", "title"]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title) or "project"
            candidate = base
            suffix = 2
            while type(self).objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                candidate = f"{base}-{suffix}"
                suffix += 1
            self.slug = candidate
        super().save(*args, **kwargs)

    @property
    def technology_list(self):
        return [item.strip() for item in self.technologies.split(",") if item.strip()]


class ProjectImage(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="screenshots")
    image = models.ImageField(upload_to=project_screenshot_upload_to, validators=[validate_portfolio_image])
    caption = models.CharField(max_length=140, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]
        verbose_name = "project screenshot"
        verbose_name_plural = "project screenshots"

    def __str__(self):
        return self.caption or f"Screenshot for {self.project}"

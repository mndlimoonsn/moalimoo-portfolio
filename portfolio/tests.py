from io import BytesIO
from tempfile import TemporaryDirectory
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from .models import Project, SiteProfile, Skill
from .validators import validate_portfolio_image


class PortfolioPageTests(TestCase):
    def test_home_renders_editable_profile_and_known_skills(self):
        response = self.client.get(reverse("home"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Your Name")
        self.assertContains(response, "Python")
        self.assertContains(response, "Django")
        self.assertContains(response, "Backend development")
        self.assertContains(response, "data-avatar")

    def test_svg_avatar_keeps_animation_hooks_and_world_switch_prompt(self):
        response = self.client.get(reverse("home"))
        for hook in ("face-head", "eye eye-left", "eye eye-right", "pupil", "blink-lid lid-left", "blink-lid lid-right", "mouth-happy", "mouth-sad", "mouth-surprised", "mouth-excited"):
            self.assertContains(response, hook)
        self.assertContains(response, "data-emotion=\"happy\"")
        self.assertContains(response, "CLICK ME TO")
        self.assertContains(response, "CHANGE WORLDS")

    def test_skill_buttons_have_individual_identity_art(self):
        response = self.client.get(reverse("home"))
        for skill in ("python", "django", "backend-development", "frontend-development", "web-development"):
            self.assertContains(response, f'data-skill-effect="{skill}"')
            self.assertContains(response, 'class="skill-art"')

    def test_only_published_projects_are_public(self):
        Project.objects.create(title="Draft work", short_description="Not ready yet", status=Project.Status.DRAFT)
        Project.objects.create(title="Shared work", short_description="Ready to share", status=Project.Status.PUBLISHED)

        response = self.client.get(reverse("home"))

        self.assertContains(response, "Shared work")
        self.assertNotContains(response, "Draft work")

    def test_project_description_and_external_links_render_in_dialog(self):
        Project.objects.create(
            title="A careful project",
            short_description="A concise summary",
            full_description="The longer story.",
            github_url="https://github.com/example/project",
            demo_url="https://example.com/demo",
            status=Project.Status.PUBLISHED,
        )

        response = self.client.get(reverse("home"))

        self.assertContains(response, "The longer story.")
        self.assertContains(response, "https://github.com/example/project")
        self.assertContains(response, "https://example.com/demo")

    def test_profile_is_singleton_when_edited(self):
        profile = SiteProfile.objects.get(pk=1)
        profile.name = "Updated Name"
        profile.save()
        SiteProfile.objects.create(pk=2, name="Second profile")

        self.assertEqual(SiteProfile.objects.count(), 1)
        self.assertEqual(SiteProfile.objects.first().name, "Second profile")


class ProjectManagementTests(TestCase):
    def test_admin_requires_authentication_and_exposes_project_management(self):
        add_url = reverse("admin:portfolio_project_add")
        anonymous_response = self.client.get(add_url)
        self.assertEqual(anonymous_response.status_code, 302)
        self.assertIn(reverse("admin:login"), anonymous_response.url)

        user = get_user_model().objects.create_superuser(username="editor", email="editor@example.test", password="safe-test-password")
        self.client.force_login(user)
        editor_response = self.client.get(add_url)

        self.assertEqual(editor_response.status_code, 200)
        self.assertContains(editor_response, "/static/admin/css/base.css")
        for field in ("short_description", "full_description", "cover_image", "technologies", "github_url", "demo_url", "featured", "publication_date", "status", "sort_order"):
            self.assertContains(editor_response, f'name="{field}"')

    def test_admin_can_create_edit_and_delete_a_project(self):
        user = get_user_model().objects.create_superuser(username="project-editor", email="project@example.test", password="safe-test-password")
        self.client.force_login(user)
        inline = {
            "screenshots-TOTAL_FORMS": "1",
            "screenshots-INITIAL_FORMS": "0",
            "screenshots-MIN_NUM_FORMS": "0",
            "screenshots-MAX_NUM_FORMS": "1000",
            "screenshots-0-image": self.make_png("screenshot.png", (130, 170, 150)),
            "screenshots-0-caption": "",
            "screenshots-0-sort_order": "0",
        }
        project_data = {
            "title": "Admin-managed project",
            "slug": "admin-managed-project",
            "short_description": "A real portfolio entry",
            "full_description": "Project details managed through the authenticated admin.",
            "technologies": "Python, Django",
            "category": "Web app",
            "github_url": "",
            "demo_url": "",
            "publication_date": "",
            "status": Project.Status.PUBLISHED,
            "sort_order": "1",
            "cover_image": self.make_png("cover.png", (110, 130, 170)),
            **inline,
        }
        with TemporaryDirectory() as media_dir, override_settings(MEDIA_ROOT=media_dir):
            add_response = self.client.post(reverse("admin:portfolio_project_add"), project_data)
            if add_response.status_code != 302:
                form_errors = add_response.context["adminform"].form.errors
                inline_errors = add_response.context["inline_admin_formsets"][0].formset.errors
                self.fail(f"Admin project form did not save: {form_errors}; inline errors: {inline_errors}")
            project = Project.objects.get(slug="admin-managed-project")
            self.assertEqual(project.status, Project.Status.PUBLISHED)
            old_cover_path = Path(project.cover_image.path)
            old_screenshot_path = Path(project.screenshots.get().image.path)
            self.assertTrue(old_cover_path.is_file())
            self.assertTrue(old_screenshot_path.is_file())

            project_data["title"] = "Updated project"
            project_data["slug"] = "admin-managed-project"
            project_data["cover_image"] = self.make_png("replacement.png", (90, 150, 180))
            project_data["screenshots-0-image"] = self.make_png("replacement-shot.png", (90, 150, 180))
            project_data["screenshots-TOTAL_FORMS"] = "2"
            project_data["screenshots-INITIAL_FORMS"] = "1"
            project_data["screenshots-0-id"] = str(project.screenshots.get().pk)
            project_data["screenshots-1-id"] = ""
            project_data["screenshots-1-image"] = ""
            project_data["screenshots-1-caption"] = ""
            project_data["screenshots-1-sort_order"] = "0"
            edit_response = self.client.post(reverse("admin:portfolio_project_change", args=[project.pk]), project_data)
            self.assertEqual(edit_response.status_code, 302)
            project.refresh_from_db()
            self.assertEqual(project.title, "Updated project")
            replacement_cover_path = Path(project.cover_image.path)
            replacement_screenshot_path = Path(project.screenshots.get().image.path)
            self.assertTrue(replacement_cover_path.is_file())
            self.assertTrue(replacement_screenshot_path.is_file())
            self.assertFalse(old_cover_path.exists())
            self.assertFalse(old_screenshot_path.exists())

            delete_url = reverse("admin:portfolio_project_delete", args=[project.pk])
            delete_response = self.client.post(delete_url, {"post": "yes"})
            self.assertEqual(delete_response.status_code, 302)
            self.assertFalse(Project.objects.filter(pk=project.pk).exists())
            self.assertFalse(replacement_cover_path.exists())
            self.assertFalse(replacement_screenshot_path.exists())

    @staticmethod
    def make_png(name, color):
        buffer = BytesIO()
        Image.new("RGB", (40, 30), color=color).save(buffer, format="PNG")
        return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")

    def test_upload_validator_accepts_real_png_and_rejects_non_image(self):
        buffer = BytesIO()
        Image.new("RGB", (40, 30), color=(100, 120, 140)).save(buffer, format="PNG")
        valid = SimpleUploadedFile("preview.png", buffer.getvalue(), content_type="image/png")
        validate_portfolio_image(valid)

        invalid = SimpleUploadedFile("not-an-image.png", b"not an image", content_type="image/png")
        with self.assertRaises(ValidationError):
            validate_portfolio_image(invalid)

    def test_skill_admin_data_is_configurable(self):
        Skill.objects.update_or_create(name="Python", defaults={"category": "tech", "sort_order": 4})
        self.assertEqual(Skill.objects.get(name="Python").sort_order, 4)

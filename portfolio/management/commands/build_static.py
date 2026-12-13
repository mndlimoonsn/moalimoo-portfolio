"""Export the rendered portfolio as a folder of static website files."""

import shutil
from pathlib import Path

from django.conf import settings
from django.core.management import BaseCommand, CommandError, call_command
from django.test import Client


class Command(BaseCommand):
    help = "Render the portfolio into a static site folder for hosting."

    def add_arguments(self, parser):
        parser.add_argument(
            "--output",
            default=str(settings.BASE_DIR / "dist"),
            help="Destination folder (default: ./dist).",
        )

    def handle(self, *args, **options):
        output = Path(options["output"]).expanduser().resolve()
        base_dir = settings.BASE_DIR.resolve()

        if output == base_dir or output in base_dir.parents:
            raise CommandError("Choose a separate output folder, such as ./dist.")
        protected_sources = (
            base_dir / "portfolio",
            base_dir / "portfolio_site",
            base_dir / "templates",
        )
        if any(output == source or source in output.parents for source in protected_sources):
            raise CommandError("The output folder cannot be inside the Django source folders.")

        try:
            call_command("migrate", interactive=False, verbosity=0)
            allowed_hosts = [
                host for host in settings.ALLOWED_HOSTS if host and host != "*" and not host.startswith(".")
            ]
            host = allowed_hosts[0] if allowed_hosts else "localhost"
            response = Client().get("/", secure=True, HTTP_HOST=host)
        except Exception as exc:
            raise CommandError(f"Could not render the portfolio: {exc}") from exc

        if response.status_code != 200:
            raise CommandError(f"The portfolio returned HTTP {response.status_code}; static export stopped.")

        static_source = base_dir / "portfolio" / "static" / "portfolio"
        if not static_source.is_dir():
            raise CommandError(f"Portfolio assets were not found at {static_source}.")

        output.mkdir(parents=True, exist_ok=True)
        self._remove(output / "index.html")
        self._remove(output / "_headers")
        self._remove(output / "static" / "portfolio")
        self._remove(output / "media")

        (output / "index.html").write_bytes(response.content)
        shutil.copytree(
            static_source,
            output / "static" / "portfolio",
            ignore=shutil.ignore_patterns(".DS_Store", "__MACOSX"),
        )

        media_source = Path(settings.MEDIA_ROOT)
        media_destination = output / "media"
        if media_source.is_dir():
            shutil.copytree(
                media_source,
                media_destination,
                ignore=shutil.ignore_patterns(".DS_Store", "__MACOSX"),
            )
        else:
            media_destination.mkdir(parents=True, exist_ok=True)

        (output / "_headers").write_text(
            "/*\n"
            "  X-Content-Type-Options: nosniff\n"
            "  Referrer-Policy: strict-origin-when-cross-origin\n"
            "  X-Frame-Options: DENY\n",
            encoding="utf-8",
        )
        self.stdout.write(self.style.SUCCESS(f"Static site ready at {output}"))

    @staticmethod
    def _remove(path):
        if path.is_symlink() or path.is_file():
            path.unlink()
        elif path.is_dir():
            shutil.rmtree(path)

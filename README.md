# Personal Portfolio

A Django portfolio with two visual themes, a reactive illustrated avatar, and authenticated database-backed content management.

## Run locally

Python 3.12 or newer is recommended. From this folder:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export DJANGO_DEBUG=1
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Open `http://127.0.0.1:8000/`. The avatar toggles Normal and Matrix mode. Your selected mode is saved in this browser. The admin is at `http://127.0.0.1:8000/admin/`.

The first migration adds editable profile defaults and the five skills supplied in the brief. It does not create example projects or personal contact details.

## Manage the portfolio

Sign in at `/admin/` with the superuser created above.

- **Site profile** controls the name, role, introduction, about text, email, and optional HTTPS profile links.
- **Projects** supports drafts, publishing, archiving, cover images, descriptions, categories, comma-separated technologies, GitHub/demo links, featured status, publication dates, ordering, and multiple screenshots.
- Set project **Status** to Published for it to appear publicly. Featured projects appear first; lower **Sort order** numbers appear before higher numbers.
- **Skills** lets you add and reorder technologies and development areas. The initial list contains only the areas from the brief.

Project and screenshot uploads accept JPEG, PNG, WebP, or GIF images up to 8 MB and 40 megapixels. The Django admin enforces login, permissions, and CSRF protection. Uploaded files live in `media/` and are excluded from version control.

## Deploy as a static site (no VPS)

You can keep using Django on your computer to edit the portfolio, then export the finished page as static files for a static host. The exported site includes the current profile, published projects, skills, uploaded project images, and frontend assets.

1. Run the site locally and make your changes in `/admin/` as described above.
2. From this folder, run:

   ```sh
   DJANGO_DEBUG=1 python manage.py build_static
   ```

   The command creates or refreshes `dist/`. It runs any pending database migrations first, then writes `dist/index.html`, the required `dist/static/` assets, uploaded images in `dist/media/`, and hosting headers. You can choose another destination with `DJANGO_DEBUG=1 python manage.py build_static --output /path/to/folder`.
3. Deploy `dist/` to a static host. On Cloudflare Pages, either connect a GitHub repository that contains the generated `dist/` folder (leave the build command blank and set the output directory to `dist`), or choose Direct Upload and upload the `dist/` folder. Direct Upload requires a new upload for each update and that project type cannot later be changed to Git integration. The published folder must have `index.html` at its top level. No Python server, database, or migrations are needed on the host.

The deployed site does not include Django's `/admin/`. To change content later, edit it in your local admin, run `DJANGO_DEBUG=1 python manage.py build_static` again, then upload or deploy the refreshed `dist/` folder. This project's SQLite database is local and is not included in the static export. If the local database has no profile or projects yet, add them in the admin before building. A custom domain can be connected in your Pages project settings; registering or renewing the domain may still cost money even when hosting is free.

Cloudflare's documentation: [deploy a static HTML site](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) and [connect a custom domain](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Production setup

Set `DJANGO_SECRET_KEY` to a unique secret and configure `DJANGO_ALLOWED_HOSTS` as a comma-separated host list. Keep `DJANGO_DEBUG` unset or set it to `0`. HTTPS redirects and one-year HSTS are on in production by default; set `DJANGO_SECURE_HSTS_SECONDS=0` during a phased TLS rollout. If TLS terminates at a reverse proxy, set `DJANGO_TRUST_X_FORWARDED_PROTO=1` only when that proxy overwrites `X-Forwarded-Proto`. Enable `DJANGO_HSTS_INCLUDE_SUBDOMAINS=1` or `DJANGO_HSTS_PRELOAD=1` only when every affected subdomain is HTTPS-only. Run migrations and `python manage.py collectstatic`, then serve `staticfiles/` and `media/` through your production web server or object storage. The included SQLite database is suitable for a small single-instance portfolio; use PostgreSQL if the deployment needs multiple app instances or stronger operational guarantees. Configure HTTPS and backups for the database and uploaded media.

## Avatar

The avatar is a custom animated inline SVG personalized from the supplied portrait. Keep that SVG as the character; do not replace it with a static photo or a 3D model. It continues to support cursor-tracking eyes, blinking, happy/sad/surprised/excited/curious expressions, idle emotion changes, and theme-synchronized transitions. The SVG itself also renders as a still portrait if scripts or advanced rendering features are unavailable; no WebGL is required.

The avatar drawing is in `templates/portfolio/home.html`. Its existing SVG classes and data-emotion names are used by `portfolio/static/portfolio/js/avatar.js` and the theme styles. Preserve those hooks and the `data-avatar` button when refining the illustration. The photo is a visual reference only and is not shipped as a site asset.

## Verify

```sh
DJANGO_DEBUG=1 python manage.py check
DJANGO_DEBUG=1 python manage.py test
node --test frontend-tests/interactions.test.mjs
```

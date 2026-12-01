# Warehouse Management System

A responsive React + TypeScript frontend for the Warehouse Management System assessment. The interface connects to the Django REST API for warehouse inspection, pallet movement, seven-day occupancy history, shuttle status, and role-aware account administration.

## Repositories and hosting

- Frontend source: https://github.com/ThePranav7/warehouse-management-ui
- Django API source and setup: https://github.com/ThePranav7/warehouse-management-api
- Hosted UI: https://warehouse-management-ui.onrender.com
- Hosted API base: https://warehouse-management-api-bk71.onrender.com
- API health check: https://warehouse-management-api-bk71.onrender.com/health/
- Browser login URL: https://warehouse-management-ui.onrender.com

The UI and API are deployed on Render and the API health endpoint returns {"status": "ok"}. The hosted UI uses the API above.

## Runtime

- Node.js 20 or newer
- Python 3.10 or newer for the API
- SQLite for local evaluation

## Start locally

1. Start the API from the API repository:

    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    Copy-Item .env.example .env
    python manage.py migrate --noinput

   Replace the three EVAL_*_PASSWORD placeholders with your own local disposable values, each 12–128 characters with no spaces. Copy the same values into the UI repository's local .env file so Playwright can sign in. Then run:

    python manage.py seed_demo
    python manage.py runserver 127.0.0.1:8000 --noreload

2. Start the UI from this repository:

    npm install
    Copy-Item .env.example .env
    npm start

   The UI opens at http://127.0.0.1:3000. It uses VITE_API_BASE_URL, REACT_APP_API_BASE_URL, or API_BASE_URL at build time, in that order.

## Demo usernames

The seed command creates or updates these usernames from the EVAL_* environment variables:

- demo_admin
- demo_auditor
- demo_technician

Passwords are supplied locally or by the evaluation environment and are not stored in this repository.

## Roles

- **Admin:** all pages, stock operations, account creation, role changes, password resets, and access removal.
- **Auditor:** read-only warehouse map, shuttle status, and occupancy dashboard.
- **Technician:** warehouse map, shuttle status, pallet loading, and unloading.

Permissions are checked by the API as well as reflected in the UI.

## Tests

Start the API and UI, then run `npm test`. Install Playwright's Chromium browser once with `npx playwright install chromium`. The suite covers the admin dashboard and user screen, auditor read-only access, and a technician load/unload flow. The API repository also contains Django tests.

Verified on December 1, 2026: the production build succeeded, all 3 Playwright tests passed, and all 5 Django tests passed. See TEST_RESULTS.md for commands and limits.

## Deployment configuration

For a hosted frontend, set VITE_API_BASE_URL to the hosted API origin. For the API, configure CORS_ALLOWED_ORIGINS to the hosted UI origin, DJANGO_ALLOWED_HOSTS to the API host, DJANGO_DEBUG=false, DJANGO_SECRET_KEY as a private random value, and DATABASE_URL to a persistent relational database. Do not use an ephemeral SQLite file for hosted data.

The API repository contains the Render Blueprint configuration used to deploy this UI, the Django API, a database, and private generated demo credentials. The live services are linked above. Free Render Postgres expires 30 days after creation, so this deployment is suitable for a 30-day evaluation window; a longer-lived deployment needs a persistent database plan. Free web services may sleep when idle and take time to wake. Keep all secret values in the hosting provider's private settings; never commit a .env file or real passwords.

Deployed revisions: UI 8944c8cf9d5e69518bee7f83c5b1ac4ce1dd7c03; API 48c9891730e170f3e087de99e41db40350cffc8f.

## Project notes

See DESIGN.md for design decisions, AI_USAGE.md for the AI use record, and TEST_RESULTS.md for verification results.

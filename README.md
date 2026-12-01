# Warehouse Management System

A responsive React + TypeScript frontend for warehouse inspection, pallet movement, seven-day occupancy history, shuttle status, and role-aware account administration.

## Repositories and hosting

- Frontend source: https://github.com/ThePranav7/warehouse-management-ui
- Django API source and setup: https://github.com/ThePranav7/warehouse-management-api
- Hosted UI: https://warehouse-management-ui.onrender.com
- Hosted API base: https://warehouse-management-api-bk71.onrender.com
- API health check: https://warehouse-management-api-bk71.onrender.com/health/
- Browser login URL: https://warehouse-management-ui.onrender.com

The UI and API are deployed on Render. The public health endpoint returns {"status": "ok"}, and the UI is configured to use the API above.

## Runtime

- Node.js 20 or newer
- Python 3.10 or newer for the API
- SQLite for local evaluation

## Start locally

1. Start the API from the API repository. In PowerShell, run:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

   Set your own local EVAL_*_PASSWORD values in .env before running seed_demo. Each password must be 12–128 characters with no spaces. Copy the same values into the UI repository's local .env file for Playwright.

2. Start the UI from this repository:

```powershell
npm install
Copy-Item .env.example .env
npm start
```

The UI opens at http://127.0.0.1:3000. It uses VITE_API_BASE_URL, REACT_APP_API_BASE_URL, or API_BASE_URL at build time, in that order.

## Demo accounts and roles

The seed command creates or updates these usernames from the EVAL_* environment variables: demo_admin, demo_auditor, and demo_technician. Passwords stay local or in the hosting provider's private settings; none are stored in GitHub.

- **Admin:** all pages, stock operations, account creation, role changes, password resets, and access removal.
- **Auditor:** read-only warehouse map, shuttle status, and occupancy dashboard.
- **Technician:** warehouse map, shuttle status, pallet loading, and unloading.

The API checks permissions as well as the UI.

## Tests

Start the API and UI, then run:

```powershell
npm test
```

Install Playwright's Chromium browser once with `npx playwright install chromium`. The suite covers the admin dashboard and user screen, auditor read-only access, and a technician load/unload flow. The API repository also contains Django tests.

Verified on December 1, 2026: production build, all 3 Playwright tests, and all 5 Django tests passed. See TEST_RESULTS.md for commands and limits.

## Deployment configuration

The API repository's render.yaml configures the UI, Django API, PostgreSQL database, and private generated demo credentials. Free Render Postgres expires 30 days after creation, so this setup is for a 30-day evaluation window. Free web services may sleep while idle and take time to wake. For a longer-lived deployment, use a persistent database plan. Keep secrets in the provider's private settings and never commit a .env file or real passwords.

Deployed revisions: UI 8944c8cf9d5e69518bee7f83c5b1ac4ce1dd7c03; API 48c9891730e170f3e087de99e41db40350cffc8f.

See DESIGN.md for design decisions, AI_USAGE.md for the AI use record, and TEST_RESULTS.md for verification results.

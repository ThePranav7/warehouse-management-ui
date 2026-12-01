# Verification results

Run on December 1, 2026 in the local Windows workspace using Python 3.13.0 and Node.js 26.3.1. The browser tests used Chromium and local synthetic accounts. No hosted passwords were placed in the source.

| Check | Result |
| --- | --- |
| Django system check | Passed; no issues reported |
| Django migration consistency | Passed; no changes detected |
| Fresh SQLite migration and demo seed | Passed |
| Django API tests | 5 passed |
| Vite production build and TypeScript check | Passed |
| Playwright browser tests | 3 passed |

The Playwright suite covered admin dashboard/user navigation, auditor read-only access to the map and dashboard, and a technician pallet load/unload workflow. The backend tests covered the 5×5 map, A1 transfer restriction, role-based API access, pallet loading/unloading, and dashboard history.

## Reproduce

With the API and UI configured as described in their README files:

    python manage.py check
    python manage.py makemigrations --check --dry-run
    python manage.py test
    npm run build
    npm test

The evaluator should install Chromium with Playwright before the browser suite. It supplies EVAL_* demo credentials and the configured base URLs.

## Limits

These are local results. GitHub publication, hosted service setup, persistent hosted database behavior, and HTTPS URLs have not been verified.


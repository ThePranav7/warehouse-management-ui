# Design notes

## Scope and assumptions

- The warehouse is a five-by-five floor with A1 reserved as the transfer point and 24 single-pallet storage locations.
- Load and unload operations complete immediately. A successful load records a pallet directly at one free storage location. Unloading deletes that pallet from current warehouse stock after returning it to A1.
- There is one seeded shuttle with persisted identifier, status, and battery percentage. Physical movement, battery simulation, and hardware control are outside this exercise.
- Updates from another session are reflected by polling the map every four seconds while the browser tab is visible.
- All data is synthetic. The database and demo accounts are local to this exercise.

## Architecture and data

The UI is a Vite React + TypeScript single-page application. It calls a Django REST Framework API using a token stored in browser local storage. API access uses Django's token authentication. The local database is SQLite; SQLITE_PATH selects its file. When a deployment supplies DATABASE_URL, the API uses that relational database instead.

The API stores:

- Users with admin, auditor, or technician role.
- The 25 labeled locations, with A1 flagged as the transfer point.
- Pallets with unique pallet number and barcode, positive quantity, and a one-to-one storage location.
- Shuttle status and battery values.
- One daily occupancy snapshot with occupied/free counts and a flag indicating synthetic sample history.

## Permissions

- Every signed-in role can view the map, pallet details, and shuttle status.
- Admins and auditors can view the dashboard; auditors cannot mutate data.
- Admins and technicians can load or unload pallets.
- Only admins can create auditor/technician users, change those roles, reset passwords, and remove non-admin access.
- The initial admin is provisioned through the seed command. The user screen cannot create or delete admin accounts, and it prevents deleting the currently signed-in admin.
- API permissions enforce these rules independently of UI navigation.

## Validation and failure handling

- Loads reject A1, invalid coordinates, occupied locations, repeated pallet numbers/barcodes, blank product names, and quantities outside 1–1,000,000.
- Unloads reject A1, unknown coordinates, and already-free locations.
- Usernames are 3–30 letters, digits, underscores, periods, or hyphens. Account and reset passwords must be 12–128 characters and contain no whitespace.
- Load/unload changes and today's occupancy snapshot update in a database transaction. Database uniqueness constraints backstop concurrent duplicate submissions.
- Duplicate/occupied conflicts return a clear API error. The UI keeps the form open and displays the API error.
- Resetting a password invalidates the user's existing API token. Removing an account deletes its access.
- Stock workflows are intentionally concise and do not track a movement ledger, lot expiry, or physical robot telemetry.

## Seven-day chart

The chart shows the daily end-of-day occupied/free counts for the last seven calendar dates, including today. The seed command creates reproducible synthetic values for missing historical dates. Rows marked is_sample are synthetic; today's row is calculated from current pallet stock. Load/unload events refresh today's value. If a date is missing, the dashboard fills it from current state and labels it as sample history.

This is sample history for a small assessment, not an event-sourced audit log. It should not be treated as a record of real past inventory.

## Known limits and trade-offs

- Token authentication uses browser local storage. This keeps the project simple, but a larger production system should review its browser-session and token lifecycle design.
- There is no password email delivery, forgot-password workflow, permission audit trail, or multi-shuttle management.
- The admin user page supports only auditor/technician accounts; initial admin recovery is an operator/database task.
- Deployment and hosted database configuration have not been exercised.


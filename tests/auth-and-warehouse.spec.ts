import { expect, test, type Page } from "@playwright/test";

const adminUsername = process.env.EVAL_ADMIN_USERNAME || "demo_admin";
const adminPassword = process.env.EVAL_ADMIN_PASSWORD || "";
const auditorUsername = process.env.EVAL_AUDITOR_USERNAME || "demo_auditor";
const auditorPassword = process.env.EVAL_AUDITOR_PASSWORD || "";
const technicianUsername = process.env.EVAL_TECHNICIAN_USERNAME || "demo_technician";
const technicianPassword = process.env.EVAL_TECHNICIAN_PASSWORD || "";

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Warehouse map" })).toBeVisible();
}

test("admin can inspect dashboard and manage accounts", async ({ page }) => {
  test.skip(!adminPassword, "Set EVAL_ADMIN_PASSWORD to run the authenticated UI suite.");
  await signIn(page, adminUsername, adminPassword);
  await page.getByRole("button", { name: "Dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Occupancy dashboard" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Occupancy and free capacity over seven days" }).getByRole("listitem")).toHaveCount(7);
  await page.getByRole("button", { name: "User management" }).click();
  await expect(page.getByRole("heading", { name: "User management" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add user" })).toBeVisible();
});

test("auditor is read only and can view the seven-day dashboard", async ({ page }) => {
  test.skip(!auditorPassword, "Set EVAL_AUDITOR_PASSWORD to run the authenticated UI suite.");
  await signIn(page, auditorUsername, auditorPassword);
  await expect(page.getByRole("button", { name: "Load pallet", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Occupancy dashboard" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Occupancy and free capacity over seven days" }).getByRole("listitem")).toHaveCount(7);
});

test("technician can load and unload a pallet", async ({ page }) => {
  test.skip(!technicianPassword, "Set EVAL_TECHNICIAN_PASSWORD to run the authenticated UI suite.");
  await signIn(page, technicianUsername, technicianPassword);
  const freeTile = page.locator('[data-status="free"]').first();
  const destination = await freeTile.getAttribute("data-location");
  expect(destination).toBeTruthy();

  await page.getByRole("button", { name: "Load pallet", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Load pallet to warehouse" });
  const unique = Date.now().toString();
  await dialog.getByLabel("Pallet number").fill("E2E-" + unique);
  await dialog.getByLabel("Barcode").fill("E2E-BC-" + unique);
  await dialog.getByLabel("Product name").fill("Playwright sample");
  await dialog.getByLabel("Quantity").fill("2");
  await dialog.getByLabel("Destination location").selectOption(destination!);
  await dialog.getByRole("button", { name: "Confirm load" }).click();
  await expect(page.getByRole("status")).toContainText("loaded");

  const occupiedTile = page.locator('[data-location="' + destination + '"]');
  await expect(occupiedTile).toHaveAttribute("data-status", "occupied");
  await occupiedTile.click();
  await page.getByRole("button", { name: "Unload pallet" }).click();
  const confirm = page.getByRole("alertdialog");
  await confirm.getByRole("button", { name: "Confirm unload" }).click();
  await expect(page.getByRole("status")).toContainText("returned to A1");
  await expect(page.locator('[data-location="' + destination + '"]')).toHaveAttribute("data-status", "free");
});


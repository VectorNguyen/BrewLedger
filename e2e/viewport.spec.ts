// Evidence at iPhone 12 size (390×844), against the Firebase emulators.
import { expect, test } from "@playwright/test";
import { clearDb, seedShop } from "./emulator";

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  await clearDb();
  await seedShop();
});

for (const [path, name] of [
  ["/", "tong-quan"],
  ["/tien", "tien"],
  ["/kho", "kho"],
  ["/nhap", "nhap-hang"],
  ["/cai-dat", "cai-dat"],
] as const) {
  test(`no horizontal scroll on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "Chức năng chính" })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(390);
    await page.screenshot({ path: `test-results/screens/${name}.png` });
  });
}

test("Kho default: red first, badge, sheet", async ({ page }) => {
  await page.goto("/kho");
  const list = page.getByRole("list", { name: "Danh sách món" });
  await expect(list.getByRole("button").first()).toHaveAttribute("data-item", "Dừa xiêm");
  await expect(page.getByLabel("2 món sắp hết")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/kho-default.png" });
  await page.getByRole("button", { name: /Cam sành/ }).click();
  await expect(page.getByRole("dialog", { name: "Sửa món: Cam sành" })).toBeVisible();
  await page.screenshot({ path: "test-results/screens/kho-sheet.png" });
});

test("Kho loading", async ({ page }) => {
  await page.route("**/127.0.0.1:9099/**", () => {}); // auth never answers → stays loading
  await page.goto("/kho");
  await expect(page.getByLabel("Đang tải")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/kho-loading.png" });
});

test("Kho empty", async ({ page }) => {
  await clearDb();
  await page.goto("/kho");
  await expect(page.getByText("Chưa có món nào")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/kho-empty.png" });
  await seedShop();
});

test("Đếm kho: Dừa 3 → 1, save, Kho shows the new stock", async ({ page }) => {
  await page.goto("/kho/dem");
  const input = page.getByLabel("Dừa xiêm (trái)", { exact: true });
  await expect(input).toHaveValue("3");
  await page.getByRole("button", { name: "Giảm Dừa xiêm (trái)" }).click();
  await page.getByRole("button", { name: "Giảm Dừa xiêm (trái)" }).click();
  await expect(page.getByText("hệ thống: 3 → bán ~2")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/dem-kho-truoc.png" });
  await page.getByRole("button", { name: /Lưu số đếm/ }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu số đếm");
  await expect(page.getByRole("button", { name: /Dừa xiêm/ })).toContainText("còn 1 trái");
  await page.screenshot({ path: "test-results/screens/dem-kho-sau.png" });
});

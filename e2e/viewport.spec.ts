// Task 1 evidence: at 390×844 no screen scrolls horizontally.
import { expect, test } from "@playwright/test";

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

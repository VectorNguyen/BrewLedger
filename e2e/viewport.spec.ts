// Evidence at iPhone 12 size (390×844), against the Firebase emulators.
import { expect, test } from "@playwright/test";
import { clearDb, seedHistory, seedShop } from "./emulator";
import { addDays, dayKey } from "../src/lib/dates";

test.describe.configure({ mode: "serial" });

// Screenshots come from Chromium only; WebKit runs the same flows as the Safari check.
test.beforeEach(async ({ page, browserName }) => {
  if (browserName !== "chromium") page.screenshot = (async () => Buffer.alloc(0)) as typeof page.screenshot;
});

test.beforeAll(async () => {
  await clearDb();
  await seedShop();
});

// The 3D cart draws only after a change when motion is reduced; CI has no GPU, so screenshots stay fast.
// v1.9 (AC-44): Kho opens on its categories; items live one tap deeper.
const kho = (group: string) => `/kho?nhom=${encodeURIComponent(group)}`;

const stillCart = async (page: import("@playwright/test").Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
};

test("AC-01 / AC-32: the link opens straight on the 3D coffee cart, no password / PIN / login", async ({ page }) => {
  await stillCart(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sổ Quán 007");
  await expect(page.getByRole("navigation", { name: "Chức năng chính" })).toHaveCount(0);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.getByText(/mật khẩu|đăng nhập|PIN/i)).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  // 3D where WebGL works, the three big buttons where it does not (AC-37); both have the same names.
  for (const name of ["Tổng quan", "Kho", "Tiền & Sổ nợ"]) await expect(page.getByRole("button", { name })).toBeAttached();
  await expect(page.getByText("Đang dựng xe cà phê…")).toHaveCount(0, { timeout: 15_000 });
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/xe-cafe.png" });
});

test("AC-33…35: tapping the cart opens Tổng quan, Kho and Tiền & Sổ nợ with real numbers", async ({ page }) => {
  test.setTimeout(60_000);
  await stillCart(page);
  await expect(page.getByText("Đang dựng xe cà phê…")).toHaveCount(0, { timeout: 15_000 });
  for (const [name, shot] of [
    ["Kho", "xe-cafe-kho"],
    ["Tiền & Sổ nợ", "xe-cafe-tien"],
    ["Tổng quan", "xe-cafe-tong-quan"],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).dispatchEvent("click");
    const sheet = page.getByRole("dialog", { name });
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `test-results/screens/${shot}.png` });
    await sheet.getByRole("button", { name: "Đóng" }).click();
    await expect(sheet).toHaveCount(0);
  }
});

// v1.8: CI has no GPU, so each 3D flow gets its own test and a longer budget.
test("AC-39: Nhập bằng tay opens inside the Kho sheet, the cart stays", async ({ page }) => {
  test.setTimeout(60_000);
  await stillCart(page);
  await expect(page.getByText("Đang dựng xe cà phê…")).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: "Kho", exact: true }).dispatchEvent("click");
  await page.getByRole("dialog", { name: "Kho" }).getByRole("button", { name: "Nhập bằng tay" }).click();
  const form = page.getByRole("dialog", { name: "Nhập bằng tay" });
  await expect(form.getByRole("button", { name: "Thêm dòng" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sổ Quán 007");
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/screens/xe-cafe-nhap-tay.png" });
  await form.getByRole("button", { name: "Huỷ" }).click();
  await expect(page.getByRole("dialog", { name: "Kho" })).toBeVisible();
});

test("AC-40: the Tiền & Sổ nợ sheet edits today's money and the debt book in place", async ({ page }) => {
  test.setTimeout(60_000);
  await stillCart(page);
  await expect(page.getByText("Đang dựng xe cà phê…")).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: "Tiền & Sổ nợ", exact: true }).dispatchEvent("click");
  const money = page.getByRole("dialog", { name: "Tiền & Sổ nợ" });
  await expect(money.getByRole("tab", { name: /Tiền hôm nay/ })).toHaveAttribute("aria-selected", "true");
  await expect(money.getByLabel("Tiền mặt", { exact: true })).toBeVisible({ timeout: 15_000 });
  await money.getByRole("tab", { name: /Sổ nợ/ }).click();
  await expect(money.getByRole("button", { name: "Ghi bán thiếu" })).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/screens/xe-cafe-so-no.png" });
});

for (const [path, name] of [
  ["/tong-quan", "tong-quan"],
  ["/tien", "tien"],
  ["/kho", "kho"],
  ["/nhap", "nhap-hang"],
  ["/cai-dat", "cai-dat"],
] as const) {
  test(`no horizontal scroll on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Chức năng chính" })).toHaveCount(0);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(390);
    await page.screenshot({ path: `test-results/screens/${name}.png` });
  });
}

test("Kho: categories first (AC-44), then red first inside a category, sheet", async ({ page }) => {
  await page.goto("/kho");
  const cats = page.getByRole("list", { name: "Danh mục" });
  await expect(cats.locator('[data-group="Trái cây"]')).toContainText("3 món");
  await expect(cats.locator('[data-group="Trái cây"]')).toContainText("1 sắp hết");
  await expect(page.getByRole("list", { name: "Danh sách món" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/kho-danh-muc.png" });
  await cats.locator('[data-group="Trái cây"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trái cây");
  const list = page.getByRole("list", { name: "Danh sách món" });
  await expect(list.getByRole("button").first()).toHaveAttribute("data-item", "Dừa xiêm");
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
  await page.goto(kho("Trái cây"));
  await expect(page.getByRole("button", { name: /Dừa xiêm/ })).toContainText("còn 1 trái");
  await page.screenshot({ path: "test-results/screens/dem-kho-sau.png" });
});

test("Tiền: enter a day, it autosaves and survives a reload", async ({ page }) => {
  await page.goto("/tien");
  await page.getByLabel("Tiền mặt").fill("1650000");
  await page.getByLabel("Chuyển khoản").fill("800000");
  await page.getByRole("button", { name: "Thêm khoản chi" }).click();
  await page.getByLabel("Số tiền").fill("30000");
  await page.getByLabel("Loại chi").selectOption("Nguyên liệu lặt vặt");
  await page.getByLabel("Ghi chú (tuỳ chọn)").fill("Đá viên");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await page.getByRole("button", { name: "Thêm khoản chi" }).click();
  await page.getByLabel("Số tiền").fill("450000");
  await page.getByLabel("Loại chi").selectOption("Mặt bằng");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.locator('[data-total="Lời"]')).toHaveText("1.970.000 đ");
  await expect(page.getByText("Đã lưu")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/tien-nhap.png", fullPage: true });
  await page.reload();
  await expect(page.getByLabel("Tiền mặt")).toHaveValue("1.650.000");
  await expect(page.locator('[data-total="Lời"]')).toHaveText("1.970.000 đ");
});

test("Sổ nợ: Chú Ba buys on credit, pays part; Thu adjusts", async ({ page }) => {
  await page.goto("/no");
  await expect(page.getByText(/Chưa ai mua thiếu/)).toBeVisible();
  await page.getByRole("button", { name: "Ghi bán thiếu" }).click();
  await page.getByLabel("Người mua thiếu").fill("Chú Ba xe ôm");
  await page.getByLabel("Mua gì (tuỳ chọn)").fill("2 cà phê sữa");
  await page.getByLabel("Số tiền thiếu").fill("25000");
  await page.screenshot({ path: "test-results/screens/so-no-ghi.png" });
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("debt-total")).toHaveText("25.000 đ");
  await page.getByRole("button", { name: "Ghi bán thiếu" }).click();
  await page.getByLabel("Người mua thiếu").fill("Cô Tư bán vé số");
  await page.getByLabel("Số tiền thiếu").fill("120000");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("debt-total")).toHaveText("145.000 đ");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/so-no.png" });

  await page.getByRole("link", { name: /Chú Ba xe ôm/ }).click();
  await page.getByRole("button", { name: "Trả tiền" }).click();
  await page.getByLabel("Số tiền trả").fill("20000");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("debtor-balance")).toHaveText("5.000 đ");
  await page.screenshot({ path: "test-results/screens/so-no-chi-tiet.png" });

  await page.goto("/tien");
  await expect(page.getByTestId("credit-line")).toContainText("bán thiếu +145.000 đ");
  await expect(page.getByTestId("credit-line")).toContainText("trừ trả nợ −20.000 đ");
});

test("Cài đặt: change the factor, scale Trái cây ×2, Kho follows", async ({ page }) => {
  await page.goto("/cai-dat");
  await page.getByRole("button", { name: "Tăng Hệ số mức cam" }).click();
  await expect(page.getByText("Đã lưu")).toBeVisible();
  await page.getByLabel("Nhóm cần đổi ngưỡng").selectOption("Trái cây");
  await page.getByRole("button", { name: "×2" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/cai-dat-day.png", fullPage: true });
  await page.getByRole("button", { name: "Áp dụng cho nhóm Trái cây" }).click();
  await expect(page.getByRole("status")).toContainText("Đã đổi ngưỡng");
  await page.goto(kho("Trái cây"));
  await expect(page.getByRole("button", { name: /Dừa xiêm/ })).toContainText("Đỏ ≤ 10");
  await expect(page.getByRole("button", { name: /Cam sành/ })).toContainText("Đỏ ≤ 30 · Cam ≤ 60");
});

// Gemini can't run in CI (no real project / App Check), so its HTTP answer is faked here;
// everything else — downscale, prompt, parsing, review, transaction on the emulator — is real.
const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("Nhập hàng: photo → (faked) Gemini → review → Xác nhận → Kho +20", async ({ page }) => {
  let prompt = "";
  await page.route(/generateContent/, async (route) => {
    prompt = route.request().postData() ?? "";
    const receipt = {
      supplier: "Tiệm bánh Như Lan",
      date: null,
      total: 240000,
      lines: [
        { name: "BB trứng muối", qty: "5", unit: "bịch", unitPrice: 36000, matchName: "Bánh bao trứng muối", confident: true },
        { name: "Sữa đặc Ông Thọ", qty: "2", unit: "lon", unitPrice: 30000, matchName: "", newGroup: "Khác", newUnit: "lon", confident: true },
        { name: "Cam ??", qty: "20", unit: "trái", matchName: "Cam sành", confident: false },
      ],
    };
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(receipt) }] }, finishReason: "STOP" }] }),
    });
  });
  await page.goto("/nhap");
  await expect(page.getByLabel("Chụp hoá đơn")).toBeEnabled();
  await page.getByLabel("Chụp hoá đơn").setInputFiles({ name: "hoa-don.png", mimeType: "image/png", buffer: PNG_1PX });
  await expect(page.getByRole("heading", { name: "Soát hoá đơn" })).toBeVisible({ timeout: 20_000 });
  expect(prompt).toContain("Bánh bao trứng muối | nhóm Bánh bao | đếm theo cái | 1 bịch = 4 cái");
  expect(prompt).toContain("inlineData");
  await expect(page.getByText(/5 bịch × 4 = \+20 cái/)).toBeVisible();
  await expect(page.getByText("AI chưa chắc, kiểm tra lại")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/soat-hoa-don.png", fullPage: true });
  await page.getByRole("button", { name: "Xác nhận nhập kho" }).click();
  await expect(page.getByRole("status")).toContainText("Đã nhập kho 3 dòng");
  await expect(page.getByRole("list", { name: "Lần nhập gần đây" })).toContainText("Tiệm bánh Như Lan");
  await page.screenshot({ path: "test-results/screens/nhap-hang-lich-su.png" });
  await page.goto(kho("Bánh bao"));
  await expect(page.getByRole("button", { name: /Bánh bao trứng muối/ })).toContainText("còn 27 cái");
  await page.goto(kho("Khác"));
  await expect(page.getByRole("button", { name: /Sữa đặc Ông Thọ/ })).toContainText("còn 2 lon");
});

test("AC-23: ＋ → Dừa 10 + Cam 20, tổng 320.000 → kho tăng, lịch sử 'Nhập tay', chi Nhập hàng", async ({ page }) => {
  await page.goto(kho("Trái cây"));
  const before = async (name: RegExp) => Number(((await page.getByRole("button", { name }).textContent()) ?? "").match(/còn ([\d.,]+)/)![1]!.replace(",", "."));
  const dua0 = await before(/Dừa xiêm/);
  const cam0 = await before(/Cam sành/);

  await page.goto("/nhap");
  await page.getByRole("link", { name: "Nhập hàng không hoá đơn" }).click();
  for (const [line, q, name, qty] of [[1, "dua", "Dừa xiêm", "10"], [2, "cam", "Cam sành", "20"]] as const) {
    if (line === 2) await page.getByRole("button", { name: "Thêm dòng" }).click();
    await page.getByRole("button", { name: `Chọn món dòng ${line}` }).click();
    await page.getByPlaceholder("Tìm hoặc gõ tên món mới…").fill(q);
    await page.getByRole("list", { name: "Kết quả" }).getByRole("button", { name: new RegExp(name) }).click();
    await page.getByLabel(`Số lượng ${name}`, { exact: true }).fill(qty);
    await page.getByLabel(`Số lượng ${name}`, { exact: true }).blur();
  }
  await page.getByLabel("Tổng tiền cả đơn").fill("320000");
  await expect(page.getByText(/Đơn giá/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/nhap-tay.png", fullPage: true });
  await page.getByRole("button", { name: "Xác nhận nhập kho" }).click();
  await expect(page.getByRole("status")).toContainText("nhập tay");
  await expect(page.getByRole("list", { name: "Lần nhập gần đây" }).getByText("Nhập tay").first()).toBeVisible();
  await page.screenshot({ path: "test-results/screens/nhap-hang-fab.png" });

  await page.goto(kho("Trái cây"));
  await expect(page.getByRole("button", { name: /Dừa xiêm/ })).toContainText(`còn ${dua0 + 10} trái`);
  await expect(page.getByRole("button", { name: /Cam sành/ })).toContainText(`còn ${cam0 + 20} trái`);
  await page.goto("/tien");
  await expect(page.getByRole("list", { name: "Khoản chi" })).toContainText("320.000 đ");
});

test("Tổng quan: week / month charts with history (AC-43)", async ({ page }) => {
  await seedHistory(dayKey(), addDays);
  await page.goto("/tong-quan");
  await expect(page.getByRole("tab", { name: "Tuần" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('[data-kpi="Thu"]')).toBeVisible();
  await expect(page.getByRole("region", { name: "Thu, chi và lời theo ngày" }).locator("svg").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Tiền mặt và chuyển khoản theo ngày" }).locator("svg").first()).toBeVisible();
  await page.screenshot({ path: "test-results/screens/tong-quan-tuan.png", fullPage: true });
  await page.getByRole("tab", { name: "Tháng" }).click();
  await expect(page.getByRole("region", { name: "Thu cộng dồn: tháng này so với tháng trước" }).locator("svg").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/tong-quan-thang.png", fullPage: true });
  await expect(page.locator("body")).not.toContainText("NaN");
});

test("Tổng quan empty", async ({ page }) => {
  await clearDb();
  await page.goto("/tong-quan");
  await expect(page.getByText("Chưa ghi tiền hôm nay")).toBeVisible();
  await expect(page.getByText(/Kỳ này chưa có số liệu/)).toBeVisible();
  await page.screenshot({ path: "test-results/screens/tong-quan-trong.png" });
  await seedShop();
});

// Spec 8.7 (AC-27…AC-31). Chromium only: its fake microphone records a test tone; Gemini's answer is faked,
// everything else (recording, prompt, parsing, confirm card, writes on the emulator) is real.
test("Nói để ghi: speak → confirm → Tiền, Kho, Sổ nợ updated", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "fake microphone is Chromium-only");
  let body = "";
  await page.route(/generateContent/, async (route) => {
    body = route.request().postData() ?? "";
    const answer = {
      heard: "tiền mặt một triệu sáu, chuyển khoản tám trăm, mua đá ba chục nghìn, nhập 5 bịch bánh bao trứng muối hết 180 nghìn, còn 3 bánh bao trứng muối, chú Ba nợ 25 nghìn 2 cà phê",
      actions: [
        { kind: "money", cash: 1600000, transfer: 800000 },
        { kind: "expense", amount: 30000, expenseType: "Nguyên liệu lặt vặt", note: "đá" },
        { kind: "stock_in", total: 180000, items: [{ name: "Bánh bao trứng muối", qty: 5, unit: "bịch" }] },
        { kind: "count", items: [{ name: "Bánh bao trứng muối", qty: 3, unit: "cái" }] },
        { kind: "debt_sale", person: "Chú Ba", amount: 25000, note: "2 cà phê" },
      ],
    };
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(answer) }] }, finishReason: "STOP" }] }),
    });
  });
  await page.goto("/noi");
  const mic = page.getByRole("button", { name: "Bấm để nói" });
  await expect(mic).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/noi-de-ghi.png" });
  await mic.click();
  await expect(page.getByRole("button", { name: "Bấm để dừng" })).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/screens/noi-de-ghi-dang-nghe.png" });
  await page.getByRole("button", { name: "Bấm để dừng" }).click();
  const sheet = page.getByRole("dialog", { name: "Mẹ xem lại giúp con" });
  await expect(sheet).toBeVisible({ timeout: 20_000 });
  expect(body).toContain("inlineData");
  expect(body).toMatch(/audio\/(webm|mp4)/);
  expect(body).toContain("Bánh bao trứng muối (đếm theo cái; 1 bịch = 4 cái)");
  await expect(sheet).toContainText("Tiền mặt hôm nay: 1.600.000 đ");
  await expect(sheet).toContainText("5 bịch × 4 = +20 cái");
  await page.screenshot({ path: "test-results/screens/noi-de-ghi-xac-nhan.png" });
  await sheet.getByRole("button", { name: "Đúng rồi, lưu" }).click();
  await expect(page.getByText("Đã lưu")).toBeVisible();
  await expect(page.locator('[data-today="Thu"]')).toHaveText("2.425.000 đ");

  await page.goto("/tien");
  await expect(page.getByLabel("Tiền mặt")).toHaveValue("1.600.000");
  await expect(page.getByRole("list", { name: "Khoản chi" })).toContainText("30.000 đ");
  await expect(page.getByRole("list", { name: "Khoản chi" })).toContainText("180.000 đ");
  await page.goto(kho("Bánh bao"));
  await expect(page.getByRole("button", { name: /Bánh bao trứng muối/ })).toContainText("còn 3 cái");
  await page.goto("/nhap");
  await expect(page.getByRole("list", { name: "Lần nhập gần đây" })).toContainText("Bằng giọng nói");
  await page.goto("/no");
  await expect(page.getByRole("link", { name: /Chú Ba/ })).toContainText("25.000 đ");
});

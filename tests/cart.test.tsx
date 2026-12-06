// Task 15: màn hình chính "Xe cà phê 3D" (AC-32…AC-35, AC-37). jsdom has no WebGL, so these
// run on the fallback buttons, which open exactly the same sheets as tapping the 3D objects.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { dayKey } from "../src/lib/dates";
import type { Item } from "../src/lib/types";
import { addDebt, applyPurchase, resetStore, saveDay, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
const ai = vi.hoisted(() => ({ downscale: vi.fn(async () => ({ base64: "AA", mime: "image/jpeg" })), readReceipt: vi.fn() }));
vi.mock("../src/data/receiptAi", () => ai);
vi.mock("../src/data/voiceAi", () => ({ readVoice: vi.fn(), toAudio: vi.fn() }));
const recorder = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }));
vi.mock("../src/ui/useRecorder", () => ({
  MAX_SECONDS: 30,
  useRecorder: () => ({ state: "idle", seconds: 0, start: recorder.start, stop: recorder.stop }),
}));

const today = dayKey();
const cam: Item = { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 4, red: 15, countMode: "daily", hidden: false };
const bb: Item = { id: "bb", name: "Bánh bao trứng cút", group: "Bánh bao", unit: "cái", stock: 40, red: 5, countMode: "daily", hidden: false };

const open = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const sheet = (name: string) => screen.getByRole("dialog", { name });

beforeEach(() => {
  resetStore();
  store.items = [cam, bb];
  store.days = [{ day: today, cash: 1_600_000, transfer: 850_000, expenses: [{ id: "x", amount: 600_000, type: "Nhập hàng" }] }];
  store.debtors = [
    { id: "ba", name: "Chú Ba", balance: 65_000, hidden: false },
    { id: "tu", name: "Anh Tư", balance: 120_000, hidden: false },
    { id: "an", name: "Cô Ẩn", balance: 999_000, hidden: true },
  ];
  recorder.start.mockClear();
  ai.readReceipt.mockReset();
  applyPurchase.mockClear();
  saveDay.mockClear();
  addDebt.mockClear();
});

describe("Xe cà phê 3D — màn hình chính", () => {
  it("AC-32 / AC-37: / opens the cart home with no tab bar; without WebGL there are 3 big buttons", () => {
    open();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ Quán 007");
    expect(screen.queryByRole("navigation", { name: "Chức năng chính" })).toBeNull();
    const nav = within(screen.getByRole("navigation", { name: "Việc cần làm" }));
    expect(nav.getAllByRole("button").map((b) => b.textContent)).toEqual(["Tổng quan", "Kho", "Tiền & Sổ nợ"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("link", { name: "Cài đặt" })).toHaveAttribute("href", "/cai-dat");
  });

  it("AC-33: Tổng quan sheet shows today's numbers, debts and low stock", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tổng quan" }));
    const s = sheet("Tổng quan");
    expect(s.querySelector('[data-sum="loi"]')).toHaveTextContent("1.850.000 đ");
    expect(s.querySelector('[data-sum="thu"]')).toHaveTextContent("2.450.000 đ");
    expect(s.querySelector('[data-sum="chi"]')).toHaveTextContent("600.000 đ");
    expect(s.querySelector('[data-sum="no"]')).toHaveTextContent("185.000 đ");
    expect(within(s).getByText("Cam sành")).toBeInTheDocument();
    expect(within(s).queryByText("Bánh bao trứng cút")).toBeNull();
    expect(within(s).getByRole("link", { name: /Xem biểu đồ tuần, tháng/ })).toHaveAttribute("href", "/tong-quan");
  });

  it("AC-34 / AC-39: Kho sheet — manual entry with ＋ Thêm dòng happens inside the sheet, without leaving the cart", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    const s = within(sheet("Kho"));
    expect(s.getByLabelText("Chụp hoá đơn")).toHaveAttribute("capture", "environment");
    fireEvent.click(s.getByRole("button", { name: "Nói" }));
    expect(recorder.start).toHaveBeenCalled();
    const names = s.getAllByRole("listitem").map((li) => li.textContent);
    expect(names[0]).toMatch(/^Cam sành/);
    expect(names[0]).toMatch(/Sắp hết/);

    fireEvent.click(s.getByRole("button", { name: "Nhập bằng tay" }));
    const form = within(sheet("Nhập bằng tay"));
    fireEvent.click(form.getByRole("button", { name: "Chọn món dòng 1" }));
    const picker = screen.getByRole("dialog", { name: "Chọn món" });
    fireEvent.change(within(picker).getByPlaceholderText("Tìm hoặc gõ tên món mới…"), { target: { value: "cam" } });
    fireEvent.click(within(within(picker).getByRole("list", { name: "Kết quả" })).getByRole("button", { name: /Cam sành/ }));
    const qty = form.getByLabelText("Số lượng Cam sành");
    fireEvent.focus(qty);
    fireEvent.change(qty, { target: { value: "40" } });
    fireEvent.blur(qty);
    expect(form.getByRole("button", { name: "Thêm dòng" })).toBeInTheDocument();
    fireEvent.change(form.getByLabelText("Tổng tiền cả đơn"), { target: { value: "500000" } });
    fireEvent.click(form.getByRole("button", { name: "Xác nhận nhập kho" }));
    await waitFor(() => expect(applyPurchase).toHaveBeenCalledTimes(1));
    expect((applyPurchase.mock.calls[0] as unknown[])[0]).toMatchObject({ source: "manual", total: 500_000, lines: [{ itemId: "cam", qty: 40, qtyBase: 40 }] });
    // Back on the Kho sheet over the cart, with a confirmation.
    expect(await screen.findByRole("dialog", { name: "Kho" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ Quán 007");
    expect(screen.getByText(/Đã nhập kho 1 dòng/)).toBeInTheDocument();
  });

  it("AC-39: a photo from the Kho sheet is reviewed inside the sheet, then Huỷ goes back to Kho", async () => {
    ai.readReceipt.mockResolvedValue({ supplier: "Chợ", total: 500_000, lines: [{ key: "l1", text: "Cam 1 thùng", itemId: "cam", qty: 40, unit: "trái" }] });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    const input = within(sheet("Kho")).getByLabelText("Chụp hoá đơn");
    await act(async () => fireEvent.change(input, { target: { files: [new File(["x"], "hd.jpg", { type: "image/jpeg" })] } }));
    expect(ai.readReceipt).toHaveBeenCalled();
    const review = within(await screen.findByRole("dialog", { name: "Soát hoá đơn" }));
    expect(review.getByText(/Đã đọc 1 dòng/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ Quán 007");
    fireEvent.click(review.getByRole("button", { name: "Huỷ" }));
    expect(screen.getByRole("dialog", { name: "Kho" })).toBeInTheDocument();
  });

  it("AC-35 / AC-40: Tiền hôm nay is edited and saved inside the sheet", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tiền & Sổ nợ" }));
    const s = within(sheet("Tiền & Sổ nợ"));
    expect(s.getByRole("tab", { name: /Tiền hôm nay/ })).toHaveAttribute("aria-selected", "true");
    expect(s.getByLabelText("Tiền mặt")).toHaveValue("1.600.000");
    expect(s.getByLabelText("Chuyển khoản")).toHaveValue("850.000");
    fireEvent.change(s.getByLabelText("Tiền mặt"), { target: { value: "1700000" } });
    await waitFor(() => expect(saveDay).toHaveBeenCalledWith(today, expect.objectContaining({ cash: 1_700_000 })), { timeout: 2000 });
    fireEvent.click(s.getByRole("button", { name: "Nói để ghi" }));
    expect(recorder.start).toHaveBeenCalled();
  });

  it("AC-40: Sổ nợ tab — owing list (hidden left out), Trả tiền and Ghi bán thiếu inside the sheet", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tiền & Sổ nợ" }));
    const el = sheet("Tiền & Sổ nợ");
    const s = within(el);
    fireEvent.click(s.getByRole("tab", { name: /Sổ nợ/ }));
    expect(el.querySelector('[data-sum="no"]')).toHaveTextContent("185.000 đ");
    const rows = within(s.getByRole("list", { name: "Đang nợ" })).getAllByRole("button");
    expect(rows.map((b) => b.textContent)).toEqual(["Anh Tư120.000 đ", "Chú Ba65.000 đ"]);
    fireEvent.click(rows[1]!);
    fireEvent.click(s.getByRole("button", { name: "Trả tiền" }));
    expect(screen.getByRole("dialog", { name: "Trả tiền: Chú Ba" })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog", { name: "Trả tiền: Chú Ba" })).getByRole("button", { name: "Đóng" }));
    fireEvent.click(s.getByRole("button", { name: "Ghi bán thiếu" }));
    expect(screen.getByRole("dialog", { name: "Ghi bán thiếu" })).toBeInTheDocument();
  });

  it("AC-41: the cart sheets have no way back to the old entry screens", () => {
    open();
    for (const z of ["Tổng quan", "Kho", "Tiền & Sổ nợ"]) {
      fireEvent.click(screen.getByRole("button", { name: z }));
      const hrefs = within(sheet(z)).queryAllByRole("link").map((a) => a.getAttribute("href"));
      for (const old of ["/nhap/tay", "/nhap/soat", "/tien", "/nhap", "/no"]) expect(hrefs).not.toContain(old);
      fireEvent.click(within(sheet(z)).getByRole("button", { name: "Đóng" }));
    }
  });

  it("v1.9: 'Ghi tiền trên xe' from Tổng quan opens the Tiền sheet straight away; Kho links to the categories", () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: "/", state: { zone: "tien" } }]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(sheet("Tiền & Sổ nợ")).toBeInTheDocument();
    fireEvent.click(within(sheet("Tiền & Sổ nợ")).getByRole("button", { name: "Đóng" }));
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    fireEvent.click(within(sheet("Kho")).getByRole("link", { name: /Xem kho theo danh mục/ }));
    expect(screen.getByRole("list", { name: "Danh mục" })).toBeInTheDocument();
  });

  it("the X button closes the sheet and the cart stays", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    fireEvent.click(within(sheet("Kho")).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Việc cần làm" })).toBeInTheDocument();
  });
});

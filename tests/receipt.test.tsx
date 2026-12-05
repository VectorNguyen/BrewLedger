// Task 9: photo → AI → review (AC-05…AC-09, AC-11).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import type { ReceiptDraft } from "../src/lib/receipt";
import type { Item } from "../src/lib/types";
import { applyPurchase, resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
const ai = vi.hoisted(() => ({
  downscale: vi.fn(async () => ({ base64: "AAAA", mime: "image/jpeg" as const })),
  readReceipt: vi.fn(),
}));
vi.mock("../src/data/receiptAi", () => ai);

const items: Item[] = [
  { id: "bbtm", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 3, red: 5, countMode: "daily", hidden: false },
  { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 0, red: 10, countMode: "daily", hidden: false },
];

const draft: ReceiptDraft = {
  supplier: "Tiệm bánh Như Lan",
  total: 240_000,
  lines: [
    { key: "l0", read: "BB trứng muối", qty: 5, unit: "bịch", unitPrice: 36_000, itemId: "bbtm", unsure: false },
    { key: "l1", read: "Sữa đặc Ông Thọ", qty: 2, unit: "lon", unitPrice: 30_000, newItem: { name: "Sữa đặc Ông Thọ", group: "Khác", unit: "lon" }, unsure: false },
    { key: "l2", read: "Cam ??", qty: 20, unit: "trái", itemId: "cam", unsure: true },
  ],
};

const review = (d: ReceiptDraft | null = draft) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: "/nhap/soat", state: d ? { draft: d } : null }]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const line = (read: string) => document.querySelector(`[data-line="${read}"]`) as HTMLElement;

beforeEach(() => {
  resetStore();
  store.items = items;
  ai.readReceipt.mockReset();
  ai.downscale.mockClear();
});

describe("Soát hoá đơn", () => {
  it("shows the conversion, the per-unit cost, the new-item chip and the unsure line", () => {
    review();
    expect(screen.getByText(/Đã đọc 3 dòng · Tổng 240\.000 đ/)).toBeInTheDocument();
    expect(within(line("BB trứng muối")).getByText(/Bánh bao trứng muối · 5 bịch × 4 = \+20 cái/)).toBeInTheDocument();
    expect(within(line("BB trứng muối")).getByText(/9\.000 đ\/cái/)).toBeInTheDocument();
    expect(within(line("Sữa đặc Ông Thọ")).getByText("Món mới")).toBeInTheDocument();
    expect(within(line("Cam ??")).getByText("AI chưa chắc, kiểm tra lại")).toBeInTheDocument();
    expect(line("Cam ??").className).toContain("bg-warning-soft");
  });

  it("warns when the lines don't add up to the receipt total", () => {
    review({ ...draft, total: 500_000, lines: draft.lines.slice(0, 2) });
    expect(screen.getByRole("note")).toHaveTextContent("Tổng các dòng là 240.000 đ, khác tổng hoá đơn 500.000 đ");
  });

  it("nothing is written before Xác nhận; Huỷ writes nothing (AC-08)", () => {
    review();
    expect(applyPurchase).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(applyPurchase).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nhập hàng");
  });

  it("Xác nhận sends one photo purchase with converted quantities and the new item (AC-09, AC-07)", async () => {
    review();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    expect(screen.getByRole("button", { name: "Đang nhập kho…" })).toBeDisabled();
    await waitFor(() => expect(applyPurchase).toHaveBeenCalledTimes(1));
    const p = (applyPurchase.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(p).toMatchObject({
      source: "photo",
      total: 240_000,
      supplier: "Tiệm bánh Như Lan",
      lines: [
        { itemId: "bbtm", read: "BB trứng muối", qty: 5, unit: "bịch", qtyBase: 20, unitPrice: 36_000 },
        { newItem: { name: "Sữa đặc Ông Thọ", group: "Khác", unit: "lon", red: 0 }, qty: 2, unit: "lon", qtyBase: 2, unitPrice: 30_000 },
        { itemId: "cam", qty: 20, unit: "trái", qtyBase: 20 },
      ],
    });
    expect(String(p.id)).toMatch(/^[0-9a-f-]{36}$/);
    expect(await screen.findByRole("status")).toHaveTextContent("Đã nhập kho 3 dòng");
  });

  it("every field is editable: change qty and remove a line", async () => {
    review();
    fireEvent.change(screen.getByLabelText("Số lượng dòng BB trứng muối"), { target: { value: "6" } });
    expect(within(line("BB trứng muối")).getByText(/6 bịch × 4 = \+24 cái/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ dòng Cam ??" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    await waitFor(() => expect(applyPurchase).toHaveBeenCalled());
    const lines = ((applyPurchase.mock.calls[0] as unknown[])[0] as { lines: unknown[] }).lines;
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ qtyBase: 24 });
  });

  it("blocks confirming a line without a quantity", () => {
    review();
    fireEvent.change(screen.getByLabelText("Số lượng dòng Cam ??"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Còn dòng chưa đủ thông tin");
    expect(line("Cam ??").className).toContain("border-danger");
    expect(applyPurchase).not.toHaveBeenCalled();
  });

  it("switching a line to a new item / back to an existing one", () => {
    review();
    fireEvent.change(screen.getByLabelText("Món cho dòng Cam ??"), { target: { value: "__new__" } });
    expect(within(line("Cam ??")).getByText("Món mới")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Món cho dòng Sữa đặc Ông Thọ"), { target: { value: "cam" } });
    expect(within(line("Sữa đặc Ông Thọ")).queryByText("Món mới")).toBeNull();
  });

  it("opening the review without a receipt explains what to do", () => {
    review(null);
    expect(screen.getByText("Chưa có hoá đơn để soát.")).toBeInTheDocument();
  });
});

describe("Nhập hàng: reading a photo", () => {
  const openTab = () =>
    render(
      <MemoryRouter initialEntries={["/nhap"]}>
        <AppRoutes />
      </MemoryRouter>,
    );
  const pick = () => fireEvent.change(screen.getByLabelText("Chụp hoá đơn"), { target: { files: [new File(["x"], "hd.jpg", { type: "image/jpeg" })] } });

  it("photo → reading → review screen", async () => {
    ai.readReceipt.mockResolvedValue(draft);
    openTab();
    expect(screen.getByText("Ảnh chỉ dùng để đọc, không lưu lại.")).toBeInTheDocument();
    pick();
    expect(await screen.findByText("Đang đọc hoá đơn…")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Soát hoá đơn" })).toBeInTheDocument();
    expect(ai.readReceipt).toHaveBeenCalledWith({ base64: "AAAA", mime: "image/jpeg" }, items, store.settings.groups);
  });

  it("AI error → friendly message, Thử lại and Nhập tay (AC-11)", async () => {
    ai.readReceipt.mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce(draft);
    openTab();
    pick();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Chưa đọc được hoá đơn");
    expect(alert).toHaveTextContent("Đọc lâu quá");
    expect(within(alert).getByRole("link", { name: "Nhập tay" })).toHaveAttribute("href", "/nhap/tay");
    fireEvent.click(within(alert).getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("heading", { name: "Soát hoá đơn" })).toBeInTheDocument();
    expect(ai.downscale).toHaveBeenCalledTimes(1);
  });

  it("camera is locked until the item list has loaded (the AI needs it to match)", () => {
    store.loading = true;
    openTab();
    expect(screen.getByLabelText("Chụp hoá đơn")).toBeDisabled();
    expect(screen.getByText("Đang tải danh sách món…")).toBeInTheDocument();
  });

  it("a receipt with no lines counts as unreadable", async () => {
    ai.readReceipt.mockResolvedValue({ lines: [] });
    openTab();
    pick();
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa đọc được hoá đơn");
  });
});

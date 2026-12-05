// Task 10: Nhập hàng không hoá đơn (AC-23).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { dayKey } from "../src/lib/dates";
import type { Item } from "../src/lib/types";
import { applyPurchase, resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
vi.mock("../src/data/receiptAi", () => ({ downscale: vi.fn(), readReceipt: vi.fn() }));

const mk = (id: string, name: string, unit: string, extra: Partial<Item> = {}): Item => ({ id, name, group: "Trái cây", unit, stock: 0, red: 5, countMode: "daily", hidden: false, ...extra });

beforeEach(() => {
  resetStore();
  store.items = [mk("dua", "Dừa xiêm", "trái"), mk("cam", "Cam sành", "trái"), mk("bb", "Bánh bao trứng muối", "cái", { group: "Bánh bao", pack: { unit: "bịch", size: 4 } })];
});

const open = () =>
  render(
    <MemoryRouter initialEntries={["/nhap/tay"]}>
      <AppRoutes />
    </MemoryRouter>,
  );

function pick(line: number, search: string, name: RegExp) {
  fireEvent.click(screen.getByRole("button", { name: `Chọn món dòng ${line}` }));
  const sheet = screen.getByRole("dialog", { name: "Chọn món" });
  fireEvent.change(within(sheet).getByPlaceholderText("Tìm hoặc gõ tên món mới…"), { target: { value: search } });
  fireEvent.click(within(within(sheet).getByRole("list", { name: "Kết quả" })).getByRole("button", { name }));
}
function setQty(label: string, v: string) {
  const input = screen.getByLabelText(label);
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: v } });
  fireEvent.blur(input);
}

describe("Nhập không hoá đơn", () => {
  it("AC-23: Dừa 10 trái + Cam 20 trái, tổng 320.000 → manual purchase without unit prices", async () => {
    open();
    pick(1, "dua", /Dừa xiêm/);
    setQty("Số lượng Dừa xiêm", "10");
    expect(screen.getByText("+10 trái")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm dòng" }));
    pick(2, "cam", /Cam sành/);
    setQty("Số lượng Cam sành", "20");
    fireEvent.change(screen.getByLabelText("Tổng tiền cả đơn"), { target: { value: "320000" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    await waitFor(() => expect(applyPurchase).toHaveBeenCalledTimes(1));
    const p = (applyPurchase.mock.calls[0] as unknown[])[0] as { lines: Record<string, unknown>[] } & Record<string, unknown>;
    expect(p).toMatchObject({
      source: "manual",
      day: dayKey(),
      total: 320_000,
      lines: [
        { itemId: "dua", qty: 10, unit: "trái", qtyBase: 10 },
        { itemId: "cam", qty: 20, unit: "trái", qtyBase: 20 },
      ],
    });
    for (const l of p.lines) expect(l).not.toHaveProperty("unitPrice");
    expect(await screen.findByRole("status")).toHaveTextContent("Đã nhập kho 2 dòng (nhập tay)");
  });

  it("has no unit-price field", () => {
    open();
    pick(1, "dua", /Dừa xiêm/);
    expect(screen.queryByLabelText(/Đơn giá/)).toBeNull();
    expect(screen.queryByText(/Đơn giá/)).toBeNull();
  });

  it("pack unit converts: 2 bịch bánh bao → +8 cái", async () => {
    open();
    pick(1, "bb", /Bánh bao trứng muối/);
    fireEvent.click(screen.getByRole("button", { name: "bịch" }));
    setQty("Số lượng Bánh bao trứng muối", "2");
    expect(screen.getByText("2 bịch × 4 = +8 cái")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tổng tiền cả đơn"), { target: { value: "120000" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    await waitFor(() => expect(applyPurchase).toHaveBeenCalledWith(expect.objectContaining({ lines: [{ itemId: "bb", qty: 2, unit: "bịch", qtyBase: 8 }] })));
  });

  it("＋ Món mới from the search text", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Chọn món dòng 1" }));
    const sheet = screen.getByRole("dialog", { name: "Chọn món" });
    fireEvent.change(within(sheet).getByPlaceholderText("Tìm hoặc gõ tên món mới…"), { target: { value: "Đá viên" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Món mới: “Đá viên”" }));
    fireEvent.change(within(sheet).getByLabelText("Nhóm"), { target: { value: "Khác" } });
    fireEvent.change(within(sheet).getByLabelText("Đơn vị đếm"), { target: { value: "bao" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Thêm món này" }));
    expect(screen.getByText("Món mới")).toBeInTheDocument();
    setQty("Số lượng Đá viên", "3");
    fireEvent.change(screen.getByLabelText("Tổng tiền cả đơn"), { target: { value: "45000" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    await waitFor(() =>
      expect(applyPurchase).toHaveBeenCalledWith(
        expect.objectContaining({ lines: [{ newItem: { name: "Đá viên", group: "Khác", unit: "bao", red: 0 }, qty: 3, unit: "bao", qtyBase: 3 }] }),
      ),
    );
  });

  it("blocks an empty line and a missing total; Huỷ writes nothing", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Còn dòng chưa chọn món");
    pick(1, "dua", /Dừa xiêm/);
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nhập kho" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Nhập tổng tiền cả đơn");
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(applyPurchase).not.toHaveBeenCalled();
  });
});

describe("Nhập hàng tab", () => {
  it("round ＋ button opens the manual screen; history labels Nhập tay", () => {
    store.purchases = [{ id: "p1", day: "2026-12-05", source: "manual", total: 320_000, lines: [{}, {}] }];
    render(
      <MemoryRouter initialEntries={["/nhap"]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(within(screen.getByRole("list", { name: "Lần nhập gần đây" })).getByText("Nhập tay")).toBeInTheDocument();
    const fab = screen.getByRole("link", { name: "Nhập hàng không hoá đơn" });
    expect(fab).toHaveAttribute("href", "/nhap/tay");
    fireEvent.click(fab);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nhập không hoá đơn");
  });
});

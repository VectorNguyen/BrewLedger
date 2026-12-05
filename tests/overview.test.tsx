// Task 11: Tổng quan (AC-16, AC-17).
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { addDays, dayKey } from "../src/lib/dates";
import { shortMoney } from "../src/screens/Overview";
import type { Item, Move } from "../src/lib/types";
import { resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
vi.mock("../src/data/receiptAi", () => ({ downscale: vi.fn(), readReceipt: vi.fn() }));

const today = dayKey();
const yesterday = addDays(today, -1);
const open = () =>
  render(
    <MemoryRouter initialEntries={["/tong-quan"]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const kpi = (label: string) => document.querySelector(`[data-kpi="${label}"]`) as HTMLElement;

const cam: Item = { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 10, red: 15, price: 25_000, countMode: "daily", hidden: false };
const mv = (d: string, h: number, type: Move["type"], delta: number, after: number): Move => ({
  id: `${d}${h}`, itemId: "cam", type, delta, after, day: d, at: new Date(`${d}T${String(h).padStart(2, "0")}:00:00+07:00`),
});

beforeEach(() => resetStore());

describe("Tổng quan", () => {
  it("empty: nothing entered today → 'Chưa ghi tiền hôm nay → Ghi ngay', no charts, no NaN (AC-17)", () => {
    open();
    expect(screen.getByRole("link", { name: /Chưa ghi tiền hôm nay.*Ghi ngay/ })).toHaveAttribute("href", "/tien");
    expect(screen.getByText(/Kỳ này chưa có số liệu/)).toBeInTheDocument();
    expect(document.querySelector("[data-kpi]")).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it("today: KPI cards with % vs the day before, expenses by type (AC-16)", () => {
    store.days = [
      { day: today, cash: 1_650_000, transfer: 590_000, expenses: [{ id: "a", amount: 450_000, type: "Nhập hàng" }, { id: "b", amount: 30_000, type: "Nguyên liệu lặt vặt" }] },
      { day: yesterday, cash: 2_000_000, transfer: 0, expenses: [] },
    ];
    open();
    expect(screen.queryByText("Chưa ghi tiền hôm nay")).toBeNull();
    expect(kpi("Thu")).toHaveTextContent("2.240.000 đ");
    expect(kpi("Thu")).toHaveTextContent("+12% so với hôm trước");
    expect(kpi("Chi")).toHaveTextContent("480.000 đ");
    expect(kpi("Chi")).toHaveTextContent("chưa có kỳ trước");
    expect(kpi("Lời")).toHaveTextContent("1.760.000 đ");
    const exp = within(screen.getByRole("list", { name: "Chi theo loại" })).getAllByRole("listitem");
    expect(exp[0]).toHaveTextContent("Nhập hàng450.000 đ");
  });

  it("week / month show the extra charts; ‹ goes back, › is disabled on the current period", () => {
    store.days = [{ day: today, cash: 1_000_000, transfer: 0, expenses: [] }];
    open();
    expect(screen.queryByRole("region", { name: "Tiền mặt và chuyển khoản theo ngày" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Tuần" }));
    expect(screen.getByRole("region", { name: "Tiền mặt và chuyển khoản theo ngày" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Tháng" }));
    expect(screen.getByRole("region", { name: "Thu cộng dồn: tháng này so với tháng trước" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Thu, chi và lời 6 tháng" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kỳ sau" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Kỳ trước" }));
    expect(screen.getByRole("button", { name: "Kỳ sau" })).toBeEnabled();
  });

  it("sold estimate with a deviation warning above the setting (and none when it's switched off)", () => {
    store.items = [cam];
    store.days = [{ day: today, cash: 800_000, transfer: 0, expenses: [] }];
    store.moves = [mv(yesterday, 21, "count", 0, 30), mv(today, 9, "in", 20, 50), mv(today, 21, "count", -40, 10)];
    const { unmount } = open();
    const sold = screen.getByRole("region", { name: "Ước tính bán ra" });
    expect(within(sold).getByText(/bán ~/)).toHaveTextContent("bán ~40 trái");
    expect(within(sold).getByText(/Doanh thu ước tính/)).toHaveTextContent("Doanh thu ước tính 1.000.000 đ · thu thực tế 800.000 đ");
    expect(within(sold).getByRole("note")).toHaveTextContent("Lệch 25% so với tiền thu");
    unmount();
    store.settings = { ...store.settings, deviationOn: false };
    open();
    expect(within(screen.getByRole("region", { name: "Ước tính bán ra" })).queryByRole("note")).toBeNull();
  });

  it("not enough counts → explains how to get an estimate", () => {
    store.days = [{ day: today, cash: 1, transfer: 0, expenses: [] }];
    open();
    expect(screen.getByText(/Cần ít nhất 2 lần đếm kho/)).toBeInTheDocument();
  });

  it("Sắp hết hàng lists up to 5 red/orange items and links to Kho", () => {
    store.items = Array.from({ length: 7 }, (_, i) => ({ ...cam, id: `i${i}`, name: `Món ${i}`, stock: i, red: 5 }));
    open();
    const card = screen.getByRole("link", { name: "Sắp hết hàng, xem kho" });
    expect(card).toHaveAttribute("href", "/kho");
    expect(within(card).getAllByRole("listitem")).toHaveLength(5);
  });

  it("shortMoney axis labels", () => {
    expect(shortMoney(1_650_000)).toBe("1,7tr");
    expect(shortMoney(800_000)).toBe("800k");
    expect(shortMoney(0)).toBe("0");
  });
});

// Task 7: tab Tiền (AC-12).
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { addDays, dayKey } from "../src/lib/dates";
import { dayLabel } from "../src/screens/Money";
import { resetStore, saveDay, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));

const open = () =>
  render(
    <MemoryRouter initialEntries={["/tien"]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const total = (label: string) => document.querySelector(`[data-total="${label}"]`)!.textContent;

async function addExpense(amount: string, type: string) {
  fireEvent.click(screen.getByRole("button", { name: "Thêm khoản chi" }));
  const sheet = screen.getByRole("dialog", { name: "Thêm khoản chi" });
  fireEvent.change(within(sheet).getByLabelText("Số tiền"), { target: { value: amount } });
  fireEvent.change(within(sheet).getByLabelText("Loại chi"), { target: { value: type } });
  fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

beforeEach(() => resetStore());

describe("tab Tiền", () => {
  it("1.650.000 + 800.000, chi 30.000 + 450.000 → Lời 1.970.000 đ", async () => {
    open();
    expect(screen.getByText(/^Hôm nay, /)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tiền mặt"), { target: { value: "1650000" } });
    fireEvent.change(screen.getByLabelText("Chuyển khoản"), { target: { value: "800.000 đ" } });
    expect(screen.getByLabelText("Tiền mặt")).toHaveValue("1.650.000");
    expect(screen.getByLabelText("Chuyển khoản")).toHaveValue("800.000");
    await addExpense("30000", "Nguyên liệu lặt vặt");
    await addExpense("450000", "Mặt bằng");
    expect(total("Thu")).toBe("2.450.000 đ");
    expect(total("Chi")).toBe("480.000 đ");
    expect(total("Lời")).toBe("1.970.000 đ");
  });

  it("auto-saves after typing stops and shows Đã lưu", async () => {
    vi.useFakeTimers();
    try {
      open();
      fireEvent.change(screen.getByLabelText("Tiền mặt"), { target: { value: "1" } });
      fireEvent.change(screen.getByLabelText("Tiền mặt"), { target: { value: "16" } });
      fireEvent.change(screen.getByLabelText("Tiền mặt"), { target: { value: "165000" } });
      expect(saveDay).not.toHaveBeenCalled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(650);
      });
      expect(saveDay).toHaveBeenCalledTimes(1);
      expect(saveDay).toHaveBeenCalledWith(dayKey(), { cash: 165_000 });
      expect(screen.getByText("Đã lưu")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("save failure shows a retry", async () => {
    saveDay.mockRejectedValueOnce(new Error("offline"));
    open();
    fireEvent.change(screen.getByLabelText("Tiền mặt"), { target: { value: "5000" } });
    const retry = await screen.findByRole("button", { name: /Chưa lưu được/ }, { timeout: 2000 });
    fireEvent.click(retry);
    await waitFor(() => expect(saveDay).toHaveBeenLastCalledWith(dayKey(), { cash: 5000 }));
    expect(await screen.findByText("Đã lưu")).toBeInTheDocument();
  });

  it("edits and deletes an expense; the Nhập hàng line from a receipt is read-only", async () => {
    store.days = [
      {
        day: dayKey(),
        cash: 0,
        transfer: 0,
        expenses: [
          { id: "a", amount: 30_000, type: "Nguyên liệu lặt vặt", note: "Đá viên" },
          { id: "p-1", amount: 450_000, type: "Nhập hàng", purchaseId: "1" },
        ],
      },
    ];
    open();
    const list = within(screen.getByRole("list", { name: "Khoản chi" }));
    expect(list.getByRole("link", { name: /Nhập hàng.*từ hoá đơn/ })).toHaveAttribute("href", "/nhap");
    fireEvent.click(list.getByRole("button", { name: /Đá viên/ }));
    fireEvent.change(screen.getByLabelText("Số tiền"), { target: { value: "35000" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(total("Chi")).toBe("485.000 đ"));
    fireEvent.click(list.getByRole("button", { name: /Đá viên/ }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    await waitFor(() => expect(total("Chi")).toBe("450.000 đ"));
    await waitFor(() =>
      expect(saveDay).toHaveBeenLastCalledWith(dayKey(), { expenses: [{ id: "p-1", amount: 450_000, type: "Nhập hàng", purchaseId: "1" }] }),
    );
  });

  it("an expense needs an amount", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Thêm khoản chi" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Nhập số tiền");
  });

  it("‹ goes to yesterday (old days are editable), › is disabled on today", () => {
    const y = addDays(dayKey(), -1);
    store.days = [{ day: y, cash: 900_000, transfer: 0, expenses: [] }];
    open();
    expect(screen.getByRole("button", { name: "Ngày sau" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Ngày trước" }));
    expect(screen.getByText(/^Hôm qua, /)).toBeInTheDocument();
    expect(screen.getByLabelText("Tiền mặt")).toHaveValue("900.000");
  });

  it("Sổ theo ngày lists the month's days with a total", () => {
    const t = dayKey();
    store.days = [
      { day: t, cash: 1_000_000, transfer: 0, expenses: [{ id: "x", amount: 200_000, type: "Khác" }] },
      { day: `${t.slice(0, 8)}01` === t ? t : `${t.slice(0, 8)}01`, cash: 500_000, transfer: 0, expenses: [] },
    ];
    open();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Cả tháng")).toBeInTheDocument();
    expect(within(table).getByText("Hôm nay")).toBeInTheDocument();
  });
});

describe("dayLabel", () => {
  it("names today, yesterday and weekdays", () => {
    expect(dayLabel("2026-12-05", "2026-12-05")).toBe("Hôm nay, 05/12");
    expect(dayLabel("2026-12-04", "2026-12-05")).toBe("Hôm qua, 04/12");
    expect(dayLabel("2026-12-01", "2026-12-05")).toBe("Thứ 3, 01/12");
    expect(dayLabel("2026-11-29", "2026-12-05")).toBe("Chủ nhật, 29/11");
  });
});

// Task 6: Đếm kho (AC-13).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import type { Item } from "../src/lib/types";
import { applyCount, resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));

const mk = (p: Partial<Item> & Pick<Item, "id" | "name" | "stock">): Item => ({
  group: "Bánh bao",
  unit: "cái",
  red: 5,
  countMode: "daily",
  hidden: false,
  ...p,
});

const open = () =>
  render(
    <MemoryRouter initialEntries={["/kho", "/kho/dem"]} initialIndex={1}>
      <AppRoutes />
    </MemoryRouter>,
  );

beforeEach(() => {
  resetStore();
  store.items = [mk({ id: "bb", name: "Bánh bao trứng muối", stock: 30 })];
});

describe("Đếm kho", () => {
  it("30 → 3 then save calls applyCount with [{itemId, value: 3}]", async () => {
    open();
    const input = screen.getByLabelText("Bánh bao trứng muối (cái)");
    expect(input).toHaveValue("30");
    expect(screen.getByText("hệ thống: 30 · không đổi")).toBeInTheDocument();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "3" } });
    fireEvent.blur(input);
    expect(screen.getByText("hệ thống: 30 → bán ~27")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lưu số đếm (1 món đổi)" }));
    await waitFor(() => expect(applyCount).toHaveBeenCalledTimes(1));
    expect(applyCount).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), [{ itemId: "bb", value: 3 }]);
    // back on Kho with a confirmation
    expect(await screen.findByRole("status")).toHaveTextContent("Đã lưu số đếm 1 món");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kho");
  });

  it("steppers −/+ change the value; unchanged items are still recorded", async () => {
    store.items.push(mk({ id: "cam", name: "Cam", group: "Trái cây", unit: "trái", stock: 12 }));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Giảm Bánh bao trứng muối (cái)" }));
    fireEvent.click(screen.getByRole("button", { name: /Lưu số đếm/ }));
    await waitFor(() => expect(applyCount).toHaveBeenCalled());
    expect(applyCount).toHaveBeenCalledWith(expect.any(String), [
      { itemId: "bb", value: 29 },
      { itemId: "cam", value: 12 },
    ]);
  });

  it("weekly items only when the switch is on; hidden never", () => {
    store.items.push(
      mk({ id: "cf", name: "Cà phê hạt", group: "Cà phê", unit: "kg", stock: 4, countMode: "weekly" }),
      mk({ id: "x", name: "Ổi", stock: 1, hidden: true }),
    );
    open();
    const list = () => within(screen.getByRole("list", { name: "Danh sách đếm" }));
    expect(list().queryByLabelText("Cà phê hạt (kg)")).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Đếm cả món theo tuần (1)" }));
    expect(list().getByLabelText("Cà phê hạt (kg)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Ổi (cái)")).toBeNull();
  });

  it("button locks while saving, error keeps the numbers", async () => {
    let fail!: (e: Error) => void;
    applyCount.mockImplementationOnce(() => new Promise((_, rej) => (fail = rej)));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Giảm Bánh bao trứng muối (cái)" }));
    fireEvent.click(screen.getByRole("button", { name: /Lưu số đếm/ }));
    expect(screen.getByRole("button", { name: "Đang lưu…" })).toBeDisabled();
    fail(new Error("offline"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa lưu được");
    expect(screen.getByLabelText("Bánh bao trứng muối (cái)")).toHaveValue("29");
  });

  it("count higher than the system shows the surplus, not a negative sale", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tăng Bánh bao trứng muối (cái)" }));
    expect(screen.getByText("hệ thống: 30 → dư 1 so với hệ thống")).toBeInTheDocument();
  });

  it("empty state links back to Kho", () => {
    store.items = [];
    open();
    expect(screen.getByText("Chưa có món nào cần đếm hằng ngày")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Lưu số đếm/ })).toBeNull();
  });
});

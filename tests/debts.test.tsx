// Task 13: Sổ nợ (spec v1.5, AC-24…26).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { dayKey } from "../src/lib/dates";
import { addDebt, deleteDebt, resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

beforeEach(() => {
  resetStore();
  store.debtors = [
    { id: "ba", name: "Chú Ba xe ôm", balance: 65_000, hidden: false, lastDay: "2026-12-05" },
    { id: "tu", name: "Cô Tư", balance: 120_000, hidden: false, lastDay: "2026-12-03" },
    { id: "nam", name: "Anh Năm", balance: 0, hidden: false },
  ];
  store.debts = [
    { id: "s1", debtorId: "ba", kind: "sale", amount: 25_000, day: "2026-12-04", items: "2 cà phê", at: new Date("2026-12-04T08:00:00+07:00") },
    { id: "s2", debtorId: "ba", kind: "sale", amount: 40_000, day: "2026-12-05", items: "bánh bao", at: new Date("2026-12-05T08:00:00+07:00") },
  ];
});

describe("Sổ nợ list", () => {
  it("total owed, biggest debt first, paid-off people folded away", () => {
    at("/no");
    expect(screen.getByTestId("debt-total")).toHaveTextContent("185.000 đ");
    const names = within(screen.getByRole("list", { name: "Đang nợ" }))
      .getAllByRole("link")
      .map((a) => a.getAttribute("data-debtor"));
    expect(names).toEqual(["Cô Tư", "Chú Ba xe ôm"]);
    expect(screen.queryByText("Anh Năm")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Đã trả hết (1)" }));
    expect(screen.getByText("Anh Năm")).toBeInTheDocument();
  });

  it("v1.9: no tab bar; the screen has a way back to the cart", () => {
    at("/no");
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("link", { name: "Về xe" })).toHaveAttribute("href", "/");
  });

  it("Ghi bán thiếu for a new person creates them in the same save", async () => {
    at("/no");
    fireEvent.click(screen.getByRole("button", { name: "Ghi bán thiếu" }));
    const sheet = screen.getByRole("dialog", { name: "Ghi bán thiếu" });
    fireEvent.change(within(sheet).getByLabelText("Người mua thiếu"), { target: { value: "Chị Sáu" } });
    expect(within(sheet).getByText("Người mới, sẽ được thêm vào sổ nợ")).toBeInTheDocument();
    fireEvent.change(within(sheet).getByLabelText("Mua gì (tuỳ chọn)"), { target: { value: "1 nước cam" } });
    fireEvent.change(within(sheet).getByLabelText("Số tiền thiếu"), { target: { value: "25000" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(addDebt).toHaveBeenCalledTimes(1));
    expect(addDebt).toHaveBeenCalledWith(
      expect.objectContaining({ newDebtor: { name: "Chị Sáu" }, kind: "sale", amount: 25_000, day: dayKey(), items: "1 nước cam", id: expect.any(String) }),
    );
  });

  it("typing part of an existing name (no accents) suggests the person", async () => {
    at("/no");
    fireEvent.click(screen.getByRole("button", { name: "Ghi bán thiếu" }));
    const sheet = screen.getByRole("dialog");
    fireEvent.change(within(sheet).getByLabelText("Người mua thiếu"), { target: { value: "chu ba" } });
    fireEvent.click(within(within(sheet).getByRole("list", { name: "Gợi ý người" })).getByRole("button", { name: /Chú Ba xe ôm/ }));
    fireEvent.change(within(sheet).getByLabelText("Số tiền thiếu"), { target: { value: "10000" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(addDebt).toHaveBeenCalledWith(expect.objectContaining({ debtorId: "ba", amount: 10_000 })));
  });

  it("needs a name and an amount", () => {
    at("/no");
    fireEvent.click(screen.getByRole("button", { name: "Ghi bán thiếu" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Nhập tên người mua thiếu");
    expect(addDebt).not.toHaveBeenCalled();
  });

  it("empty book explains what to do", () => {
    store.debtors = [];
    at("/no");
    expect(screen.getByText(/Chưa ai mua thiếu/)).toBeInTheDocument();
  });
});

describe("one person", () => {
  it("shows the balance and history across days", () => {
    at("/no/ba");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Chú Ba xe ôm");
    expect(screen.getByTestId("debtor-balance")).toHaveTextContent("65.000 đ");
    const hist = screen.getByRole("list", { name: "Lịch sử nợ" });
    expect(within(hist).getByText("2 cà phê")).toBeInTheDocument();
    expect(within(hist).getByText("bánh bao")).toBeInTheDocument();
    expect(within(hist).getByText("+25.000 đ")).toBeInTheDocument();
  });

  it("Trả tiền defaults to the full balance; partial payment works", async () => {
    at("/no/ba");
    fireEvent.click(screen.getByRole("button", { name: "Trả tiền" }));
    const sheet = screen.getByRole("dialog", { name: "Trả tiền: Chú Ba xe ôm" });
    expect(within(sheet).getByLabelText("Số tiền trả")).toHaveValue("65.000");
    fireEvent.change(within(sheet).getByLabelText("Số tiền trả"), { target: { value: "50000" } });
    expect(within(sheet).getByText("Trả một phần, còn nợ 15.000 đ")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByText("Chuyển khoản"));
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() =>
      expect(addDebt).toHaveBeenCalledWith(expect.objectContaining({ debtorId: "ba", kind: "pay", amount: 50_000, method: "transfer" })),
    );
  });

  it("a mistaken line can be deleted after confirming", async () => {
    at("/no/ba");
    fireEvent.click(screen.getByRole("button", { name: /bánh bao/ }));
    expect(screen.getByRole("dialog", { name: "Xoá dòng này?" })).toHaveTextContent("40.000 đ");
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    await waitFor(() => expect(deleteDebt).toHaveBeenCalledWith("s2"));
  });
});

describe("tab Tiền with credit (AC-25)", () => {
  it("Thu includes credit sold and excludes repayments, with an explanation line", () => {
    store.days = [{ day: dayKey(), cash: 1_000_000, transfer: 0, expenses: [], creditSold: 25_000, creditPaid: 50_000 }];
    at("/tien");
    expect(document.querySelector('[data-total="Thu"]')).toHaveTextContent("975.000 đ");
    expect(screen.getByTestId("credit-line")).toHaveTextContent("Thu gồm bán thiếu +25.000 đ · trừ trả nợ −50.000 đ");
  });
});

// v1.9 (spec 8.10, AC-42): no tab bar. Every full screen stands alone and has a way back to the cart.
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
import { AppRoutes } from "../src/App";

const at = (path: string, entries: string[] = [path]) =>
  render(
    <MemoryRouter initialEntries={entries}>
      <AppRoutes />
    </MemoryRouter>,
  );

describe("navigation without a tab bar", () => {
  it("no screen shows the old 5-tab bar", () => {
    for (const path of ["/tong-quan", "/kho", "/kho/dem", "/cai-dat", "/tien", "/nhap", "/no"]) {
      const { unmount } = at(path);
      expect(screen.queryByRole("navigation", { name: "Chức năng chính" })).toBeNull();
      unmount();
    }
  });

  it("Tổng quan and Kho go back to the cart; both have the gear to Cài đặt", () => {
    for (const path of ["/tong-quan", "/kho"]) {
      const { unmount } = at(path);
      expect(screen.getByRole("link", { name: "Về xe" })).toHaveAttribute("href", "/");
      expect(screen.getByRole("link", { name: "Cài đặt" })).toHaveAttribute("href", "/cai-dat");
      unmount();
    }
  });

  it("a sub-screen steps back in history (Kho → Đếm kho → back to Kho)", () => {
    at("/kho/dem", ["/kho", "/kho/dem"]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Đếm kho");
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kho");
  });

  it("a sub-screen opened directly (no history) goes back to the cart instead of leaving the app", () => {
    at("/kho/dem");
    expect(screen.getByRole("link", { name: "Về xe" })).toHaveAttribute("href", "/");
  });

  it("renders only the Cài đặt screen on /cai-dat", () => {
    at("/cai-dat");
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Cài đặt");
  });

  it("routes each path to its screen", () => {
    const cases: [string, string][] = [
      ["/tong-quan", "Tổng quan"],
      ["/kho", "Kho"],
      ["/tien", "Tiền"],
      ["/nhap", "Nhập hàng"],
      ["/nhap/soat", "Soát hoá đơn"],
      ["/nhap/tay", "Nhập không hoá đơn"],
    ];
    for (const [path, title] of cases) {
      const { unmount } = at(path);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
      unmount();
    }
  });
});

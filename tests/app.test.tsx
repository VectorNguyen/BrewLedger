// AC-02, AC-03: four separate function tabs; Cài đặt is its own screen.
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
import { AppRoutes } from "../src/App";
import { TabBar } from "../src/ui/TabBar";

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

describe("navigation", () => {
  it("shows exactly 5 tabs with Vietnamese labels, Kho active on /kho", () => {
    at("/kho");
    const nav = screen.getByRole("navigation", { name: "Chức năng chính" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Tổng quan", "Tiền", "Kho", "Nhập hàng", "Sổ nợ"]);
    expect(within(nav).getByRole("link", { name: "Kho" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Tổng quan" })).not.toHaveAttribute("aria-current");
  });

  it("keeps the parent tab active on a sub-screen (/kho/dem)", () => {
    at("/kho/dem");
    expect(screen.getByRole("link", { name: "Kho" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Đếm kho");
    expect(screen.getByRole("button", { name: "Quay lại" })).toBeInTheDocument();
  });

  it("renders only the Cài đặt screen on /cai-dat", () => {
    at("/cai-dat");
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Cài đặt");
    for (const other of ["Tổng quan", "Tiền", "Kho", "Nhập hàng", "Sổ nợ"]) {
      expect(screen.queryByRole("heading", { name: other })).toBeNull();
    }
    expect(screen.queryByRole("link", { current: "page" })).toBeNull();
  });

  it("every main tab has a gear link to Cài đặt", () => {
    for (const path of ["/tong-quan", "/tien", "/kho", "/nhap", "/no"]) {
      const { unmount } = at(path);
      expect(screen.getByRole("link", { name: "Cài đặt" })).toHaveAttribute("href", "/cai-dat");
      unmount();
    }
  });

  it("routes each tab path to its screen", () => {
    const cases: [string, string][] = [
      ["/tong-quan", "Tổng quan"],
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

describe("TabBar badge", () => {
  it("shows the red-item count on Kho only", () => {
    render(
      <MemoryRouter>
        <TabBar badge={3} />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("3 món sắp hết")).toHaveTextContent("3");
  });

  it("hides the badge when there is nothing red", () => {
    render(
      <MemoryRouter>
        <TabBar badge={0} />
      </MemoryRouter>,
    );
    expect(screen.queryByLabelText(/món sắp hết/)).toBeNull();
  });
});

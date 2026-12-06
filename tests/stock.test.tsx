// Task 5: tab Kho + sheet sửa món (AC-04, AC-15, AC-21).
import { render, screen, within, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import type { Item } from "../src/lib/types";
import { resetStore, saveItem, saveSettings, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));

const mk = (p: Partial<Item> & Pick<Item, "id" | "name" | "stock" | "red">): Item => ({
  group: "Trái cây",
  unit: "trái",
  countMode: "daily",
  hidden: false,
  ...p,
});

const open = (path = "/kho") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

const names = () =>
  within(screen.getByRole("list", { name: "Danh sách món" }))
    .getAllByRole("button")
    .map((b) => b.getAttribute("data-item"));

beforeEach(() => {
  resetStore();
  store.items = [
    mk({ id: "bb", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", stock: 50, red: 5, pack: { unit: "bịch", size: 4 } }),
    mk({ id: "cam", name: "Cam", stock: 7, red: 5 }),
    mk({ id: "dua", name: "Dừa", stock: 2, red: 5 }),
    mk({ id: "old", name: "Ổi", stock: 0, red: 1, hidden: true }),
  ];
});

const fruit = "/kho?nhom=Tr%C3%A1i%20c%C3%A2y";

describe("Kho — categories first (v1.9, AC-44)", () => {
  it("shows only the categories, with item and alert counts; no tab bar; back goes to the cart", () => {
    open();
    expect(screen.queryByRole("list", { name: "Danh sách món" })).toBeNull();
    const cats = within(screen.getByRole("list", { name: "Danh mục" })).getAllByRole("link");
    const fruitCard = cats.find((a) => a.getAttribute("data-group") === "Trái cây")!;
    expect(fruitCard).toHaveTextContent("2 món");
    expect(fruitCard).toHaveTextContent("1 sắp hết");
    expect(fruitCard).toHaveTextContent("1 nên nhập");
    expect(cats.find((a) => a.getAttribute("data-group") === "Bánh bao")).toHaveTextContent("Đủ hàng");
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("link", { name: "Về xe" })).toHaveAttribute("href", "/");
  });

  it("tapping a category lists its items; back returns to the categories", () => {
    open();
    fireEvent.click(within(screen.getByRole("list", { name: "Danh mục" })).getByText("Bánh bao"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bánh bao");
    expect(names()).toEqual(["Bánh bao trứng muối"]);
    fireEvent.click(screen.getByRole("link", { name: "Quay lại" }));
    expect(screen.getByRole("list", { name: "Danh mục" })).toBeInTheDocument();
  });
});

describe("Kho list inside a category (AC-15)", () => {
  it("orders red → orange → ok, hides hidden items", () => {
    open(fruit);
    expect(names()).toEqual(["Dừa", "Cam"]);
    const row = screen.getByRole("button", { name: /Dừa/ });
    expect(row).toHaveTextContent("còn 2 trái");
    expect(row).toHaveTextContent("Đỏ ≤ 5 · Cam ≤ 7,5");
    expect(within(row).getByText("Sắp hết")).toBeInTheDocument();
    expect(within(screen.getByRole("button", { name: /^Cam/ })).getByText("Nên nhập")).toBeInTheDocument();
  });

  it("search inside a big category ignores accents and understands BB", () => {
    store.items = [...store.items, ...["Bánh bao gà", "Bánh bao chay", "Bánh bao xá xíu", "Bánh bao đậu", "Bánh bao kim sa"].map((name, i) => mk({ id: `b${i}`, name, group: "Bánh bao", unit: "cái", stock: 30, red: 5 }))];
    open("/kho?nhom=B%C3%A1nh%20bao");
    fireEvent.change(screen.getByPlaceholderText("Tìm món…"), { target: { value: "bb trung" } });
    expect(names()).toEqual(["Bánh bao trứng muối"]);
    fireEvent.change(screen.getByPlaceholderText("Tìm món…"), { target: { value: "xa xiu" } });
    expect(names()).toEqual(["Bánh bao xá xíu"]);
  });

  it("a changed group threshold factor recolours the list", () => {
    store.settings = { ...store.settings, orangeFactor: 1 };
    open(fruit);
    expect(within(screen.getByRole("button", { name: /^Cam/ })).getByText("Đủ")).toBeInTheDocument();
  });
});

describe("states", () => {
  it("empty: Chưa có món nào → Thêm món đầu tiên", () => {
    store.items = [];
    open();
    expect(screen.getByText("Chưa có món nào")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm món đầu tiên" }));
    expect(screen.getByRole("dialog", { name: "Thêm món" })).toBeInTheDocument();
  });

  it("loading shows a skeleton", () => {
    store.loading = true;
    open();
    expect(screen.getByLabelText("Đang tải")).toHaveAttribute("aria-busy", "true");
  });

  it("error shows a retry box", () => {
    store.error = new Error("offline");
    open();
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được kho");
  });
});

describe("item sheet (AC-04, AC-21)", () => {
  it("raising the red level changes the chip immediately", () => {
    open(fruit);
    fireEvent.click(screen.getByRole("button", { name: /^Cam/ }));
    const sheet = screen.getByRole("dialog", { name: "Sửa món: Cam" });
    expect(within(sheet).getByText("Nên nhập")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "Tăng Mức báo đỏ" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Tăng Mức báo đỏ" }));
    expect(within(sheet).getByText("Sắp hết")).toBeInTheDocument();
  });

  it("saves edits without touching stock", async () => {
    open(fruit);
    fireEvent.click(screen.getByRole("button", { name: /^Cam/ }));
    const sheet = screen.getByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "Tăng Mức báo đỏ" }));
    fireEvent.click(within(sheet).getByLabelText("Đặt mức cam riêng"));
    fireEvent.change(within(sheet).getByLabelText("Giá bán (tuỳ chọn)"), { target: { value: "25.000" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(saveItem).toHaveBeenCalledTimes(1));
    expect(saveItem).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Cam", red: 6, orange: 8, price: 25_000, pack: null, hidden: false }),
      "cam",
    );
    expect((saveItem.mock.calls[0] as unknown[])[0]).not.toHaveProperty("stock");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("adds an item in a new group and registers the group", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Thêm món" }));
    const sheet = screen.getByRole("dialog", { name: "Thêm món" });
    fireEvent.change(within(sheet).getByLabelText("Tên món"), { target: { value: "Sữa đặc" } });
    fireEvent.change(within(sheet).getByLabelText("Nhóm"), { target: { value: "__new__" } });
    fireEvent.change(within(sheet).getByLabelText("Tên nhóm mới"), { target: { value: "Sữa" } });
    fireEvent.change(within(sheet).getByLabelText("Đơn vị đếm"), { target: { value: "hộp" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Tăng Tồn hiện tại" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(saveItem).toHaveBeenCalled());
    expect(saveSettings).toHaveBeenCalledWith({ groups: [...store.settings.groups, "Sữa"] });
    expect(saveItem).toHaveBeenCalledWith(expect.objectContaining({ name: "Sữa đặc", group: "Sữa", unit: "hộp", stock: 1 }), undefined);
  });

  it("blocks a duplicate name in the same group", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Thêm món" }));
    const sheet = screen.getByRole("dialog");
    fireEvent.change(within(sheet).getByLabelText("Nhóm"), { target: { value: "Trái cây" } });
    fireEvent.change(within(sheet).getByLabelText("Tên món"), { target: { value: "dua" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(await within(sheet).findByRole("alert")).toHaveTextContent("Nhóm Trái cây đã có món “Dừa”");
    expect(saveItem).not.toHaveBeenCalled();
  });

  it("Ẩn món hides instead of deleting", async () => {
    open(fruit);
    fireEvent.click(screen.getByRole("button", { name: /Dừa/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ẩn món" }));
    await waitFor(() => expect(saveItem).toHaveBeenCalledWith(expect.objectContaining({ hidden: true }), "dua"));
  });
});

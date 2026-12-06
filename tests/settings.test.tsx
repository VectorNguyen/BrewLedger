// Task 8: Cài đặt (AC-21).
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { itemStatus } from "../src/lib/stock";
import { DEFAULT_SETTINGS, type Item } from "../src/lib/types";
import { bulkScaleGroup, renameGroup, resetStore, saveSettings, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

const fruit = (id: string, name: string, stock: number, red: number): Item => ({ id, name, group: "Trái cây", unit: "trái", stock, red, countMode: "daily", hidden: false });

beforeEach(() => {
  resetStore();
  store.items = [fruit("cam", "Cam", 9, 5), fruit("dua", "Dừa", 30, 10)];
});

describe("Cài đặt", () => {
  it("orangeFactor 1.5 → 2 turns {stock 9, red 5} from ok to orange", async () => {
    expect(itemStatus({ stock: 9, red: 5 }, DEFAULT_SETTINGS)).toBe("ok");
    expect(itemStatus({ stock: 9, red: 5 }, { ...DEFAULT_SETTINGS, orangeFactor: 2 })).toBe("orange");

    const { unmount } = at("/cai-dat");
    const input = screen.getByLabelText("Hệ số mức cam");
    expect(input).toHaveValue("1,5");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "2" } });
    fireEvent.blur(input);
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ orangeFactor: 2 }), { timeout: 2000 });
    expect(await screen.findByText("Đã lưu")).toBeInTheDocument();
    unmount();

    // Kho reflects the new factor immediately (live settings)
    store.settings = { ...store.settings, orangeFactor: 2 };
    at("/kho?nhom=Tr%C3%A1i%20c%C3%A2y");
    expect(within(screen.getByRole("button", { name: /^Cam/ })).getByText("Nên nhập")).toBeInTheDocument();
  });

  it("steppers batch quick taps into one save", async () => {
    vi.useFakeTimers();
    try {
      at("/cai-dat");
      const plus = screen.getByRole("button", { name: "Tăng Tính trung bình bán trên" });
      fireEvent.click(plus);
      fireEvent.click(plus);
      fireEvent.click(plus);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(600);
      });
      expect(saveSettings).toHaveBeenCalledTimes(1);
      expect(saveSettings).toHaveBeenCalledWith({ avgWindow: 17 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("turning off the days-left warning saves at once and hides its stepper", async () => {
    at("/cai-dat");
    fireEvent.click(screen.getByRole("switch", { name: "Báo khi chỉ còn đủ bán vài ngày" }));
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ daysLeftOn: false }));
    expect(screen.queryByLabelText("Số ngày")).toBeNull();
  });

  it("values are clamped to the allowed range", async () => {
    at("/cai-dat");
    const input = screen.getByLabelText("Hệ số mức cam");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.blur(input);
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ orangeFactor: 5 }), { timeout: 2000 });
  });

  it("group thresholds: Trái cây ×2 calls bulkScaleGroup and shows a preview", async () => {
    bulkScaleGroup.mockResolvedValueOnce(2);
    at("/cai-dat");
    expect(screen.getByLabelText("Nhóm cần đổi ngưỡng")).toHaveValue("Trái cây");
    expect(screen.getByText("2 món · ví dụ Cam: đỏ 5 → 10")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "×1,5" }));
    expect(screen.getByText("2 món · ví dụ Cam: đỏ 5 → 7,5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "×2" }));
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng cho nhóm Trái cây" }));
    await waitFor(() => expect(bulkScaleGroup).toHaveBeenCalledWith("Trái cây", 2));
    expect(await screen.findByRole("status")).toHaveTextContent("Đã đổi ngưỡng 2 món nhóm Trái cây ×2");
  });

  it("adds a group, blocks duplicates (ignoring accents)", async () => {
    at("/cai-dat");
    const add = screen.getByLabelText("Thêm nhóm món");
    fireEvent.change(add, { target: { value: "Sữa" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào Nhóm món" }));
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ groups: [...DEFAULT_SETTINGS.groups, "Sữa"] }));
    fireEvent.change(add, { target: { value: "trai cay" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào Nhóm món" }));
    expect(screen.getByRole("alert")).toHaveTextContent("“trai cay” đã có");
  });

  it("renames a group everywhere", async () => {
    at("/cai-dat");
    fireEvent.click(screen.getByRole("button", { name: "Đổi tên Trái cây" }));
    const sheet = screen.getByRole("dialog", { name: "Đổi tên “Trái cây”" });
    fireEvent.change(within(sheet).getByLabelText("Tên mới"), { target: { value: "Hoa quả" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(renameGroup).toHaveBeenCalledWith("Trái cây", "Hoa quả"));
    expect(within(screen.getByRole("list", { name: "Nhóm món" })).getByText("Hoa quả")).toBeInTheDocument();
  });

  it("hides an expense type; Nhập hàng is locked", async () => {
    at("/cai-dat");
    const list = within(screen.getByRole("list", { name: "Loại chi" }));
    expect(list.queryByRole("button", { name: "Ẩn Nhập hàng" })).toBeNull();
    expect(list.getByText("· tự tạo từ hoá đơn")).toBeInTheDocument();
    fireEvent.click(list.getByRole("button", { name: "Ẩn Điện nước" }));
    await waitFor(() =>
      expect(saveSettings).toHaveBeenCalledWith({ expenseTypes: DEFAULT_SETTINGS.expenseTypes.filter((t) => t !== "Điện nước") }),
    );
  });
});

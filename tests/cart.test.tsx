// Task 15: màn hình chính "Xe cà phê 3D" (AC-32…AC-35, AC-37). jsdom has no WebGL, so these
// run on the fallback buttons, which open exactly the same sheets as tapping the 3D objects.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { dayKey } from "../src/lib/dates";
import type { Item } from "../src/lib/types";
import { resetStore, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
const ai = vi.hoisted(() => ({ downscale: vi.fn(async () => ({ base64: "AA", mime: "image/jpeg" })), readReceipt: vi.fn() }));
vi.mock("../src/data/receiptAi", () => ai);
vi.mock("../src/data/voiceAi", () => ({ readVoice: vi.fn(), toAudio: vi.fn() }));
const recorder = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }));
vi.mock("../src/ui/useRecorder", () => ({
  MAX_SECONDS: 30,
  useRecorder: () => ({ state: "idle", seconds: 0, start: recorder.start, stop: recorder.stop }),
}));

const today = dayKey();
const cam: Item = { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 4, red: 15, countMode: "daily", hidden: false };
const bb: Item = { id: "bb", name: "Bánh bao trứng cút", group: "Bánh bao", unit: "cái", stock: 40, red: 5, countMode: "daily", hidden: false };

const open = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const sheet = (name: string) => screen.getByRole("dialog", { name });

beforeEach(() => {
  resetStore();
  store.items = [cam, bb];
  store.days = [{ day: today, cash: 1_600_000, transfer: 850_000, expenses: [{ id: "x", amount: 600_000, type: "Nhập hàng" }] }];
  store.debtors = [
    { id: "ba", name: "Chú Ba", balance: 65_000, hidden: false },
    { id: "tu", name: "Anh Tư", balance: 120_000, hidden: false },
    { id: "an", name: "Cô Ẩn", balance: 999_000, hidden: true },
  ];
  recorder.start.mockClear();
  ai.readReceipt.mockReset();
});

describe("Xe cà phê 3D — màn hình chính", () => {
  it("AC-32 / AC-37: / opens the cart home with no tab bar; without WebGL there are 3 big buttons", () => {
    open();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ Quán 007");
    expect(screen.queryByRole("navigation", { name: "Chức năng chính" })).toBeNull();
    const nav = within(screen.getByRole("navigation", { name: "Việc cần làm" }));
    expect(nav.getAllByRole("button").map((b) => b.textContent)).toEqual(["Tổng quan", "Kho", "Tiền & Sổ nợ"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("link", { name: /Quản lý/ })).toHaveAttribute("href", "/tong-quan");
  });

  it("AC-33: Tổng quan sheet shows today's numbers, debts and low stock", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tổng quan" }));
    const s = sheet("Tổng quan");
    expect(s.querySelector('[data-sum="loi"]')).toHaveTextContent("1.850.000 đ");
    expect(s.querySelector('[data-sum="thu"]')).toHaveTextContent("2.450.000 đ");
    expect(s.querySelector('[data-sum="chi"]')).toHaveTextContent("600.000 đ");
    expect(s.querySelector('[data-sum="no"]')).toHaveTextContent("185.000 đ");
    expect(within(s).getByText("Cam sành")).toBeInTheDocument();
    expect(within(s).queryByText("Bánh bao trứng cút")).toBeNull();
    expect(within(s).getByRole("link", { name: "Xem tổng quan đầy đủ" })).toHaveAttribute("href", "/tong-quan");
  });

  it("AC-34: Kho sheet — hand opens manual entry with ＋ Thêm dòng; photo and mic are there; red first", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    const s = within(sheet("Kho"));
    expect(s.getByLabelText("Chụp hoá đơn")).toHaveAttribute("capture", "environment");
    fireEvent.click(s.getByRole("button", { name: "Nói" }));
    expect(recorder.start).toHaveBeenCalled();
    const names = s.getAllByRole("listitem").map((li) => li.textContent);
    expect(names[0]).toMatch(/^Cam sành/);
    expect(names[0]).toMatch(/Sắp hết/);
    fireEvent.click(s.getByRole("link", { name: "Nhập bằng tay" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nhập không hoá đơn");
    expect(screen.getByRole("button", { name: /Thêm dòng/ })).toBeInTheDocument();
  });

  it("AC-34: a photo from the Kho sheet goes through the AI to the review screen", async () => {
    ai.readReceipt.mockResolvedValue({ supplier: "", total: 0, lines: [{ text: "Cam 1 thùng" }] });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    const input = within(sheet("Kho")).getByLabelText("Chụp hoá đơn");
    await act(async () => fireEvent.change(input, { target: { files: [new File(["x"], "hd.jpg", { type: "image/jpeg" })] } }));
    expect(ai.readReceipt).toHaveBeenCalled();
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Soát hoá đơn");
  });

  it("AC-35: Tiền & Sổ nợ sheet — today's money, voice, links to Tiền and Sổ nợ; hidden debtors left out", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tiền & Sổ nợ" }));
    const el = sheet("Tiền & Sổ nợ");
    const s = within(el);
    expect(el.querySelector('[data-sum="cash"]')).toHaveTextContent("1.600.000 đ");
    expect(el.querySelector('[data-sum="transfer"]')).toHaveTextContent("850.000 đ");
    expect(el.querySelector('[data-sum="no"]')).toHaveTextContent("185.000 đ");
    expect(within(s.getByRole("list", { name: "Nợ nhiều nhất" })).getAllByRole("link").map((a) => a.textContent)).toEqual(["Anh Tư120.000 đ", "Chú Ba65.000 đ"]);
    expect(s.getByRole("link", { name: "Ghi tiền hôm nay" })).toHaveAttribute("href", "/tien");
    expect(s.getByRole("link", { name: "Mở sổ nợ" })).toHaveAttribute("href", "/no");
    fireEvent.click(s.getByRole("button", { name: "Nói để ghi" }));
    expect(recorder.start).toHaveBeenCalled();
  });

  it("the X button closes the sheet and the cart stays", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kho" }));
    fireEvent.click(within(sheet("Kho")).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Việc cần làm" })).toBeInTheDocument();
  });
});

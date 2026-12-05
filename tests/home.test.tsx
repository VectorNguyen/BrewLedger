// Task 14: màn hình nói để ghi (AC-27…AC-31).
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../src/App";
import { dayKey } from "../src/lib/dates";
import type { VoiceDraft } from "../src/lib/voice";
import type { Item } from "../src/lib/types";
import { addDebt, addExpense, applyCount, applyPurchase, resetStore, saveDay, store } from "./fakeRepo";

vi.mock("../src/data/repo", () => import("./fakeRepo"));
vi.mock("../src/data/receiptAi", () => ({ downscale: vi.fn(), readReceipt: vi.fn() }));
const voice = vi.hoisted(() => ({ readVoice: vi.fn(), toAudio: vi.fn(async () => ({ base64: "AA", mime: "audio/webm" })) }));
vi.mock("../src/data/voiceAi", () => voice);
const recorder = vi.hoisted(() => ({ state: "idle" as string, onDone: null as null | ((b: Blob) => void), start: vi.fn(), stop: vi.fn() }));
vi.mock("../src/ui/useRecorder", () => ({
  MAX_SECONDS: 30,
  useRecorder: (onDone: (b: Blob) => void) => {
    recorder.onDone = onDone;
    return { state: recorder.state, seconds: 0, start: recorder.start, stop: recorder.stop };
  },
}));

const today = dayKey();
const bb: Item = { id: "bbtm", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 7, red: 5, countMode: "daily", hidden: false };

const draft: VoiceDraft = {
  heard: "tiền mặt một triệu sáu, chuyển khoản tám trăm, mua đá ba chục, nhập 5 bịch bánh bao trứng muối hết 180 nghìn, còn 3 bánh bao, chú Ba nợ 25 nghìn",
  actions: [
    { key: "a0", kind: "money", cash: 1_600_000, transfer: 800_000 },
    { key: "a1", kind: "expense", amount: 30_000, type: "Nguyên liệu lặt vặt", note: "đá" },
    { key: "a2", kind: "stockIn", total: 180_000, lines: [{ itemId: "bbtm", name: "Bánh bao trứng muối", qty: 5, unit: "bịch", qtyBase: 20, label: "5 bịch × 4 = +20 cái" }] },
    { key: "a3", kind: "count", counts: [{ itemId: "bbtm", name: "Bánh bao trứng muối", value: 3, unit: "cái" }] },
    { key: "a4", kind: "debt", debt: "sale", name: "Chú Ba", amount: 25_000 },
  ],
  problems: ["“sữa đặc” chưa có trong kho, chưa ghi"],
};

const open = () =>
  render(
    <MemoryRouter initialEntries={["/noi"]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const speak = async () => {
  await act(async () => recorder.onDone!(new Blob(["x"], { type: "audio/webm" })));
};

beforeEach(() => {
  resetStore();
  store.items = [bb];
  store.days = [{ day: today, cash: 500_000, transfer: 0, expenses: [{ id: "x", amount: 100_000, type: "Khác" }] }];
  store.debtors = [{ id: "tu", name: "Cô Tư", balance: 120_000, hidden: false }];
  recorder.state = "idle";
  recorder.start.mockClear();
  voice.readVoice.mockReset();
});

describe("Màn hình nói để ghi", () => {
  it("AC-27: big mic, today's numbers, no tab bar, Quản lý → /tong-quan", () => {
    open();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ Quán 007");
    const mic = screen.getByRole("button", { name: "Bấm để nói" });
    expect(mic.className).toContain("size-44");
    expect(document.querySelector('[data-today="Thu"]')).toHaveTextContent("500.000 đ");
    expect(document.querySelector('[data-today="Lời"]')).toHaveTextContent("400.000 đ");
    expect(screen.getByRole("link", { name: /Khách nợ/ })).toHaveTextContent("120.000 đ");
    expect(screen.getByRole("link", { name: /Sắp hết/ })).toHaveTextContent("1 món");
    expect(screen.queryByRole("navigation", { name: "Chức năng chính" })).toBeNull();
    fireEvent.click(mic);
    expect(recorder.start).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: /Quản lý/ }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tổng quan");
    expect(screen.getByRole("link", { name: "Tổng quan" })).toHaveAttribute("aria-current", "page");
  });

  it("AC-28…31: what was heard is shown in plain words before saving", async () => {
    voice.readVoice.mockResolvedValue(draft);
    open();
    await speak();
    const sheet = await screen.findByRole("dialog", { name: "Mẹ xem lại giúp con" });
    expect(voice.readVoice).toHaveBeenCalledWith({ base64: "AA", mime: "audio/webm" }, [bb], store.settings.expenseTypes, store.debtors);
    const list = within(within(sheet).getByRole("list", { name: "Sẽ lưu" }));
    expect(list.getByText("Tiền mặt hôm nay: 1.600.000 đ")).toBeInTheDocument();
    expect(list.getByText("thay số cũ 500.000 đ")).toBeInTheDocument();
    expect(list.getByText("Chuyển khoản hôm nay: 800.000 đ")).toBeInTheDocument();
    expect(list.getByText(/Chi đá: 30\.000 đ/)).toBeInTheDocument();
    expect(list.getByText("Nhập hàng, tổng 180.000 đ")).toBeInTheDocument();
    expect(list.getByText("Bánh bao trứng muối: 5 bịch × 4 = +20 cái")).toBeInTheDocument();
    expect(list.getByText("Đếm kho: Bánh bao trứng muối còn 3 cái")).toBeInTheDocument();
    expect(list.getByText("Chú Ba mua thiếu 25.000 đ")).toBeInTheDocument();
    expect(within(sheet).getByRole("note")).toHaveTextContent("“sữa đặc” chưa có trong kho");
    expect(saveDay).not.toHaveBeenCalled();
  });

  it("Đúng rồi, lưu → each action goes through the existing writers with stable ids", async () => {
    voice.readVoice.mockResolvedValue(draft);
    open();
    await speak();
    fireEvent.click(await screen.findByRole("button", { name: "Đúng rồi, lưu" }));
    expect(await screen.findByText("Đã lưu")).toBeInTheDocument();
    expect(saveDay).toHaveBeenCalledWith(today, { cash: 1_600_000, transfer: 800_000 });
    expect(addExpense).toHaveBeenCalledWith(today, expect.objectContaining({ amount: 30_000, type: "Nguyên liệu lặt vặt", note: "đá", id: expect.stringMatching(/^v-.+-a1$/) }));
    expect(applyPurchase).toHaveBeenCalledWith(
      expect.objectContaining({ source: "voice", total: 180_000, day: today, lines: [{ itemId: "bbtm", qty: 5, unit: "bịch", qtyBase: 20 }], id: expect.stringMatching(/^v-.+-a2$/) }),
    );
    expect(applyCount).toHaveBeenCalledWith(today, [{ itemId: "bbtm", value: 3 }]);
    expect(addDebt).toHaveBeenCalledWith(expect.objectContaining({ newDebtor: { name: "Chú Ba" }, kind: "sale", amount: 25_000, day: today }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Huỷ and Nói lại save nothing", async () => {
    voice.readVoice.mockResolvedValue(draft);
    open();
    await speak();
    fireEvent.click(await screen.findByRole("button", { name: "Nói lại" }));
    expect(recorder.start).toHaveBeenCalled();
    await speak();
    fireEvent.click(await screen.findByRole("button", { name: "Huỷ" }));
    expect(saveDay).not.toHaveBeenCalled();
    expect(applyPurchase).not.toHaveBeenCalled();
  });

  it("nothing understood → ask to say it again, nothing saved", async () => {
    voice.readVoice.mockResolvedValue({ heard: "ờ ờ", actions: [], problems: [] });
    open();
    await speak();
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa nghe rõ, mẹ nói lại nhé.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("only unknown items → the problem is the message", async () => {
    voice.readVoice.mockResolvedValue({ heard: "nhập 2 hộp sữa", actions: [], problems: ["“sữa” chưa có trong kho, chưa ghi"] });
    open();
    await speak();
    expect(await screen.findByRole("alert")).toHaveTextContent("“sữa” chưa có trong kho");
  });

  it("AI timeout → friendly retry message", async () => {
    voice.readVoice.mockRejectedValue(new Error("timeout"));
    open();
    await speak();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Mạng chậm quá"));
  });

  it("microphone blocked → how to allow it on iPhone", () => {
    recorder.state = "denied";
    open();
    expect(screen.getByRole("alert")).toHaveTextContent("Cài đặt iPhone → Safari → Micro");
  });
});

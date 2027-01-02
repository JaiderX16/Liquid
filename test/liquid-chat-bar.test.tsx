import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { LiquidChatBar } from "../src";
import { outline, outside, type Pool } from "../src/internal/melt";

const row = (melt: number, gap = 10): Pool[] => [
  { x: 44 + gap, y: 0, width: 200, height: 44, radius: 22, melt: 0 },
  { x: 0, y: 0, width: 44, height: 44, radius: 22, melt },
];
const shapes = (path: string) => path.split("M").length - 1;

test("drops that don't melt are outlined apart, each in its own box", () => {
  const path = outline(row(0));
  expect(shapes(path)).toBe(2);
  const points = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
  expect(Math.min(...points.map(([x]) => x))).toBeCloseTo(0, 1);
  expect(Math.max(...points.map(([x]) => x))).toBeCloseTo(254, 1);
  expect(Math.min(...points.map(([, y]) => y))).toBeCloseTo(0, 1);
  expect(Math.max(...points.map(([, y]) => y))).toBeCloseTo(44, 1);
});

test("drops near enough to each other melt into one shape, with a neck between them", () => {
  const near = row(18, 2);
  expect(shapes(outline(near))).toBe(1);
  expect(shapes(outline(row(0, 2)))).toBe(2);
  // In the gap, glass on the middle line and none at the height of the drops' edges.
  expect(outside(near, 45, 22)).toBeLessThan(0);
  expect(outside(near, 45, 1)).toBeGreaterThan(0);
});

test("a pool that has grown taller is outlined up from the line it shares with the rest", () => {
  const [field, button] = row(0);
  const path = outline([{ ...field!, y: -66, height: 110 }, button!]);
  expect(shapes(path)).toBe(2);
  const points = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
  const tops = (from: number, to: number) => Math.min(...points.filter(([x]) => x >= from && x <= to).map(([, y]) => y));
  expect(tops(0, 44)).toBeCloseTo(0, 1);
  expect(tops(54, 254)).toBeCloseTo(-66, 1);
  expect(Math.max(...points.map(([, y]) => y))).toBeCloseTo(44, 1);
});

test("the field is as tall as what's written in it", () => {
  let tall = 44;
  const lines = vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockImplementation(() => tall);
  render(<LiquidChatBar />);
  const field = screen.getByRole("textbox");
  expect(field.style.height).toBe("44px");
  tall = 88;
  fireEvent.change(field, { target: { value: "one\ntwo\nthree" } });
  expect(field.style.height).toBe("88px");
  tall = 44;
  fireEvent.keyDown(field, { key: "Enter" });
  expect(field.style.height).toBe("44px");
  lines.mockRestore();
});

test("the straight stretch of a long pool is one line, where its edges are", () => {
  const path = outline(row(18));
  const points = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
  const along = points.filter(([x]) => x > 100 && x < 220);
  expect(along.length).toBeLessThan(5);
  expect(outline([row(18)[0]!])).toContain(" 0.00L");
});

test("more written on the same line has the field measured once, and left as it is", () => {
  const lines = vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockReturnValue(44);
  render(<LiquidChatBar />);
  const field = screen.getByRole("textbox");
  lines.mockClear();
  fireEvent.change(field, { target: { value: "h" } });
  expect(lines).toHaveBeenCalledOnce();
  expect(field.style.height).toBe("44px");
  lines.mockRestore();
});

test("nothing to outline is no path", () => expect(outline([])).toBe(""));

test("it sends the trimmed draft with Enter, and empties itself", () => {
  const send = vi.fn();
  render(<LiquidChatBar onSendMessage={send} />);
  const field = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
  fireEvent.change(field, { target: { value: "  hi " } });
  // A new line, and a word being composed, aren't the end of it.
  fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
  fireEvent.keyDown(field, { key: "Enter", isComposing: true });
  fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
  expect(send).not.toHaveBeenCalled();
  fireEvent.keyDown(field, { key: "Enter" });
  expect(send).toHaveBeenCalledExactlyOnceWith("hi");
  expect(field.value).toBe("");
  fireEvent.keyDown(field, { key: "Enter" });
  expect(send).toHaveBeenCalledTimes(1);
});

test("the end button gives its place to the one that sends while there's a draft", () => {
  const send = vi.fn();
  const open = vi.fn();
  render(<LiquidChatBar onSendMessage={send} end={{ label: "Camera", icon: "c", onSelect: open }} />);
  const end = screen.getByRole("button", { name: "Camera" });
  fireEvent.click(end);
  expect(open).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "hi" } });
  expect(screen.getByRole("button", { name: "Send message" })).toBe(end);
  fireEvent.click(end);
  expect(send).toHaveBeenCalledExactlyOnceWith("hi");
  expect(open).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Camera" })).toBe(end);
});

test("with no end button, the one that sends is there, and waits for a draft", () => {
  render(<LiquidChatBar />);
  const send = screen.getByRole<HTMLButtonElement>("button", { name: "Send message" });
  expect(send.disabled).toBe(true);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "hi" } });
  expect(send.disabled).toBe(false);
});

test("a button that can't be pressed doesn't swell, nor does one under another button of the mouse", () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  const { rerender } = render(<LiquidChatBar start={{ label: "Attach", icon: "+" }} />);
  const send = screen.getByRole("button", { name: "Send message" });
  const start = screen.getByRole("button", { name: "Attach" });
  fireEvent.pointerDown(send);
  expect(send.style.transform).not.toContain("scale(1.24");
  fireEvent(start, new MouseEvent("pointerdown", { bubbles: true, button: 2 }));
  expect(start.style.transform).not.toContain("scale(1.24");
  fireEvent.pointerDown(start);
  expect(start.style.transform).toContain("scale(1.24");
  // Disabled while it's held, it lets go.
  rerender(<LiquidChatBar disabled start={{ label: "Attach", icon: "+" }} />);
  expect(start.style.transform).not.toContain("scale(1.24");
  hidden.mockRestore();
});

test("its field shows a ring when the keyboard reaches it, and not when it's pressed", () => {
  render(<LiquidChatBar />);
  const field = screen.getByRole("textbox");
  const box = field.parentElement!;
  fireEvent.focus(field);
  expect(box.hasAttribute("data-focus-ring")).toBe(true);
  fireEvent.blur(field);
  fireEvent.pointerDown(field);
  fireEvent.focus(field);
  expect(box.hasAttribute("data-focus-ring")).toBe(false);
});

test("controlled, it asks for a change of draft and keeps the one it's given", () => {
  const change = vi.fn();
  render(<LiquidChatBar value="kept" onValueChange={change} />);
  const field = screen.getByRole<HTMLTextAreaElement>("textbox");
  fireEvent.change(field, { target: { value: "new" } });
  expect(change).toHaveBeenCalledWith("new");
  expect(field.value).toBe("kept");
});

test("disabled, it takes no text, no presses and sends nothing", () => {
  const send = vi.fn();
  render(<LiquidChatBar disabled defaultValue="hi" onSendMessage={send} start={{ label: "Attach", icon: "+" }} />);
  const field = screen.getByRole<HTMLTextAreaElement>("textbox");
  expect(field.disabled).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Attach" }).disabled).toBe(true);
  fireEvent.submit(field.form!);
  expect(send).not.toHaveBeenCalled();
});

test("written in, its pieces stay apart: only a press brings them together", () => {
  render(<LiquidChatBar start={{ label: "Attach", icon: "+" }} />);
  const start = screen.getByRole("button", { name: "Attach" });
  Object.defineProperty(screen.getByRole("textbox").parentElement!, "offsetLeft", { value: 54 });
  Object.defineProperty(start, "offsetWidth", { value: 44 });
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  fireEvent.focus(screen.getByRole("textbox"));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "hi" } });
  expect(start.style.transform).not.toMatch(/translateX\([1-9]/);
  // On a hidden page springs settle at once.
  fireEvent.pointerDown(start);
  expect(start.style.transform).toContain("scale(1.24");
  fireEvent.pointerUp(start);
  expect(start.style.transform).toMatch(/scale\(1(\.0+)?\)/);
  vi.restoreAllMocks();
});

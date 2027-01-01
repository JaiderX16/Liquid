import { fireEvent, render, screen } from "@testing-library/react";
import { createRef, type AnchorHTMLAttributes } from "react";
import { expect, test, vi } from "vitest";

import { Dock, type DockItem } from "../src";
import css from "../src/styles.css?inline";

const items: DockItem[] = [
  { value: "home", label: "Home", icon: <svg data-testid="home" /> },
  { value: "tasks", label: "Tasks", icon: <svg data-testid="tasks" /> },
  { value: "inbox", label: "Inbox", icon: <svg data-testid="inbox" />, badge: "3 unread" },
];

test("is a tab bar that chooses between its items", () => {
  const onValueChange = vi.fn();
  render(<Dock aria-label="Main" items={items} defaultValue="home" onValueChange={onValueChange} />);
  expect(screen.getByRole("tablist", { name: "Main" })).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Tasks" }));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("tasks");
  expect(screen.getByRole("tab", { name: "Tasks" }).getAttribute("aria-selected")).toBe("true");
});

test("is navigation when its items are links, through a router's own", () => {
  const Link = (props: AnchorHTMLAttributes<HTMLAnchorElement>) => <a data-router="" {...props} />;
  const links = items.map((item) => ({ ...item, href: `#${item.value}` }));
  render(<Dock aria-label="Main" items={links} value="tasks" link={Link} />);
  expect(screen.getAllByRole("navigation")).toEqual([screen.getByRole("navigation", { name: "Main" })]);
  const tasks = screen.getByRole("link", { name: "Tasks" });
  expect(tasks.getAttribute("href")).toBe("#tasks");
  expect(tasks.getAttribute("aria-current")).toBe("page");
  expect(tasks.hasAttribute("data-router")).toBe(true);
});

test("marks the icon of an item with a badge, and says what it's for", () => {
  const { rerender } = render(<Dock aria-label="Main" items={items} defaultValue="home" />);
  const marked = (id: string) => screen.getAllByTestId(id).map((icon) => icon.parentElement!.hasAttribute("data-badge"));
  // Each label is drawn three times: in its tab, through the lens and on the selection.
  expect(marked("inbox")).toEqual([true, true, true]);
  expect(marked("tasks")).toEqual([false, false, false]);
  const inbox = screen.getByRole("tab", { name: "Inbox 3 unread" });
  rerender(<Dock aria-label="Main" items={items.map(({ badge, ...item }) => item)} defaultValue="home" />);
  expect(marked("inbox")).toEqual([false, false, false]);
  expect(screen.getByRole("tab", { name: "Inbox" })).toBe(inbox);
});

test("takes its width from the page, never from what its tabs measured", () => {
  const rule = (selector: string) => css.slice(css.indexOf(`\n${selector} {`)).split("}")[0]!;
  // The bar writes --lg-tab-width on itself as it measures, which would hold it there as the page narrows.
  expect(rule(".lg-dock > .lg-tab-bar")).not.toContain("--lg-tab-width");
  expect(rule(".lg-dock .lg-tab")).toContain("width: auto");
});

test("takes a ref and passes what else it's given to its wrapper", () => {
  const ref = createRef<HTMLDivElement>();
  render(<Dock ref={ref} items={items} id="dock" className="mine" style={{ bottom: 40 }} />);
  expect(ref.current!.className).toBe("lg-dock mine");
  expect(ref.current!.id).toBe("dock");
  expect(ref.current!.style.bottom).toBe("40px");
});

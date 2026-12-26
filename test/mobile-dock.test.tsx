import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileDock, type MobileDockItem } from "../src";

const items: MobileDockItem[] = [
  { id: "social", label: "Social" },
  { id: "map", label: "Mapa" },
  { id: "search", label: "Buscar", content: <div>Contenido de búsqueda</div> },
];

describe("MobileDock", () => {
  it("renders Glisse TabBar and marks the active tab", () => {
    render(<MobileDock items={items} defaultValue="map" aria-label="Navegación" />);
    expect(screen.getByRole("tablist", { name: "Navegación" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Mapa" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: "Social" }).getAttribute("aria-selected")).toBe("false");
  });

  it("leaves no inset padding around expanded content", () => {
    const { container } = render(<MobileDock items={items} defaultValue="search" defaultExpanded />);
    expect(getComputedStyle(container.querySelector(".lg-mobile-dock-content")!).padding).toBe("0px");
  });

  it("switches tabs and calls onValueChange and onExpandedChange", () => {
    const onValueChange = vi.fn();
    const onExpandedChange = vi.fn();
    render(
      <MobileDock
        items={items}
        defaultValue="map"
        onValueChange={onValueChange}
        onExpandedChange={onExpandedChange}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Buscar" }));
    expect(onValueChange).toHaveBeenCalledWith("search");
    expect(onExpandedChange).toHaveBeenCalledWith(true);

    // Clicking the already-selected expandable tab toggles it closed
    fireEvent.click(screen.getByRole("tab", { name: "Buscar" }));
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("collapses when selecting a tab without content", () => {
    const onExpandedChange = vi.fn();
    render(
      <MobileDock
        items={items}
        defaultValue="search"
        defaultExpanded
        onExpandedChange={onExpandedChange}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Social" }));
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });
});

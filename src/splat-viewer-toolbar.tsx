import {
  forwardRef,
  useId,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from "react";

import { Button } from "./button";
import { Glass } from "./glass";
import { cx } from "./internal/cx";

export interface SplatViewerToolbarItem {
  id: string;
  label: string;
  title?: string;
  icon?: ReactNode;
  onSelect: () => void;
  pressed?: boolean;
  disabled?: boolean;
  destructive?: boolean;
}

export type SplatViewerToolbarSection = SplatViewerToolbarItem[];

export interface SplatViewerToolbarProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  items: SplatViewerToolbarSection[];
  openIcon: ReactNode;
  closeIcon: ReactNode;
  direction?: "up" | "down";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  openLabel?: string;
  closeLabel?: string;
  panelId?: string;
}

/** A vertical glass dock for the controls of a splat viewer. */
export const SplatViewerToolbar: ForwardRefExoticComponent<SplatViewerToolbarProps & RefAttributes<HTMLElement>> = /* @__PURE__ */ forwardRef<
  HTMLElement,
  SplatViewerToolbarProps
>(function SplatViewerToolbar(
  {
    items,
    openIcon,
    closeIcon,
    direction = "down",
    open,
    defaultOpen = false,
    onOpenChange,
    openLabel = "Show viewer tools",
    closeLabel = "Hide viewer tools",
    panelId,
    className,
    ...props
  },
  forwardedRef,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;
  const generatedId = useId();
  const resolvedPanelId = panelId ?? `lg-splat-viewer-toolbar-${generatedId}`;
  const { ["aria-label"]: ariaLabel, ...navProps } = props;
  const sections = items.filter((section) => section.length > 0);

  const changeOpen = (next: boolean) => {
    if (open === undefined) setUncontrolledOpen(next);
    if (next !== isOpen) onOpenChange?.(next);
  };

  return (
    <nav ref={forwardedRef} className={cx("lg-splat-viewer-tools", className)} aria-label={ariaLabel ?? "Viewer tools"} {...navProps}>
      <Glass className="lg-splat-viewer-toolbar" data-direction={direction}>
        <Button
          className="lg-splat-viewer-toolbar-toggle"
          size="lg"
          icon={isOpen ? closeIcon : openIcon}
          aria-label={isOpen ? closeLabel : openLabel}
          title={isOpen ? closeLabel : openLabel}
          aria-controls={resolvedPanelId}
          aria-expanded={isOpen}
          onClick={() => changeOpen(!isOpen)}
        />
        <div
          id={resolvedPanelId}
          className={cx("lg-splat-viewer-toolbar-panel", isOpen && "lg-splat-viewer-toolbar-panel-open")}
          aria-hidden={!isOpen}
          inert={!isOpen}
        >
          <span className="lg-splat-viewer-toolbar-separator" aria-hidden="true" />
          {sections.map((section, sectionIndex) => (
            <div className="lg-splat-viewer-toolbar-section" key={sectionIndex}>
              {sectionIndex > 0 && <span className="lg-splat-viewer-toolbar-separator" aria-hidden="true" />}
              {section.map((item) => (
                <Button
                  key={item.id}
                  className="lg-splat-viewer-toolbar-item"
                  size="lg"
                  icon={item.icon}
                  aria-label={item.label}
                  aria-pressed={item.pressed}
                  title={item.title ?? item.label}
                  disabled={item.disabled}
                  destructive={item.destructive}
                  onClick={item.onSelect}
                />
              ))}
            </div>
          ))}
        </div>
      </Glass>
    </nav>
  );
});

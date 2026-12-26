import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Glass } from "./glass";
import { cx } from "./internal/cx";
import { TabBar } from "./tab-bar";

export interface MobileDockItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Fills the active icon (useful for solid glyphs like Home / Message). */
  filled?: boolean;
  /** Content rendered inside the expandable sheet when this tab is active. */
  content?: ReactNode;
  /** Optional custom expanded sheet height when this tab is active. */
  height?: number | string;
}

export interface MobileDockProps {
  items: MobileDockItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Optional header rendered above the sheet content when expanded. */
  header?: ReactNode;
  /** Optional custom sheet content (overrides `activeItem.content`). */
  children?: ReactNode;
  /** Slides the dock down out of view (e.g. while scrolling down a feed). */
  hidden?: boolean;
  /** Expanded sheet height override. Defaults to the active item's height or `min(360px, 70vh)`. */
  sheetHeight?: number | string;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

const EXPAND_MS = 400;

function toCssSize(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

/**
 * A floating Liquid Glass bottom sheet powered by Glisse's `TabBar` dock.
 * The selection springs between tabs, follows drags, and lifts into a lens while held.
 */
export function MobileDock({
  items,
  value: controlledValue,
  defaultValue,
  onValueChange,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  header,
  children,
  hidden = false,
  sheetHeight,
  "aria-label": ariaLabel = "Navigation",
  className,
  style,
}: MobileDockProps): ReactElement {
  const firstId = items[0]?.id ?? "";
  const [ownValue, setOwnValue] = useState(defaultValue ?? firstId);
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const [contentReady, setContentReady] = useState(defaultExpanded);
  const clickedSelectedRef = useRef(false);

  const activeId = controlledValue ?? ownValue;
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];
  const sheetBody = children ?? activeItem?.content;
  const isExpanded =
    (controlledExpanded ?? ownExpanded) && sheetBody !== undefined && sheetBody !== null;

  useEffect(() => {
    if (!isExpanded) {
      setContentReady(false);
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setContentReady(true);
      return;
    }
    const timer = window.setTimeout(() => setContentReady(true), EXPAND_MS);
    return () => window.clearTimeout(timer);
  }, [isExpanded]);

  const setExpanded = (next: boolean) => {
    if (controlledExpanded === undefined) setOwnExpanded(next);
    if (next !== isExpanded) onExpandedChange?.(next);
  };

  const handleTabChange = (nextId: string) => {
    const item = items.find((entry) => entry.id === nextId);
    const hasContent =
      (children ?? item?.content) !== undefined && (children ?? item?.content) !== null;

    if (controlledValue === undefined) setOwnValue(nextId);
    if (nextId !== activeItem?.id) onValueChange?.(nextId);

    setExpanded(hasContent);
  };

  const handleBarClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLElement>("[role='radio'], [role='tab'], a, button");
    clickedSelectedRef.current = Boolean(
      button &&
        (button.getAttribute("aria-checked") === "true" ||
          button.getAttribute("data-selected") !== null),
    );
  };

  const handleBarClick = () => {
    const wasSelected = clickedSelectedRef.current;
    clickedSelectedRef.current = false;
    if (!wasSelected || !activeItem) return;
    const hasContent =
      (children ?? activeItem.content) !== undefined && (children ?? activeItem.content) !== null;
    if (hasContent) setExpanded(!isExpanded);
  };

  const resolvedHeight = isExpanded
    ? toCssSize(sheetHeight ?? activeItem?.height) ?? "min(360px, 70vh)"
    : undefined;

  return (
    <div className={cx("lg-mobile-dock-wrap", hidden && "is-hidden", className)} style={style}>
      <Glass
        className={cx("lg-mobile-dock", isExpanded && "is-expanded")}
        style={
          resolvedHeight
            ? ({ "--lg-mobile-dock-height": resolvedHeight } as CSSProperties)
            : undefined
        }
      >
        <div
          className={cx("lg-mobile-dock-content", isExpanded && contentReady && "is-ready")}
          aria-hidden={!isExpanded}
          inert={!isExpanded}
        >
          {contentReady && (
            <>
              {header && <div className="lg-mobile-dock-header">{header}</div>}
              <div className="lg-mobile-dock-body">{sheetBody}</div>
            </>
          )}
        </div>

        <div
          className="lg-mobile-dock-bar-wrap"
          onClickCapture={handleBarClickCapture}
          onClick={handleBarClick}
        >
          <TabBar
            aria-label={ariaLabel}
            className="lg-mobile-dock-bar"
            items={items.map((item) => ({
              value: item.id,
              label: item.label,
              icon: item.icon,
            }))}
            value={activeItem?.id ?? null}
            onValueChange={handleTabChange}
          />
        </div>
      </Glass>
    </div>
  );
}

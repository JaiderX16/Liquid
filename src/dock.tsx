import { forwardRef, type ForwardRefExoticComponent, type RefAttributes } from "react";

import { cx } from "./internal/cx";
import { TabBar, type TabBarItem, type TabBarProps } from "./tab-bar";

export interface DockItem extends TabBarItem {
  /** Puts a dot on the icon. It's read out after the label, so say what it stands for, such as "3 unread". */
  badge?: string;
}

export interface DockProps extends Omit<TabBarProps, "items"> {
  items: DockItem[];
}

/**
 * An app's tab bar where a phone has it: fixed over the foot of the page,
 * clear of the home indicator, its tabs sharing what width there is. Leave
 * `--lg-dock-room` under what scrolls behind it.
 */
export const Dock: ForwardRefExoticComponent<DockProps & RefAttributes<HTMLDivElement>> = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  DockProps
>(function Dock(
  { items, value, defaultValue, onValueChange, link, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, className, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cx("lg-dock", className)} {...props}>
      <TabBar
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        items={items.map(({ badge, icon, label, ...item }) => ({
          ...item,
          label: badge ? (
            <>
              {label} <span className="lg-dock-badge">{badge}</span>
            </>
          ) : (
            label
          ),
          icon: icon === undefined ? undefined : (
            <span className="lg-dock-icon" data-badge={badge ? "" : undefined}>
              {icon}
            </span>
          ),
        }))}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        link={link}
      />
    </div>
  );
});

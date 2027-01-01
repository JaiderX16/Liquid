import { Dock, type DockItem } from "glisse";
import { useState, type ReactNode } from "react";

const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const dots = [5, 12, 19].map((x) => <circle key={x} cx={x} cy={12} r={1.6} fill="currentColor" stroke="none" />);

const items: DockItem[] = [
  { value: "overview", label: "Overview", icon: glyph(<path d="M5 3.500h4a1.500 1.500 0 0 1 1.500 1.500v4a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 9V5A1.500 1.500 0 0 1 5 3.500zM15 3.500h4a1.500 1.500 0 0 1 1.500 1.500v4a1.500 1.500 0 0 1-1.500 1.500h-4a1.500 1.500 0 0 1-1.500-1.500V5A1.500 1.500 0 0 1 15 3.500zM5 13.500h4a1.500 1.500 0 0 1 1.500 1.500v4a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19v-4A1.500 1.500 0 0 1 5 13.500zM15 13.500h4a1.500 1.500 0 0 1 1.500 1.500v4a1.500 1.500 0 0 1-1.500 1.500h-4a1.500 1.500 0 0 1-1.500-1.500v-4a1.500 1.500 0 0 1 1.500-1.500z" />) },
  { value: "tasks", label: "Tasks", icon: glyph(<path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM8 12l2.700 2.700 6.100-6.200" />) },
  { value: "inbox", label: "Inbox", icon: glyph(<path d="M4 5h16l1 11v3H3v-3zM3 16h6l1.500 2h3l1.500-2h6" />), badge: "3 unread" },
  { value: "menu", label: "Menu", icon: glyph(dots) },
];

export default function Example() {
  const [tab, setTab] = useState("tasks");
  // Over the foot of the preview here. On a page of its own it needs no style.
  return <Dock aria-label="Main" items={items} value={tab} onValueChange={setTab} style={{ position: "absolute" }} />;
}

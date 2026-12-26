import { MobileDock, type MobileDockItem } from "glisse";
import { useState } from "react";

const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20h14V9.5" />
  </svg>
);

const LayersIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 12 9 5 9-5" />
    <path d="m3 16 9 5 9-5" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.8-3.8" />
  </svg>
);

const CollapseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export default function Example() {
  const [expanded, setExpanded] = useState(false);
  const items: MobileDockItem[] = [
    { id: "home", label: "Home", icon: <HomeIcon />, filled: true },
    {
      id: "search",
      label: "Search",
      icon: <SearchIcon />,
      height: 300,
      content: (
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="search"
              placeholder="Ciudad, calle o lugar…"
              style={{
                flex: 1,
                minWidth: 0,
                width: "100%",
                height: 44,
                padding: "0 14px",
                borderRadius: 999,
                border: "none",
                background: "var(--lg-within)",
                color: "var(--lg-foreground)",
                outline: "none",
                fontSize: 14,
              }}
            />
            <button
              type="button"
              aria-label="Cerrar búsqueda"
              onClick={() => setExpanded(false)}
              style={{
                display: "grid",
                flex: "none",
                placeItems: "center",
                width: 44,
                height: 44,
                padding: 0,
                border: "none",
                borderRadius: "50%",
                background: "var(--lg-within)",
                color: "var(--lg-foreground)",
                cursor: "pointer",
              }}
            >
              <CollapseIcon />
            </button>
          </div>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.72 }}>
            Explora lugares, eventos y búsquedas recientes.
          </p>
        </div>
      ),
    },
    { id: "library", label: "Library", icon: <LayersIcon /> },
  ];

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <MobileDock
        items={items}
        defaultValue="home"
        expanded={expanded}
        onExpandedChange={setExpanded}
        aria-label="Main navigation"
      />
    </div>
  );
}

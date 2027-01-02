import { LiquidChatBar, Slider } from "glisse";
import { useState, type ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const plus = (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

const camera = (
  <Icon>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
    <circle cx="12" cy="13" r="3.2" />
  </Icon>
);

export default function Example() {
  const [merge, setMerge] = useState(60);
  const [softness, setSoftness] = useState(18);
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "minmax(0, 420px)", placeContent: "center", gap: 24, padding: 24, fontSize: 14 }}>
      <LiquidChatBar
        merge={merge / 100}
        softness={softness}
        start={{ label: "Attach", icon: plus }}
        end={{ label: "Camera", icon: camera }}
      />
      <div>
        Merge: {merge}%
        <Slider aria-label="Merge" value={merge} onValueChange={setMerge} />
      </div>
      <div>
        Softness: {softness} px
        <Slider aria-label="Softness" min={0} max={40} value={softness} onValueChange={setSoftness} />
      </div>
    </div>
  );
}

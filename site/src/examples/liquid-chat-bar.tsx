import { LiquidChatBar } from "glisse";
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

const sticker = (
  <Icon>
    <path d="M14 21H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v6a7 7 0 0 1-7 7Z" />
    <path d="M21 14h-4a3 3 0 0 0-3 3v4" />
  </Icon>
);

export default function Example() {
  const [said, setSaid] = useState("");
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "minmax(0, 420px)", placeContent: "end center", gap: 20, padding: 24 }}>
      <p role="status" style={{ margin: 0, minHeight: 20, fontSize: 14, textAlign: "center" }}>
        {said && `Sent: ${said}`}
      </p>
      <LiquidChatBar
        start={{ label: "Attach", icon: plus }}
        end={{ label: "Camera", icon: camera }}
        trailing={
          <button type="button" aria-label="Stickers">
            {sticker}
          </button>
        }
        onSendMessage={setSaid}
      />
    </div>
  );
}

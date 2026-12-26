import { useEffect, useRef, type CSSProperties, type FormEvent, type ReactElement, type ReactNode } from "react";

import { Button } from "./button";
import { Input } from "./input";
import { useControllable } from "./internal/controllable";
import { cx } from "./internal/cx";

export interface ChatBotMobileMessage {
  id: string;
  role: "assistant" | "user";
  content: ReactNode;
}

export interface ChatBotMobileProps {
  /** Optional content above the conversation, such as a chat title. */
  header?: ReactNode;
  /** Messages to show in the conversation. */
  messages?: readonly ChatBotMobileMessage[];
  /** Called with the trimmed message when the user sends it. */
  onSendMessage: (message: string) => void;
  /** Whether to show an assistant typing indicator. */
  isTyping?: boolean;
  /** The draft, when controlled. */
  value?: string;
  /** The initial draft, when uncontrolled. */
  defaultValue?: string;
  /** Called as the draft changes. */
  onValueChange?: (value: string) => void;
  /** Whether the composer is disabled. */
  disabled?: boolean;
  /** The composer placeholder and accessible name. */
  placeholder?: string;
  /** What appears before the first message. */
  emptyMessage?: ReactNode;
  /** A class added to the chat container. */
  className?: string;
  /** Inline styles for the chat container. */
  style?: CSSProperties;
}

function SendIcon(): ReactElement {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h12m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A chat surface with a scrollable conversation and message composer.
 * It doesn't create a modal, sheet, trigger or other surrounding container.
 */
export function ChatBotMobile({
  header,
  messages = [],
  onSendMessage,
  isTyping = false,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  disabled = false,
  placeholder = "Escribe un mensaje...",
  emptyMessage = "Start a conversation.",
  className,
  style,
}: ChatBotMobileProps): ReactElement {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = messagesRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isTyping]);

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = value.trim();
    if (!message || disabled) return;
    onSendMessage(message);
    setValue("");
  };

  return (
    <div className={cx("lg-chat-bot-mobile", className)} style={style}>
      {header != null && <div className="lg-chat-bot-mobile-header">{header}</div>}
      <div
        className="lg-chat-bot-mobile-messages"
        role="log"
        aria-label="Conversation"
        aria-live="polite"
        tabIndex={0}
        ref={messagesRef}
      >
        {messages.length === 0 && <div className="lg-chat-bot-mobile-empty">{emptyMessage}</div>}
        {messages.map((message) => (
          <div className="lg-chat-bot-mobile-message" data-role={message.role} key={message.id}>
            <div className="lg-chat-bot-mobile-bubble">{message.content}</div>
          </div>
        ))}
        {isTyping && (
          <div className="lg-chat-bot-mobile-typing" role="status">
            <span />
            <span />
            <span />
            <span className="lg-chat-bot-mobile-sr-only">Assistant is typing</span>
          </div>
        )}
      </div>
      <form className="lg-chat-bot-mobile-composer" onSubmit={send}>
        <Input
          aria-label={placeholder}
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={value}
          onValueChange={setValue}
        />
        <Button
          aria-label="Enviar mensaje"
          className="lg-chat-bot-mobile-send"
          disabled={disabled || !value.trim()}
          icon={<SendIcon />}
          size="lg"
          type="submit"
        />
      </form>
    </div>
  );
}

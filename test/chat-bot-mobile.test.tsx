import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ChatBotMobile } from "../src";

test("renders a standalone chat surface without a dialog or trigger", () => {
  render(
    <ChatBotMobile
      header={<h2>MIA</h2>}
      messages={[{ id: "hello", role: "assistant", content: "Hello there." }]}
      onSendMessage={vi.fn()}
    />,
  );

  expect(screen.getByRole("heading", { name: "MIA" })).toBeTruthy();
  expect(screen.getByRole("log", { name: "Conversation" })).toBeTruthy();
  expect(screen.getByText("Hello there.")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("button", { name: "Open chat with MIA" })).toBeNull();
});

test("sends a trimmed draft and clears the uncontrolled composer", () => {
  const onSendMessage = vi.fn();
  const { container } = render(
    <ChatBotMobile
      messages={[{ id: "hello", role: "assistant", content: "Hello there." }]}
      onSendMessage={onSendMessage}
    />,
  );

  const input = screen.getByRole("textbox", { name: "Escribe un mensaje..." }) as HTMLInputElement;
  const field = container.querySelector(".lg-chat-bot-mobile-composer > .lg-input") as HTMLElement;
  const composer = container.querySelector(".lg-chat-bot-mobile-composer") as HTMLElement;
  const chat = container.querySelector(".lg-chat-bot-mobile") as HTMLElement;
  const messages = container.querySelector(".lg-chat-bot-mobile-messages") as HTMLElement;
  const bubble = container.querySelector(".lg-chat-bot-mobile-bubble") as HTMLElement;
  const sendButton = screen.getByRole("button", { name: "Enviar mensaje" });
  expect(getComputedStyle(field).maxWidth).toBe("none");
  expect(getComputedStyle(chat).gap).toBe("10px");
  expect(getComputedStyle(messages).padding).toBe("6px 12px");
  expect(getComputedStyle(bubble).padding).toBe("6px 12px");
  expect(getComputedStyle(field).padding).toBe("6px 12px");
  expect(getComputedStyle(sendButton).padding).toBe("6px 12px");
  expect(field.parentElement).toBe(composer);
  expect(sendButton.parentElement).toBe(composer);
  expect(getComputedStyle(composer).gap).toBe("10px");
  expect(getComputedStyle(composer).height).toBe("44px");
  expect(getComputedStyle(field).height).toBe("44px");
  expect(getComputedStyle(sendButton).width).toBe("44px");
  expect(getComputedStyle(sendButton).height).toBe("44px");
  expect(sendButton.hasAttribute("data-variant")).toBe(false);
  expect(getComputedStyle(sendButton).borderRadius).toBe("50%");
  fireEvent.change(input, { target: { value: "  Find a park  " } });
  fireEvent.click(sendButton);

  expect(onSendMessage).toHaveBeenCalledWith("Find a park");
  expect(input.value).toBe("");
});

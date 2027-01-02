import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
  type RefAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "./internal/cx";
import { useLayout } from "./internal/layout";
import { useMelt } from "./internal/melt";
import type { Drop } from "./internal/optics";
import { createSpring, together, type Spring } from "./internal/spring";

export interface LiquidChatBarAction {
  /** Names the button, which shows only its icon. */
  label: string;
  icon: ReactNode;
  onSelect?: () => void;
}

export interface LiquidChatBarProps extends Omit<HTMLAttributes<HTMLFormElement>, "children" | "defaultValue" | "onChange" | "onSubmit"> {
  /** Called with the trimmed message when it's sent. */
  onSendMessage?: (message: string) => void;
  /** The draft, when controlled. */
  value?: string;
  /** The initial draft, when uncontrolled. */
  defaultValue?: string;
  /** Called as the draft changes. */
  onValueChange?: (value: string) => void;
  /** The button before the field, such as one that attaches a file. */
  start?: LiquidChatBarAction;
  /** The button after the field, such as a camera's. It gives its place to the one that sends while there's a draft. */
  end?: LiquidChatBarAction;
  /** Shown in the field, at its far end, such as a button for stickers. */
  trailing?: ReactNode;
  /** How far its pieces have run together, from 0, apart, to 1, one glass. Pressed, they reach for each other whatever it is. */
  merge?: number;
  /** How softly the pieces run into each other, in px: the larger, the further off they reach for each other. */
  softness?: number;
  disabled?: boolean;
  /** The field's placeholder and accessible name. */
  placeholder?: string;
  /** Names the button that sends the message. */
  sendLabel?: string;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Eased from 0 to 1. */
const eased = (value: number) => {
  const t = clamp((value - 0.05) / 0.85);
  return t * t * (3 - 2 * t);
};

/** How much larger a pressed button is, and the field, across and down. */
const PRESSED = 0.24;
const WIDER = 0.045;
const TALLER = 0.1;
/** The height of a line of the bar, which its corners are round for however tall the field grows. */
const LINE = 44;

const START = 0;
const FIELD = 1;
const END = 2;

/** Moves a piece, unless that's how it already stands. */
const move = (piece: HTMLElement | null | undefined, transform: string) => {
  if (piece && piece.style.transform !== transform) piece.style.transform = transform;
};

const SEND = (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M10 16V4m-5.500 5.500L10 4l5.500 5.500" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * A message field between two buttons, whose glass is liquid: pressed,
 * they swell, reach for each other and run into one, and let go after. The
 * field grows a line at a time with what's written in it, upwards where the
 * bar is at the foot of what it's in. Enter sends, and Shift+Enter is a new line.
 *
 * @experimental What it takes and how it looks may change in any release.
 */
export const LiquidChatBar: ForwardRefExoticComponent<LiquidChatBarProps & RefAttributes<HTMLFormElement>> = /* @__PURE__ */ forwardRef<
  HTMLFormElement,
  LiquidChatBarProps
>(function LiquidChatBar(
  {
    onSendMessage,
    value: valueProp,
    defaultValue = "",
    onValueChange,
    start,
    end,
    trailing,
    merge = 0,
    softness = 18,
    disabled = false,
    placeholder = "Message",
    sendLabel = "Send message",
    className,
    ...props
  },
  ref,
) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const input = useRef<HTMLTextAreaElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pieces = useRef<(HTMLElement | null)[]>([null, null, null]);
  const shade = `lg-melt-${useId().replace(/[^\w-]/g, "")}`;
  const trace = useRef(() => {});
  const touched = useRef(false);
  /** What was written in the field when it was last fitted. */
  const measured = useRef("");
  const soft = useRef(softness);
  soft.current = softness;
  const apart = clamp(merge);

  // Where its springs are: how far the pieces have run together, and how far each is pressed.
  const [motion] = useState(() => ({ merge: apart, pressed: [0, 0, 0] }));
  const springs = useRef<{ merge: Spring; pressed: Spring[] } | null>(null);

  // The field comes last, so that it's the two beside it that each run into it by their own.
  const drops = useCallback((): Drop[] => {
    const [first, field, last] = pieces.current;
    const melt = (side: number) =>
      soft.current * eased(motion.merge + 0.85 * Math.max(0, motion.pressed[side]!, motion.pressed[FIELD]!));
    const all: Drop[] = [];
    if (field) all.push({ element: field, melt: 0, radius: LINE / 2 });
    if (first) all.push({ element: first, melt: melt(START) });
    if (last) all.push({ element: last, melt: melt(END) });
    return all;
  }, [motion]);

  useMelt(sheet, drops, trace);

  const paint = useCallback(() => {
    const field = pieces.current[FIELD];
    if (!field) return;
    // All read before any is moved, or each would have the page laid out again.
    const { offsetLeft: left, offsetWidth: width, offsetHeight: height } = field;
    const moves = [START, END].map((side) => {
      const piece = pieces.current[side];
      if (!piece) return "";
      // Merged, its edge touches the field's, whichever side of it it's on.
      const at = piece.offsetLeft;
      const gap = at < left ? left - at - piece.offsetWidth : left + width - at;
      return `translateX(${(gap * motion.merge).toFixed(2)}px) scale(${(1 + PRESSED * motion.pressed[side]!).toFixed(4)})`;
    });
    const pressed = motion.pressed[FIELD]!;
    move(pieces.current[START], moves[0]!);
    move(pieces.current[END], moves[1]!);
    move(field, pressed ? `scale(${(1 + WIDER * pressed).toFixed(4)}, ${(1 + (TALLER * pressed * LINE) / Math.max(height, LINE)).toFixed(4)})` : "");
    trace.current();
  }, [motion]);

  // As tall as what's written in it, as far as its max-height. `anew` when its width has changed.
  const fit = useCallback((anew = false) => {
    const field = input.current;
    if (!field) return;
    const { style, value: text } = field;
    const was = style.height;
    const longer = text.startsWith(measured.current);
    measured.current = text;
    // Most keys leave it as tall as it was, which takes one look: on one line it can't be
    // shorter, nor with more written at its end.
    const full = field.scrollHeight;
    if (!anew && was === `${full}px` && (longer || full <= LINE)) {
      if (full > field.clientHeight && field.selectionEnd === text.length) field.scrollTop = full;
      return;
    }
    const shown = field.offsetHeight;
    // Held as tall as it is while it's measured, or a page scrolled to its foot would jump.
    const box = field.parentElement!;
    box.style.height = `${box.offsetHeight}px`;
    style.transition = "none";
    style.height = "auto";
    const height = field.scrollHeight;
    // Laid out as it was, it goes from there to its new height. At first it's just as tall as it should be.
    style.height = !height ? was : `${was ? shown : height}px`;
    box.style.height = "";
    void field.offsetHeight;
    style.transition = "";
    if (height) style.height = `${height}px`;
    // Written at its end, it's scrolled past its last line, to the space under it.
    if (field.selectionEnd === text.length) field.scrollTop = field.scrollHeight;
  }, []);
  useLayout(() => fit(), [fit, value]);

  useLayout(() => {
    const draw = together(paint);
    const made = {
      merge: createSpring(motion.merge, 170, 20, (now) => {
        motion.merge = now;
        draw();
      }),
      pressed: motion.pressed.map((from, at) =>
        createSpring(from, 380, 24, (now) => {
          motion.pressed[at] = now;
          draw();
        }),
      ),
    };
    springs.current = made;
    let wide = input.current?.offsetWidth ?? 0;
    const sized = new ResizeObserver(() => {
      // Wider or narrower, its lines break elsewhere.
      const now = input.current?.offsetWidth ?? 0;
      if (now !== wide) fit(true);
      wide = now;
      paint();
    });
    sized.observe(pieces.current[FIELD]!);
    return () => {
      sized.disconnect();
      made.merge.stop();
      made.pressed.forEach((spring) => spring.stop());
      springs.current = null;
    };
  }, [motion, paint, fit]);

  useEffect(() => springs.current?.merge.set(apart), [apart]);
  // A button may have come or gone.
  useLayout(paint, [paint, !!start, softness]);

  // Disabled under a press, it may never hear of its end.
  useEffect(() => {
    if (disabled) springs.current?.pressed.forEach((spring) => spring.set(0));
  }, [disabled]);

  const press = (at: number) => {
    const release = () => springs.current?.pressed[at]!.set(0);
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button > 0 || disabled || event.currentTarget.matches(":disabled")) return;
        springs.current?.pressed[at]!.set(1);
      },
      onPointerUp: release,
      onPointerLeave: release,
      onPointerCancel: release,
    };
  };

  const message = value.trim();
  const send = () => {
    if (!message || disabled) return;
    onSendMessage?.(message);
    setValue("");
  };
  const sends = !!message || !end;

  return (
    <form
      ref={ref}
      className={cx("lg-liquid-chat-bar", className)}
      {...props}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        send();
      }}
    >
      <div ref={sheet} className="lg-melt" aria-hidden="true">
        <i className="lg-melt-frost" />
        <svg className="lg-melt-face">
          {/* Its shadow, all but what lies under it, which would show through. */}
          <filter id={shade} x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
            <feOffset in="SourceAlpha" dy="1" />
            <feGaussianBlur stdDeviation="1.5" result="blurred" />
            <feFlood className="lg-melt-shade" />
            <feComposite operator="in" in2="blurred" />
            <feComposite operator="out" in2="SourceAlpha" />
          </filter>
          <path fill="#000" filter={`url(#${shade})`} />
          <path className="lg-melt-tint" />
        </svg>
      </div>
      {start && (
        <button
          ref={(element) => void (pieces.current[START] = element)}
          type="button"
          className="lg-liquid-chat-bar-action"
          aria-label={start.label}
          disabled={disabled}
          onClick={start.onSelect}
          {...press(START)}
        >
          {start.icon}
        </button>
      )}
      <div
        ref={(element) => void (pieces.current[FIELD] = element)}
        className="lg-liquid-chat-bar-field"
        // Reached by the keyboard it shows a ring, as an Input does. Pressed, the caret says enough.
        onPointerDownCapture={() => (touched.current = true)}
        onFocus={(event) => {
          if ((event.target as Element) === input.current) event.currentTarget.toggleAttribute("data-focus-ring", !touched.current);
          touched.current = false;
        }}
        onBlur={(event) => {
          if ((event.target as Element) === input.current) event.currentTarget.removeAttribute("data-focus-ring");
          touched.current = false;
        }}
        // A press on the field's edge is a press on the field.
        onMouseDown={(event) => {
          const at = event.target as Element;
          if (at === input.current || at.closest("button")) return;
          event.preventDefault();
          input.current?.focus();
        }}
        {...press(FIELD)}
      >
        <textarea
          ref={input}
          rows={1}
          aria-label={placeholder}
          autoComplete="off"
          enterKeyHint="send"
          disabled={disabled}
          placeholder={placeholder}
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          onKeyDown={(event) => {
            // Enter also ends a word being composed, as in Japanese: Safari says so only by its code.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            send();
          }}
        />
        {trailing == null || trailing === false ? null : <span className="lg-liquid-chat-bar-trailing">{trailing}</span>}
      </div>
      <button
        ref={(element) => void (pieces.current[END] = element)}
        // Never a submit button: it turns from one into the other under a press.
        type="button"
        className="lg-liquid-chat-bar-action"
        aria-label={sends ? sendLabel : end!.label}
        disabled={disabled || (sends && !message)}
        // The caret stays in the field, to write the next one.
        onMouseDown={(event) => sends && event.preventDefault()}
        onClick={sends ? send : end!.onSelect}
        {...press(END)}
      >
        {sends ? SEND : end!.icon}
      </button>
    </form>
  );
});

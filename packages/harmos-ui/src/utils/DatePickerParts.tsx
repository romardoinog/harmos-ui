import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  type RefObject,
  useRef,
} from "react";
import { Field } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";

import { type CalendarProps, type DateRange } from "../components/Calendar";

import { CalendarIcon, CloseIcon } from "./icons";

/** Writes a date as "Mar 5, 2026", or as the language of the locale does. */
function formatDate(date: Date, locale: CalendarProps["locale"]) {
  const code = locale?.code ?? "en-US";
  return new Intl.DateTimeFormat(code, {
    dateStyle: "medium",
    // The grid is always Gregorian, but some languages have another calendar by default.
    calendar: "gregory",
  }).format(date);
}

/** The text of the field, or null if it is empty. Without `format`, it follows the locale. */
export function getText(
  { start, end }: DateRange,
  locale: CalendarProps["locale"],
  format = (date: Date) => formatDate(date, locale),
) {
  if (start == null) return null;
  if (end == null) return format(start);
  return `${format(start)} – ${format(end)}`;
}

/** A date as `YYYY-MM-DD` in the time zone of the person. `toISOString` would give the day in UTC. */
export function toDateText(date: Date | null) {
  if (date == null) return "";
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Runs `onLeave` if the focus is now outside the box. An open calendar belongs to the field, so
 * call it again when the calendar has closed.
 */
export function runAfterLeave(
  boxRef: RefObject<HTMLDivElement | null>,
  isOpen: boolean,
  onLeave: (() => void) | undefined,
) {
  if (isOpen || onLeave == null) return;
  // The next element has no focus yet during a blur, or while the calendar gives the focus back.
  window.setTimeout(() => {
    const box = boxRef.current;
    if (box == null || box.contains(document.activeElement)) return;
    // Safari takes the focus from a button that a person presses, but the press is in the field.
    if (!box.matches(":active")) onLeave();
  });
}

/** The button of the field. `Field.Control` gives it the ids, the label and the help text. */
function DateButton({
  // The hidden inputs send the value, so the button takes no part in the form.
  name: _name,
  value: _value,
  ...props
}: ComponentProps<"button">) {
  return <Popover.Trigger {...props} />;
}

/** What the box of a required field needs to block the form while a date is missing. */
interface RequiredState {
  /** Tells a screen reader that the field is required. */
  label: string;
  /** The text of a complete value. Null blocks the form. */
  value: string | null;
  disabled: boolean;
}

/** An input that nobody sees. The browser checks it, because it checks no button and no hidden input. */
function RequiredGuard({
  id,
  label,
  value,
  disabled,
  onFocus,
}: RequiredState & { id: string; onFocus: () => void }) {
  return (
    <>
      <span id={id} hidden>
        {label}
      </span>
      <input
        type="text"
        required
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
        value={value ?? ""}
        // React asks for `onChange` or `readOnly`, and a browser does not check a `readOnly` input.
        onChange={() => {}}
        // The browser gives the focus to an input that blocks the form.
        onFocus={onFocus}
        // The line at the bottom is the place where the browser shows its message.
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0"
      />
    </>
  );
}

/** The box of a `DatePicker`: the button with the date, the button that clears, and the icon. */
export function DateBox({
  ref,
  boxRef,
  onBlur,
  buttonId,
  ariaLabel,
  describedBy,
  hasName,
  text,
  placeholder,
  required,
  clearLabel,
  onClear,
  slot,
}: {
  /** Receives the button with the date. */
  ref?: Ref<HTMLButtonElement>;
  boxRef: RefObject<HTMLDivElement | null>;
  /** Runs when one of the two buttons loses the focus, also to the other one. */
  onBlur: () => void;
  buttonId: string;
  ariaLabel?: string;
  describedBy?: string;
  /** Whether a label names the button. If not, its text does. */
  hasName: boolean;
  text: string | null;
  placeholder: string;
  /** Null for an optional field. */
  required: RequiredState | null;
  /** Null hides the button that clears. */
  clearLabel: string | null;
  onClear: () => void;
  slot: Readonly<Record<"box" | "input" | "clear" | "icon", string>>;
}) {
  const buttonRef = useRef<HTMLElement>(null);
  const textId = `${buttonId}-text`;
  const requiredId = `${buttonId}-required`;
  const descriptionIds: Array<string> = [];
  // A label replaces the text of a button as its name, so the date comes as a description.
  if (hasName) descriptionIds.push(textId);
  if (required != null) descriptionIds.push(requiredId);
  if (describedBy != null) descriptionIds.push(describedBy);
  return (
    <div ref={boxRef} className={slot.box}>
      <Field.Control
        ref={buttonRef}
        id={buttonId}
        value={text ?? ""}
        aria-label={ariaLabel}
        // `Field.Control` adds the id of the help text, and it drops the attribute if no id is left.
        aria-describedby={descriptionIds.join(" ")}
        onBlur={onBlur}
        className={slot.input}
        render={
          <DateButton
            ref={ref}
            data-placeholder={text == null ? "" : undefined}
          >
            <span id={textId}>{text ?? placeholder}</span>
          </DateButton>
        }
      />
      {clearLabel == null ? null : (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onClear();
            // This button goes away with the value, so the focus needs another place.
            buttonRef.current?.focus();
          }}
          onBlur={onBlur}
          className={slot.clear}
        >
          <CloseIcon />
        </button>
      )}
      <span className={slot.icon}>
        <CalendarIcon />
      </span>
      {required == null ? null : (
        <RequiredGuard
          {...required}
          id={requiredId}
          onFocus={() => buttonRef.current?.focus()}
        />
      )}
    </div>
  );
}

/** The window with the calendar. It gives the focus to the chosen day, or to today. */
export function CalendarPopup({
  boxRef,
  buttonId,
  className,
  children,
}: {
  boxRef: RefObject<HTMLDivElement | null>;
  buttonId: string;
  className: string;
  children: ReactNode;
}) {
  const popupRef = useRef<HTMLDivElement>(null);
  // The calendar keeps one day in the tab order: the chosen day, today, or the first free day.
  const getFirstFocus = () =>
    popupRef.current?.querySelector<HTMLElement>(
      '[role="gridcell"] button[tabindex="0"]',
    ) ?? null;
  return (
    <Popover.Portal>
      <Popover.Positioner
        anchor={boxRef}
        align="start"
        sideOffset={6}
        className="z-50"
      >
        <Popover.Popup
          ref={popupRef}
          aria-labelledby={buttonId}
          initialFocus={getFirstFocus}
          className={className}
        >
          {children}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  );
}

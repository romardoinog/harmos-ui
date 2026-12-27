import { type KeyboardEvent, useRef, useState } from "react";
import Chip from "@romardoinog/harmos-ui/Chip";
import TextField from "@romardoinog/harmos-ui/TextField";

import useLabels from "../../shell/use-labels";
import { type ValueInputProps } from "./types";

type Entry = string | number;

// A finger needs a larger target than the small button of a chip. The margins take the room around
// the cross away again, so it stands as far from the edge and the text as with a mouse.
const CHIP_CLASSES = {
  root: "pointer-coarse:h-8 pointer-coarse:rounded-xl",
  label: "pointer-coarse:rounded-xl",
  delete:
    "pointer-coarse:-ms-1.5 pointer-coarse:-me-px pointer-coarse:size-8 pointer-coarse:rounded-xl",
};

function toEntries(value: unknown): ReadonlyArray<Entry> {
  const entries: Array<Entry> = [];
  for (const item of Array.isArray(value) ? value : [value]) {
    if (item == null || item === "") continue;
    entries.push(typeof item === "number" ? item : String(item));
  }
  return entries;
}

/** Returns the typed text as a value. Null if it is empty or no number for a number column. */
function toTypedEntry(typed: string, isNumber: boolean): Entry | null {
  const text = typed.trim();
  if (text === "") return null;
  if (!isNumber) return text;
  const number = Number(text);
  return Number.isNaN(number) ? null : number;
}

interface ValueChipsProps {
  entries: ReadonlyArray<Entry>;
  disabled: boolean;
  className: string;
  onRemove: (entry: Entry) => void;
}

/** The values as chips that a person can remove. */
function ValueChips({
  entries,
  disabled,
  className,
  onRemove,
}: ValueChipsProps) {
  const { removeValue } = useLabels();
  return (
    <ul className={`flex gap-1 ${className}`}>
      {entries.map((entry) => (
        <li key={entry} className="flex max-w-full">
          <Chip
            size="small"
            label={String(entry)}
            disabled={disabled}
            deleteLabel={removeValue(String(entry))}
            onDelete={() => onRemove(entry)}
            classes={CHIP_CLASSES}
          />
        </li>
      ))}
    </ul>
  );
}

/** The chips in one line. A narrow header filter has room for one value or for their number. */
function OneLineChips(props: Omit<ValueChipsProps, "className">) {
  const { formatNumber } = useLabels();
  const count = props.entries.length;
  // The frame of the header filter is the group. While it has the focus, the end of the line stays
  // free for the text that a person types.
  const narrowClass =
    count === 1
      ? "@max-[12rem]:max-w-full @max-[12rem]:group-focus-within/filter:max-w-[calc(100%-1.25rem)]"
      : "@max-[12rem]:sr-only";
  return (
    <>
      <ValueChips
        {...props}
        className={`max-w-3/5 shrink-0 overflow-x-auto ${narrowClass}`}
      />
      {count === 1 ? null : (
        <span aria-hidden="true" className="hidden @max-[12rem]:inline">
          {formatNumber(count)}
        </span>
      )}
    </>
  );
}

/** Holds the text that a person types, and adds it to the values or removes one of them. */
function useEntries(
  { value, onChange }: Pick<ValueInputProps, "value" | "onChange">,
  isNumber: boolean,
) {
  const [typed, setTyped] = useState("");
  const entries = toEntries(value);

  const change = (next: ReadonlyArray<Entry>) =>
    onChange(next.length === 0 ? null : next);

  function addTyped() {
    const entry = toTypedEntry(typed, isNumber);
    if (entry == null) return;
    setTyped("");
    if (!entries.includes(entry)) change([...entries, entry]);
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Enter also ends a word that an input method composes.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      // A form around the table must not submit.
      event.preventDefault();
      addTyped();
    } else if (event.key === "Backspace" && typed === "") {
      if (entries.length > 0) change(entries.slice(0, -1));
    }
  }

  function removeEntry(removed: Entry) {
    change(entries.filter((entry) => entry !== removed));
  }

  return { entries, typed, setTyped, addTyped, handleKeyDown, removeEntry };
}

/** The field for a list of texts or numbers. Enter adds the typed text to the values below it. */
export default function AnyOfInput({
  column,
  value,
  onChange,
  label,
  placeholder,
  disabled,
  isHeaderFilter,
}: ValueInputProps) {
  const { typeToAddValue, unfitValue } = useLabels();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isNumber = column.type === "number";
  const { entries, typed, setTyped, addTyped, handleKeyDown, removeEntry } =
    useEntries({ value, onChange }, isNumber);
  const isUnfit = typed.trim() !== "" && toTypedEntry(typed, isNumber) == null;

  function remove(removed: Entry) {
    removeEntry(removed);
    // The button goes away with its chip, and the focus must not go with it.
    inputRef.current?.focus();
  }

  const chipProps = { entries, disabled, onRemove: remove };
  const hasChips = entries.length > 0;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <TextField
        ref={inputRef}
        size="small"
        inputMode={isNumber ? "decimal" : undefined}
        aria-label={label}
        placeholder={placeholder}
        disabled={disabled}
        error={isUnfit}
        helperText={isUnfit ? unfitValue : typeToAddValue}
        // The row of the header filters has the height of one line.
        classes={isHeaderFilter ? { helperText: "sr-only" } : undefined}
        startAdornment={
          isHeaderFilter && hasChips ? <OneLineChips {...chipProps} /> : null
        }
        value={typed}
        onChange={(event) => setTyped(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTyped}
      />
      {!isHeaderFilter && hasChips ? (
        <ValueChips {...chipProps} className="flex-wrap" />
      ) : null}
    </div>
  );
}

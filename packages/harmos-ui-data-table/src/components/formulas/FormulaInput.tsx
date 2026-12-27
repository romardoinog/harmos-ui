import {
  type ChangeEvent,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
  type RefObject,
  type SyntheticEvent,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { type CellCoordinates } from "../../features/selection/types";
import joinClasses from "../shell/join-classes";
import useLabels from "../shell/use-labels";
import ColoredText from "./ColoredText";
import FormulaSuggestions, { getOptionId } from "./FormulaSuggestions";
import useFormulaField from "./use-formula-field";

interface FormulaInputProps
  extends Pick<
    ComponentProps<"textarea">,
    | "id"
    | "aria-label"
    | "aria-describedby"
    | "aria-invalid"
    | "tabIndex"
    | "readOnly"
    | "placeholder"
    | "onBlur"
    | "onKeyDown"
  > {
  value: string;
  /** The text before the edit. */
  initialText: string;
  /** The cell of the formula. Null for a computed column, which reads only its own row. */
  cell: CellCoordinates | null;
  onChange: (text: string) => void;
  /** Classes of the frame. The field has the padding `px-3 py-2`. */
  className?: string;
  /** The measured size of the frame. */
  style?: CSSProperties;
  ref?: Ref<FormulaInputHandle>;
}

/** Lets a menu beside the field write into the formula. */
export interface FormulaInputHandle {
  /** Writes a text at the caret and gives the focus back to the field. */
  insert: (text: string) => void;
}

/** Returns what tells a screen reader about the list below the field. */
function getComboboxProps(listId: string, count: number, markedIndex: number) {
  const isOpen = count > 0;
  return {
    role: "combobox",
    "aria-autocomplete": "list",
    "aria-haspopup": "listbox",
    "aria-expanded": isOpen,
    "aria-controls": isOpen ? listId : undefined,
    "aria-activedescendant": isOpen
      ? getOptionId(listId, markedIndex)
      : undefined,
  } as const;
}

/** Returns the value and names of the field, and the handlers that follow its text and caret. */
function getAreaProps(
  { list, ...state }: ReturnType<typeof useFormulaField>,
  props: FormulaInputProps,
) {
  const { value, onKeyDown, onBlur } = props;
  return {
    id: props.id,
    "aria-label": props["aria-label"],
    "aria-describedby": props["aria-describedby"],
    "aria-invalid": props["aria-invalid"],
    tabIndex: props.tabIndex,
    readOnly: props.readOnly,
    placeholder: props.placeholder,
    value,
    autoComplete: "off",
    autoCapitalize: "off",
    spellCheck: false,
    onChange({ currentTarget }: ChangeEvent<HTMLTextAreaElement>) {
      const { value: typed, selectionStart } = currentTarget;
      const isFormula = typed.startsWith("=");
      const next = isFormula ? typed.replaceAll(/[\r\n]+/g, "") : typed;
      state.changeText(next, selectionStart);
    },
    onSelect({ currentTarget }: SyntheticEvent<HTMLTextAreaElement>) {
      state.moveCaret(currentTarget.selectionStart);
    },
    onFocus({ currentTarget }: FocusEvent<HTMLTextAreaElement>) {
      state.setHasFocus(true);
      state.moveCaret(currentTarget.selectionStart);
    },
    onBlur(event: FocusEvent<HTMLTextAreaElement>) {
      state.setHasFocus(false);
      onBlur?.(event);
    },
    onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (list.handleKey(event)) return;
      onKeyDown?.(event);
      const isLineBreak = event.shiftKey && !value.startsWith("=");
      if (event.key === "Enter" && !isLineBreak) event.preventDefault();
    },
  };
}

/**
 * Shows the end of a long text while a person types there, because the browser scrolls before the
 * text grows. Without the focus, the field shows its start.
 */
function useEndInView(
  frame: HTMLElement | null,
  area: RefObject<HTMLTextAreaElement | null>,
  text: string,
  hasFocus: boolean,
) {
  useLayoutEffect(() => {
    if (frame == null) return;
    const isAtEnd = area.current?.selectionStart === text.length;
    if (!hasFocus) frame.scrollTop = 0;
    else if (isAtEnd) frame.scrollTop = frame.scrollHeight;
  }, [frame, area, text, hasFocus]);
}

const FRAME_CLASS =
  "flex max-h-[calc(5lh+1rem)] min-w-0 flex-col overflow-y-auto font-mono text-sm pointer-coarse:text-base";

/**
 * The field of a formula: with a colour per reference, with suggestions, and with references that a
 * click in the grid writes. A formula has one line, and a long one wraps up to five.
 */
export default function FormulaInput(props: FormulaInputProps) {
  const { value, initialText, cell, onChange, readOnly = false } = props;
  const { formulaSuggestions } = useLabels();
  const listId = useId();
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const state = useFormulaField(area, {
    text: value,
    initialText,
    cell,
    isReadOnly: readOnly,
    onChange,
  });
  useImperativeHandle(props.ref, () => ({ insert: state.insert }));
  useEndInView(frame, area, value, state.hasFocus);
  const { suggestions, markedIndex, pick } = state.list;
  const comboboxProps =
    state.isOn && !readOnly
      ? getComboboxProps(listId, suggestions.length, markedIndex)
      : null;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps the focus in the field.
    <div
      ref={setFrame}
      className={joinClasses(FRAME_CLASS, props.className)}
      style={props.style}
      // The space around a short text belongs to the field too, so it must not take the focus.
      onMouseDown={(event) => {
        if (event.target !== area.current) event.preventDefault();
      }}
    >
      <div
        // Mixed directions would put the "=" of a formula at its end.
        dir={value.startsWith("=") ? "ltr" : undefined}
        className="my-auto grid shrink-0 *:col-start-1 *:row-start-1 *:min-w-0 *:px-3 *:py-2 *:[text-align:inherit] *:wrap-anywhere *:whitespace-pre-wrap rtl:[&[dir]]:text-right"
      >
        <div aria-hidden="true" className="pointer-events-none">
          <ColoredText text={value} cell={cell} />
        </div>
        <textarea
          {...comboboxProps}
          {...getAreaProps(state, props)}
          ref={area}
          rows={1}
          className="size-full resize-none overflow-hidden bg-transparent text-transparent caret-ink outline-none selection:bg-accent/25 placeholder:font-sans placeholder:text-muted"
        />
      </div>
      <FormulaSuggestions
        id={listId}
        label={formulaSuggestions}
        anchor={frame}
        suggestions={suggestions}
        markedIndex={markedIndex}
        signature={state.signature}
        onPick={pick}
      />
    </div>
  );
}

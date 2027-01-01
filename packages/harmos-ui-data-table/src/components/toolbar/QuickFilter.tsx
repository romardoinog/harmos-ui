import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import Badge from "@romardoinog/harmos-ui/Badge";
import IconButton from "@romardoinog/harmos-ui/IconButton";

import { useTable, useTableValue } from "../../core/table-context";
import { type FilterModel } from "../../features/filtering/types";
import SearchField from "../panels/SearchField";
import useDebouncedText from "../panels/use-debounced-text";
import useLabels from "../shell/use-labels";
import { ACTIVE_TONE, EDGE_FOCUS, TOOLBAR_TONE, TOUCH } from "./ToolbarButton";
import { ToolbarContext, useToolbarItem } from "./toolbar-context";
import usePressOutside from "./use-press-outside";

import { SearchIcon } from "@romardoinog/harmos-ui/icons";

const toWords = (text: string) =>
  text.split(/\s+/).filter((word) => word !== "");

const toSearchText = ({ quickFilterValues }: FilterModel) =>
  quickFilterValues?.join(" ") ?? "";

/** The last search that the field sent, and the filter model that it had to change. */
interface SearchRequest {
  text: string;
  model: FilterModel;
}

/** The props of `QuickFilter`. */
export interface QuickFilterProps {
  /** Default: the text `search` of the table. */
  placeholder?: string;
  /** Replaces the classes for the width of the field. */
  className?: string;
}

/** The field is at least 40 spacing steps wide, but never wider than a narrow row, which would cut it. */
const DEFAULT_WIDTH = "min-w-[min(--spacing(40),100%)] flex-1 @2xl:max-w-72";

/**
 * Gives a closed search at the end the gap of the first button. `MoreActions` after it undoes it. An
 * open field has no such margin. On a narrow table, or when the field is the last child, its
 * `Toolbar` takes that side out by 4px instead, so the border ends 4px past the edge of the padding.
 */
const END_MARGIN = "-me-(--edge-shift)";

const CLOSED_CLASSES = "ms-auto! w-auto! min-w-0! flex-none!";

const DOT_CLASSES = {
  badge:
    "top-1.75 right-1.75 pointer-coarse:top-2.75 pointer-coarse:right-2.75",
};

/** The size and the colours of a `ToolbarButton`: 32px with an icon of 18px, and 40px for a finger. */
const BUTTON_CLASSES = `text-lg ${TOUCH} ${TOOLBAR_TONE} ${EDGE_FOCUS}`;

interface SearchButtonProps {
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** The text in the search. The button shows a dot if the text has a word. */
  text: string;
  onClick: () => void;
}

/** The icon button of a closed search. */
function SearchButton({ buttonRef, text, onClick }: SearchButtonProps) {
  const { search } = useLabels();
  const item = useToolbarItem();
  // The field can keep spaces that filter no rows.
  const query = toWords(text).join(" ");
  const isActive = query !== "";
  return (
    <Badge
      variant="dot"
      color="primary"
      invisible={!isActive}
      data-search-active={isActive ? "" : undefined}
      className={END_MARGIN}
      // At the corner of the icon, not of its larger button.
      classes={DOT_CLASSES}
    >
      <IconButton
        ref={buttonRef}
        {...item}
        size="small"
        title={search}
        aria-label={search}
        aria-description={isActive ? query : undefined}
        aria-expanded={false}
        className={`${BUTTON_CLASSES} ${isActive ? ACTIVE_TONE : ""}`}
        onClick={onClick}
      >
        <SearchIcon />
      </IconButton>
    </Badge>
  );
}

interface CollapsibleSearchProps {
  /** The text in the search. */
  text: string;
  /** The classes for the width of the open search. */
  className: string;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Returns the field with the given classes. With `onClose`, it has a close button while empty. */
  renderField: (className: string, onClose: (() => void) | null) => ReactNode;
}

/**
 * The search in a toolbar. It is an icon button, and a click opens the field. The close button, a
 * press outside, Tab and Escape close it, and the table keeps the search.
 */
function CollapsibleSearch({
  text,
  className,
  inputRef,
  renderField,
}: CollapsibleSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setIsOpen(false), []);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const isPressingRef = usePressOutside(boxRef, isOpen, close);

  function open() {
    // A phone shows its keyboard only for a focus inside of the click.
    flushSync(() => setIsOpen(true));
    inputRef.current?.focus();
  }

  function closeToButton() {
    // The button must be on the page before it can take the focus.
    flushSync(close);
    openButtonRef.current?.focus();
  }

  function closeOnEscape(event: KeyboardEvent) {
    // The first Escape empties the field, and the field keeps that event to itself.
    if (event.key !== "Escape" || !isOpen) return;
    // A dialog around the table would close too.
    event.preventDefault();
    event.stopPropagation();
    closeToButton();
  }

  function closeOnTab({ currentTarget, relatedTarget }: FocusEvent) {
    // A press closes the search only when it ends.
    if (isPressingRef.current) return;
    // Without a new element, the page itself lost the focus.
    if (relatedTarget == null || currentTarget.contains(relatedTarget)) return;
    close();
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it follows the keys of the field in it.
    <div
      ref={boxRef}
      data-toolbar-search={isOpen ? "open" : "closed"}
      // The copy of the toolbar in a print shows no controls. For a finger, the field is 44px high and
      // the button 40px, so the box is 44px in both states and the row keeps its height.
      className={`flex items-center print:hidden pointer-coarse:min-h-11 ${className} ${isOpen ? "ms-auto" : CLOSED_CLASSES}`}
      onKeyDown={closeOnEscape}
      onBlur={closeOnTab}
    >
      {isOpen ? null : (
        <SearchButton buttonRef={openButtonRef} text={text} onClick={open} />
      )}
      {renderField(
        isOpen ? "min-w-0 flex-1" : "min-w-0 flex-1 hidden",
        isOpen ? closeToButton : null,
      )}
    </div>
  );
}

/**
 * The search box. It filters the rows by each word, a moment after the last key. Escape and the
 * clear button empty it at once. In a `Toolbar`, it is an icon button that opens the box.
 */
export default function QuickFilter({
  placeholder,
  className,
}: QuickFilterProps) {
  const { api } = useTable();
  const { search } = useLabels();
  const value = useTableValue((table) =>
    toSearchText(table.api.getFilterModel()),
  );
  const lastRequestRef = useRef<SearchRequest | null>(null);

  function applyWords(typed: string) {
    const words = toWords(typed);
    const newText = words.join(" ");
    const model = api.getFilterModel();
    const last = lastRequestRef.current;
    // An app that controls the model can pass the last request back later. Without a new request,
    // a search that a person cleared in the meantime would then return.
    const isOtherPending = last?.model === model && last.text !== newText;
    // Each change filters the rows again and opens the first page, even with the same words.
    if (newText === toSearchText(model) && !isOtherPending) return;
    lastRequestRef.current = { text: newText, model };
    api.setQuickFilterValues(words);
  }

  const { text, changeText, applyText, leave } = useDebouncedText({
    value,
    onApply: applyWords,
    normalize: (typed) => toWords(typed).join(" "),
  });
  const isInToolbar = useContext(ToolbarContext) != null;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const renderField = (
    fieldClassName: string,
    onClose: (() => void) | null,
  ) => (
    <SearchField
      inputRef={inputRef}
      label={search}
      placeholder={placeholder}
      value={text}
      onChange={changeText}
      onClear={() => applyText("")}
      onClose={onClose}
      onBlur={leave}
      // The field stands in the frame of the table, so both have the same outline.
      outlineClassName="border-edge"
      className={`print:hidden ${fieldClassName}`}
    />
  );

  if (!isInToolbar) return renderField(className ?? DEFAULT_WIDTH, null);
  return (
    <CollapsibleSearch
      text={text}
      className={className ?? DEFAULT_WIDTH}
      inputRef={inputRef}
      renderField={renderField}
    />
  );
}

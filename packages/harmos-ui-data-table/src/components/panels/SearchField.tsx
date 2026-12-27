import { type KeyboardEvent, type RefObject, useRef } from "react";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import TextField from "@romardoinog/harmos-ui/TextField";

import useLabels from "../shell/use-labels";

import { CloseIcon, SearchIcon } from "@romardoinog/harmos-ui/icons";

// Chrome and Safari draw a clear button of their own, which would stand beside ours.
const INPUT_CLASSES = {
  input: "[&::-webkit-search-cancel-button]:appearance-none",
};

interface SearchFieldProps {
  inputRef?: RefObject<HTMLInputElement | null>;
  id?: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (text: string) => void;
  /** Runs for the clear button and for Escape. */
  onClear: () => void;
  className?: string;
  /** Replaces the outline that the theme gives a text field. */
  outlineClassName?: string;
}

/** A search box that its clear button and the Escape key empty. */
export default function SearchField({
  inputRef: outerRef,
  id,
  label,
  placeholder = label,
  value,
  onChange,
  onClear,
  className,
  outlineClassName = "",
}: SearchFieldProps) {
  const { clearSearch } = useLabels();
  const ownRef = useRef<HTMLInputElement | null>(null);
  const inputRef = outerRef ?? ownRef;

  function clear() {
    onClear();
    // The clear button goes away, and the focus must not go with it.
    inputRef.current?.focus();
  }

  function clearOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || value === "") return;
    event.preventDefault();
    // The next Escape closes the panel around the field.
    event.stopPropagation();
    clear();
  }

  return (
    <TextField
      ref={inputRef}
      id={id}
      type="search"
      size="small"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={clearOnEscape}
      startAdornment={<SearchIcon className="shrink-0 text-muted" />}
      endAdornment={
        value === "" ? null : (
          <IconButton
            size="small"
            aria-label={clearSearch}
            // The button in a field of the library: its corner runs parallel to the one of the field,
            // and its icon stands as far from the edge as the one at the start.
            className="-me-1 size-6 rounded-lg text-muted hover:text-ink pointer-coarse:-me-2.5 pointer-coarse:min-h-9 pointer-coarse:min-w-9"
            onClick={clear}
            onKeyDown={clearOnEscape}
          >
            <CloseIcon />
          </IconButton>
        )
      }
      className={className}
      classes={{ ...INPUT_CLASSES, box: outlineClassName }}
    />
  );
}

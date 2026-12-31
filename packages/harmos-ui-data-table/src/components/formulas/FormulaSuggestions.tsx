import { useLayoutEffect, useRef } from "react";
import Popper from "@romardoinog/harmos-ui/Popper";

import { HAS_LAYOUT } from "../shell/has-layout";
import { type Suggestion } from "./get-formula-help";

/** Returns the id of an option, which the field names while the option is marked. */
export const getOptionId = (listId: string, index: number) =>
  `${listId}-${index}`;

/**
 * The look of a row in a `Menu`. Its corner is the one of the box minus the padding and the border,
 * so both curves run parallel.
 */
const OPTION_CLASS =
  "flex min-h-9 cursor-default items-center gap-2 rounded-[calc(var(--radius-2xl)-(0.375rem+var(--default-border-width))*var(--corner-scale,1))] px-3 py-1.5 text-sm select-none hover:bg-ink/4 aria-selected:bg-ink/8 pointer-coarse:min-h-11 pointer-coarse:text-base";

interface FormulaSuggestionsProps {
  /** The id of the list. */
  id: string;
  label: string;
  anchor: Element | null;
  suggestions: ReadonlyArray<Suggestion>;
  markedIndex: number;
  signature: string | null;
  onPick: (suggestion: Suggestion) => void;
}

/** The list below a formula field, and the arguments of the function around the caret. */
export default function FormulaSuggestions({
  id,
  label,
  anchor,
  suggestions,
  markedIndex,
  signature,
  onPick,
}: FormulaSuggestionsProps) {
  const marked = useRef<HTMLDivElement | null>(null);
  // The ref follows the marked index.
  useLayoutEffect(() => {
    if (HAS_LAYOUT) marked.current?.scrollIntoView({ block: "nearest" });
  }, [markedIndex]);

  const hasList = suggestions.length > 0;
  return (
    <Popper
      open={anchor != null && (hasList || signature != null)}
      anchorEl={anchor}
      placement="bottom-start"
      offset={6}
      className="w-72 max-w-(--available-width) overflow-hidden rounded-2xl border border-edge bg-overlay text-ink shadow-(--popup-shadow) overlay-filter"
    >
      {signature == null ? null : (
        <p
          dir="ltr"
          className="border-b border-line px-4.5 py-2 font-mono text-xs text-muted last:border-b-0 rtl:text-right"
        >
          {signature}
        </p>
      )}
      {hasList ? (
        <div
          id={id}
          role="listbox"
          aria-label={label}
          className="max-h-60 overflow-y-auto overscroll-contain p-1.5"
          // The field keeps the focus, so the edit stays open.
          onMouseDown={(event) => event.preventDefault()}
        >
          {suggestions.map((suggestion, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the field has the focus and the keys.
            <div
              key={`${suggestion.name} ${suggestion.detail}`}
              ref={index === markedIndex ? marked : undefined}
              id={getOptionId(id, index)}
              role="option"
              aria-selected={index === markedIndex}
              className={OPTION_CLASS}
              onClick={() => onPick(suggestion)}
            >
              <span className="shrink-0 font-mono">{suggestion.name}</span>
              {suggestion.detail == null ? null : (
                <span className="min-w-0 truncate text-xs text-muted">
                  {suggestion.detail}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </Popper>
  );
}

import {
  type ComponentProps,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import joinClasses from "../utils/joinClasses";

/** The props of `TextareaAutosize`. */
export interface TextareaAutosizeProps
  extends Omit<ComponentProps<"textarea">, "rows"> {
  /** The height of the empty field, in lines. */
  minRows?: number;
  /** The height at which the field starts to scroll, in lines. */
  maxRows?: number | null;
}

/** Returns the CSS height of a box with room for `rows` lines of text inside its `frame`. */
function getRowsHeight(rows: number, frame: number) {
  return frame === 0 ? `${rows}lh` : `calc(${rows}lh + ${frame}px)`;
}

/**
 * A text area that grows with its text. The browser does the work through `field-sizing`.
 * A browser without it shows a normal text area of `minRows` lines.
 * `minRows` and `maxRows` count lines of text, so the padding and the border add to the height.
 */
export default function TextareaAutosize({
  minRows = 3,
  maxRows = null,
  className,
  style,
  ref,
  ...props
}: TextareaAutosizeProps) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  // The padding and the border above and below the text, in pixels.
  const [frame, setFrame] = useState(0);

  // A stable callback, because React detaches and attaches the ref again if the function changes.
  const setArea = useCallback(
    (area: HTMLTextAreaElement | null) => {
      areaRef.current = area;
      if (typeof ref === "function") return ref(area);
      if (ref != null) ref.current = area;
    },
    [ref],
  );

  // No dependency list: a new class or theme can change the padding, and only the browser knows it.
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (area == null) return;
    const box = getComputedStyle(area);
    let next = 0;
    // The height limits of a `content-box` already leave out the padding and the border.
    if (box.boxSizing === "border-box") {
      const sizes = [
        box.paddingTop,
        box.paddingBottom,
        box.borderTopWidth,
        box.borderBottomWidth,
      ];
      // jsdom returns an empty string for a size that is not set.
      for (const size of sizes) next += Number.parseFloat(size) || 0;
    }
    setFrame(next);
  });

  return (
    <textarea
      rows={minRows}
      {...props}
      ref={setArea}
      className={joinClasses("field-sizing-content resize-none", className)}
      style={{
        minHeight: getRowsHeight(minRows, frame),
        maxHeight: maxRows == null ? undefined : getRowsHeight(maxRows, frame),
        ...style,
      }}
    />
  );
}

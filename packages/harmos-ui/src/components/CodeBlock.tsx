import { type ComponentProps, type ReactNode, useId } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import CodeBlockArea from "../utils/CodeBlockArea";
import CodeBlockCopyButton from "../utils/CodeBlockCopyButton";

const styles = createStyles({
  slots: {
    root: "flex w-full min-w-0 overflow-hidden border border-line bg-panel text-ink",
    header:
      "flex min-h-12 min-w-0 items-center gap-2 border-b border-line py-1.5 ps-5 pe-2",
    title: "min-w-0 flex-1 truncate text-sm font-(weight:--label-weight)",
    content:
      "min-w-0 flex-1 overflow-auto overscroll-x-contain py-4 font-mono text-[0.8125rem] leading-6 focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-(--focus-color,var(--color-ink))",
    line: "flex px-5 data-[mark=added]:bg-pass/14 data-[mark=highlighted]:bg-ink/8 data-[mark=removed]:bg-stop/14",
    lineNumber: "me-5 shrink-0 text-end text-muted tabular-nums select-none",
    copy: "",
  },
  variants: {
    // Without a header, the copy button stands beside the code, so it never covers a long line.
    hasHeader: {
      true: {
        // The corner of the copy button plus the 8px of room and the border around it, so both
        // curves run parallel.
        root: "flex-col rounded-[calc(var(--radius-xl)+(0.5rem+var(--default-border-width))*var(--corner-scale,1))]",
        content: "rounded-b-[inherit]",
      },
      false: {
        root: "items-start rounded-2xl",
        content: "rounded-[inherit]",
        copy: "m-3",
      },
    },
  },
});

/** The props of `CodeBlock`. */
export interface CodeBlockProps
  extends Styled<
    Omit<ComponentProps<"div">, "title" | "children">,
    "root" | "header" | "title" | "content" | "line" | "lineNumber" | "copy"
  > {
  /** The text to show. The copy button copies it as it is. */
  code: string;
  /** For example the name of the file. It also names the code for a screen reader. */
  title?: ReactNode;
  /** The name of the code for a screen reader if there is no `title`. */
  codeLabel?: string;
  /** Shown in the header, before the copy button. */
  actions?: ReactNode;
  /**
   * Shows the number of each line in front of it. A copy leaves the numbers out. It is off by
   * default.
   */
  lineNumbers?: boolean;
  /** The number of the first line. */
  startLine?: number;
  /** Breaks long lines. Without it, the code scrolls sideways. */
  wrap?: boolean;
  /** Line numbers, counted from `startLine`. */
  highlightedLines?: ReadonlyArray<number>;
  /** Line numbers, counted from `startLine`. Each line gets a `+`. */
  addedLines?: ReadonlyArray<number>;
  /** Line numbers, counted from `startLine`. Each line gets a `-`. */
  removedLines?: ReadonlyArray<number>;
  /** Draws the text of one line, for example with a highlighter. `index` starts at 0. */
  renderLine?: (line: string, index: number) => ReactNode;
  /** In pixels. A longer code scrolls. */
  maxHeight?: number;
  /** Leaves out the copy button. It is off by default. */
  hideCopy?: boolean;
  /** The text of the copy button. It is "Copy" by default. */
  copyLabel?: string;
  /** Shown for a moment after the copy worked. */
  copiedLabel?: string;
  /** Shown for a moment after the copy failed. */
  copyFailedLabel?: string;
}

/** Code with a header, line numbers and a copy button. */
export default function CodeBlock(inProps: CodeBlockProps) {
  const block = useThemeProps("CodeBlock", inProps);
  // The code area reads the props without a use here. This list keeps them off the root element.
  const {
    code,
    title = null,
    codeLabel,
    actions = null,
    lineNumbers,
    startLine,
    wrap = false,
    highlightedLines,
    addedLines,
    removedLines,
    renderLine,
    maxHeight,
    hideCopy = false,
    copyLabel = "Copy",
    copiedLabel = "Copied",
    copyFailedLabel = "Copy failed",
    className,
    classes,
    ...props
  } = block;
  const titleId = useId();
  const hasHeader = title != null || actions != null;
  const slot = useSlotClasses(
    "CodeBlock",
    styles,
    { className, classes },
    { hasHeader, wrap },
  );
  const copyButton = hideCopy ? null : (
    <CodeBlockCopyButton
      code={code}
      copyLabel={copyLabel}
      copiedLabel={copiedLabel}
      copyFailedLabel={copyFailedLabel}
      className={slot.copy}
    />
  );
  return (
    <div {...props} className={slot.root}>
      {hasHeader ? (
        <div className={slot.header}>
          <div id={titleId} className={slot.title}>
            {title}
          </div>
          {actions}
          {copyButton}
        </div>
      ) : null}
      <CodeBlockArea block={block} titleId={titleId} slot={slot} />
      {hasHeader ? null : copyButton}
    </div>
  );
}

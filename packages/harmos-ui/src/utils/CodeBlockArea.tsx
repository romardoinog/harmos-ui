import { type CodeBlockProps } from "../components/CodeBlock";

type LineMark = "added" | "removed" | "highlighted";

const SIGNS = { added: "+", removed: "-", highlighted: null } as const;

interface CodeBlockAreaProps {
  /** The props of the `CodeBlock`. */
  block: CodeBlockProps;
  /** The id of the title, which names the code for a screen reader. */
  titleId: string;
  slot: Readonly<Record<"content" | "line" | "lineNumber", string>>;
}

function Lines({ block, slot }: Pick<CodeBlockAreaProps, "block" | "slot">) {
  const {
    code,
    lineNumbers = false,
    startLine = 1,
    highlightedLines = [],
    addedLines = [],
    removedLines = [],
    renderLine,
  } = block;
  // A line break at the end of the code would show as one more, empty line.
  const lines = code.replace(/\r?\n$/, "").split(/\r?\n/);
  const marks = new Map<number, LineMark>();
  for (const line of highlightedLines) marks.set(line, "highlighted");
  for (const line of addedLines) marks.set(line, "added");
  for (const line of removedLines) marks.set(line, "removed");
  const hasSigns = addedLines.length > 0 || removedLines.length > 0;
  const width = `${String(startLine + lines.length - 1).length}ch`;
  return lines.map((line, index) => {
    const number = startLine + index;
    const mark = marks.get(number) ?? null;
    return (
      <span key={number} data-mark={mark} className={slot.line}>
        {lineNumbers ? (
          <span
            aria-hidden="true"
            className={slot.lineNumber}
            style={{ minWidth: width }}
          >
            {number}
          </span>
        ) : null}
        {hasSigns ? (
          <span className="w-[2ch] shrink-0 select-none">
            {mark == null ? null : SIGNS[mark]}
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          {renderLine == null ? line : renderLine(line, index)}
          {/* Keeps the line breaks in a copied selection, and the height of an empty line. */}
          {"\n"}
        </span>
      </span>
    );
  });
}

/** The scroll area of a `CodeBlock`, with its lines. */
export default function CodeBlockArea({
  block,
  titleId,
  slot,
}: CodeBlockAreaProps) {
  const { title = null, codeLabel = "Code", wrap = false, maxHeight } = block;
  return (
    <section
      // It takes the focus, so that the arrow keys can scroll it.
      tabIndex={0}
      aria-label={title == null ? codeLabel : undefined}
      aria-labelledby={title == null ? undefined : titleId}
      className={slot.content}
      style={{ maxHeight }}
    >
      <pre
        className={
          wrap ? "whitespace-pre-wrap wrap-anywhere" : "w-max min-w-full"
        }
      >
        <code>
          <Lines block={block} slot={slot} />
        </code>
      </pre>
    </section>
  );
}

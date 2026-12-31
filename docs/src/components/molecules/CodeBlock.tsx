import { useMemo, useState } from "react";
import {
  Button,
  IconButton,
  Tooltip,
  useSnackbar,
} from "@romardoinog/harmos-ui";

import useCopied from "../../hooks/useCopied";
import { type CodeToken, getCodeLines } from "../../utils/getCodeLines";

import { Check, Copy } from "lucide-react";

/** The number of lines that a long example shows before "Show all". */
const SHORT_LINES = 16;

const TOKEN_CLASSES: Readonly<Record<string, string>> = {
  keyword: "text-(--code-keyword)",
  string: "text-(--code-string)",
  property: "text-(--code-property)",
  comment: "text-(--code-comment)",
  sign: "text-(--code-sign)",
};

function CopyButton({ code }: { code: string }) {
  const { isCopied, showCopied } = useCopied();
  const { enqueueSnackbar } = useSnackbar();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showCopied();
    } catch {
      enqueueSnackbar({
        message:
          "The browser did not copy the code. Select the code and copy it yourself.",
        severity: "error",
      });
    }
  };
  const label = isCopied ? "Copied" : "Copy the code";
  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        size="small"
        onClick={copy}
        // The button is 44px where a finger points. The smaller margin keeps one line of code centred.
        // The corner is then the one of the block minus the 6px of margin and the border.
        className="m-3 bg-card pointer-coarse:m-1.5 pointer-coarse:rounded-[calc(var(--radius-2xl)-0.4375rem*var(--corner-scale,1))]"
      >
        {isCopied ? <Check /> : <Copy />}
      </IconButton>
    </Tooltip>
  );
}

function CodeLine({ tokens }: { tokens: ReadonlyArray<CodeToken> }) {
  return (
    <span className="block min-h-[1lh]">
      {tokens.map(({ text, kind }, index) => (
        // The tokens of a line never move, so their place is a safe key.
        <span key={index} className={TOKEN_CLASSES[kind]}>
          {text}
        </span>
      ))}
    </span>
  );
}

/** Code with colours and a copy button. With `isShort`, long code starts cut off. */
export default function CodeBlock({
  code,
  language = "tsx",
  isShort = false,
  className = "rounded-2xl border border-line",
}: {
  code: string;
  language?: string;
  isShort?: boolean;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const lines = useMemo(() => getCodeLines(code, language), [code, language]);
  const isCut = isShort && !isOpen && lines.length > SHORT_LINES + 4;
  const shown = isCut ? lines.slice(0, SHORT_LINES) : lines;
  return (
    <div className={`overflow-hidden bg-panel ${className}`}>
      <div className="flex items-start rounded-[inherit]">
        {/* The block cuts what is outside its edge, so the focus ring stands inside. */}
        <pre
          // A screen reader needs a name for an element that takes focus, and `pre` alone has no role that can hold one.
          role="group"
          aria-label="Code"
          // The arrow keys scroll a block only while it has focus. Every block takes focus, also one that does not scroll.
          tabIndex={0}
          // Markdown is a text to read, so its lines wrap.
          className={`min-w-0 flex-1 overflow-x-auto rounded-[inherit] p-4 font-mono text-[13px] leading-6 focus-visible:-outline-offset-2 ${language === "md" ? "wrap-anywhere whitespace-pre-wrap" : ""}`}
        >
          <code>
            {shown.map((tokens, index) => (
              <CodeLine key={index} tokens={tokens} />
            ))}
          </code>
        </pre>
        <CopyButton code={code} />
      </div>
      {isCut ? (
        <div className="border-t border-line p-3">
          <Button variant="text" size="small" onClick={() => setIsOpen(true)}>
            Show all {lines.length} lines
          </Button>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useState } from "react";

import Button from "../components/Button";

import { CheckIcon, CloseIcon, CopyIcon } from "./icons";

/** How long the button shows that the copy worked or failed, in milliseconds. */
const RESULT_TIME = 1500;

interface CodeBlockCopyButtonProps {
  code: string;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  className: string;
}

/** The button of a `CodeBlock` that writes its code to the clipboard. */
export default function CodeBlockCopyButton({
  code,
  copyLabel,
  copiedLabel,
  copyFailedLabel,
  className,
}: CodeBlockCopyButtonProps) {
  // Each click sets a new object, so a second click starts the time anew. Null shows `copyLabel`.
  const [result, setResult] = useState<{
    isCopied: boolean;
    /** Counts the clicks, to tell one result from the next. */
    id: number;
  } | null>(null);

  useEffect(() => {
    if (result == null) return;
    const timer = setTimeout(() => setResult(null), RESULT_TIME);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    let isCopied = true;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // The browser refuses without a permission. On a page without HTTPS, it has no clipboard.
      isCopied = false;
    }
    setResult((last) => ({ isCopied, id: (last?.id ?? 0) + 1 }));
  };

  let icon = <CopyIcon />;
  let message: string | null = null;
  if (result != null) {
    icon = result.isCopied ? <CheckIcon /> : <CloseIcon />;
    message = result.isCopied ? copiedLabel : copyFailedLabel;
  }

  return (
    <span className="relative inline-flex shrink-0">
      <Button
        size="small"
        color="secondary"
        startIcon={icon}
        onClick={copy}
        className={className}
      >
        {message ?? copyLabel}
      </Button>
      <span role="status" className="sr-only">
        {/* A new key renews the text, so a screen reader also says a repeated result. */}
        {result == null ? null : <span key={result.id}>{message}</span>}
      </span>
    </span>
  );
}

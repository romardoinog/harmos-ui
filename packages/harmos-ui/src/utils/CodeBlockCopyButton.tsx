import { useEffect, useState } from "react";

import Button from "../components/Button";

import { CheckIcon, CopyIcon } from "./icons";

/** How long the button shows that the copy worked, in milliseconds. */
const COPIED_TIME = 1500;

interface CodeBlockCopyButtonProps {
  code: string;
  copyLabel: string;
  copiedLabel: string;
  className: string;
}

/** The button of a `CodeBlock` that writes its code to the clipboard. */
export default function CodeBlockCopyButton({
  code,
  copyLabel,
  copiedLabel,
  className,
}: CodeBlockCopyButtonProps) {
  // Counts the copies, so a second click starts the time anew. Null shows `copyLabel`.
  const [copyCount, setCopyCount] = useState<number | null>(null);
  const isCopied = copyCount != null;

  useEffect(() => {
    if (copyCount == null) return;
    const timer = setTimeout(() => setCopyCount(null), COPIED_TIME);
    return () => clearTimeout(timer);
  }, [copyCount]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyCount((count) => (count ?? 0) + 1);
    } catch {
      // The browser refuses without a permission or on a page without HTTPS.
      setCopyCount(null);
    }
  };

  return (
    <span className="relative inline-flex shrink-0">
      <Button
        size="small"
        color="secondary"
        startIcon={isCopied ? <CheckIcon /> : <CopyIcon />}
        onClick={copy}
        className={className}
      >
        {isCopied ? copiedLabel : copyLabel}
      </Button>
      <span role="status" className="sr-only">
        {isCopied ? copiedLabel : null}
      </span>
    </span>
  );
}

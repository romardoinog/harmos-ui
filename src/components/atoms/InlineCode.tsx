import { type ReactNode } from "react";

/** The length of a name that still fits on one line of a phone. */
const MAX_UNBROKEN_LENGTH = 26;

/** A name from the code inside a line of text. */
export default function InlineCode({ children }: { children: ReactNode }) {
  // A browser breaks `--card-shadow` after each hyphen. A longer name must break to fit a phone.
  const isUnbroken =
    typeof children === "string" &&
    children.length <= MAX_UNBROKEN_LENGTH &&
    !children.includes(" ");
  return (
    <code
      className={`rounded-md bg-panel px-1 py-0.5 font-mono text-[0.9em] ${isUnbroken ? "whitespace-nowrap" : ""}`}
    >
      {children}
    </code>
  );
}

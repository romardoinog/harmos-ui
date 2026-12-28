import { useRef, useState } from "react";

/** How long a copy button says "Copied" after the last press, in milliseconds. */
const COPIED_TIME = 1500;

/** Returns whether a copy button says "Copied", and a function that starts that time from zero. */
export default function useCopied() {
  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showCopied = () => {
    // Without this, the timer of an earlier press would end the time of this one.
    if (timerRef.current != null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setIsCopied(false), COPIED_TIME);
    setIsCopied(true);
  };
  return { isCopied, showCopied };
}

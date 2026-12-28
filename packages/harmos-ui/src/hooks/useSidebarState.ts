import { useCallback, useEffect, useMemo, useState } from "react";

import useMediaQuery from "../components/useMediaQuery";
import { type SidebarState } from "../utils/SidebarContext";

/** Every width below the `md` breakpoint of Tailwind, which is 48rem. */
const PHONE = "(max-width: 47.99rem)";

const FIELDS =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** Runs `toggle` on Cmd or Ctrl with a letter, but not while the person types in a field. */
function useShortcut(shortcut: string | null, toggle: () => void) {
  useEffect(() => {
    if (shortcut == null) return;
    const handleKey = (event: KeyboardEvent) => {
      const { key, target } = event;
      // The autofill of a browser sends a `keydown` without a `key`, against its type.
      if (key == null) return;
      if (key.toLowerCase() !== shortcut.toLowerCase()) return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
        return;
      if (event.repeat || event.defaultPrevented) return;
      if (target instanceof Element && target.closest(FIELDS) != null) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [shortcut, toggle]);
}

interface SidebarStateOptions {
  open: boolean | undefined;
  defaultOpen: boolean;
  onChange: ((open: boolean) => void) | undefined;
  shortcut: string | null;
}

/** Holds the state of a `SidebarProvider`: one for the bar, and one for the drawer of a phone. */
export default function useSidebarState({
  open,
  defaultOpen,
  onChange,
  shortcut,
}: SidebarStateOptions): SidebarState {
  const isPhone = useMediaQuery(PHONE);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // Without this, a drawer left open on a phone opens by itself when the screen gets narrow again.
  if (!isPhone && isDrawerOpen) setIsDrawerOpen(false);
  const isOpen = isPhone ? isDrawerOpen : (open ?? ownOpen);

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === isOpen) return;
      if (isPhone) {
        setIsDrawerOpen(next);
        return;
      }
      setOwnOpen(next);
      onChange?.(next);
    },
    [isOpen, isPhone, onChange],
  );
  const toggle = useCallback(() => setOpen(!isOpen), [isOpen, setOpen]);
  useShortcut(shortcut, toggle);

  return useMemo(
    () => ({ isOpen, isPhone, toggle, setOpen }),
    [isOpen, isPhone, toggle, setOpen],
  );
}

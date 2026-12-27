import { useEffect, useRef } from "react";

/** What a menu or a list of Base UI lets the app do with it. */
interface PopupActions {
  close: () => void;
  unmount: () => void;
}

/**
 * Closes an open menu or list when it gets disabled, and keeps a disabled one closed. Spread the
 * result on the `Root` of Base UI, which does neither: such a menu stays on the screen, and Escape
 * does not close it.
 */
export default function useCloseWhenDisabled(disabled: boolean | undefined) {
  const actionsRef = useRef<PopupActions | null>(null);
  // Base UI holds the open state, so this asks it to close. If `open` turned false instead, a
  // `Menubar` would not hear about it and would go on opening its menus on hover.
  useEffect(() => {
    if (disabled === true) actionsRef.current?.close();
  }, [disabled]);
  return {
    actionsRef,
    onOpenChange: (isOpen: boolean, details: { cancel: () => void }) => {
      // Base UI opens a moment after the press, and the app can disable the part in between.
      if (isOpen && disabled === true) details.cancel();
    },
  };
}

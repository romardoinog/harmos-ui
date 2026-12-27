import { createContext, useContext, useEffect, useId } from "react";

/** The attribute that marks a button that the arrow keys reach. Its value is the id of the button. */
export const TOOLBAR_ITEM_ATTRIBUTE = "data-toolbar-item";

/** What a `Toolbar` shares with its buttons. */
export interface ToolbarItems {
  /** The one button that the Tab key reaches. Null before the first button told its place. */
  tabStopId: string | null;
  /** Checks after a button came or went that the tab stop is still there. */
  updateTabStop: () => void;
}

/** Holds the buttons of a toolbar. Null outside of a `Toolbar`. */
export const ToolbarContext = createContext<ToolbarItems | null>(null);

/** Returns the props that make a button a part of the toolbar around it. */
export function useToolbarItem(): {
  tabIndex?: 0 | -1;
  [TOOLBAR_ITEM_ATTRIBUTE]?: string;
} {
  const id = useId();
  const toolbar = useContext(ToolbarContext);
  const updateTabStop = toolbar?.updateTabStop ?? null;
  useEffect(() => {
    updateTabStop?.();
    return () => updateTabStop?.();
  }, [updateTabStop]);

  if (toolbar == null) return {};
  const isTabStop = toolbar.tabStopId == null || toolbar.tabStopId === id;
  return { tabIndex: isTabStop ? 0 : -1, [TOOLBAR_ITEM_ATTRIBUTE]: id };
}

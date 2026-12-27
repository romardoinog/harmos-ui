import { createContext, useContext } from "react";

/** What `useSidebar` returns. On a phone, it describes the drawer. */
export interface SidebarState {
  isOpen: boolean;
  /** True below the `md` breakpoint, where the sidebar is a drawer. */
  isPhone: boolean;
  toggle: () => void;
  setOpen: (open: boolean) => void;
}

/** The state that `SidebarProvider` shares. */
export const SidebarContext = createContext<SidebarState | null>(null);

/** True inside a `Sidebar` that is closed to its icons. */
export const SidebarIconOnlyContext = createContext(false);

/** True inside a `ul`, so that an item outside every group brings its own one. */
export const SidebarListContext = createContext(false);

/** Reads and changes the state of the `Sidebar`, from any part inside the `SidebarProvider`. */
export function useSidebar(): SidebarState {
  const state = useContext(SidebarContext);
  if (state == null) throw new Error("useSidebar needs a SidebarProvider.");
  return state;
}

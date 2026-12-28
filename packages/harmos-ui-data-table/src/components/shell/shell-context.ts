import { createContext, type RefObject, useContext } from "react";

import { type DataTableSlot } from "../../types/props";

/** The final classes of each inner part of the table. */
export type SlotNames = Readonly<Record<DataTableSlot, string>>;

/** What the parts of one table share besides the table itself. It changes only with the look. */
export interface Shell {
  slots: SlotNames;
  /**
   * Says a text to a screen reader in place of the last one. An addition follows the text of the
   * same moment, for example "14 of 240 rows. The pivot ignores 2 filters".
   */
  announce: (text: string, isAddition?: boolean) => void;
  /** The element that a screen reader watches. */
  liveRegionRef: RefObject<HTMLDivElement | null>;
}

/** Holds what the parts share. `ShellProvider` sets it. */
export const ShellContext = createContext<Shell | null>(null);

/** Returns what the parts of the table around a part share. It throws outside of a `DataTable`. */
export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (shell == null) {
    throw new Error("Render this part inside of a DataTable.");
  }
  return shell;
}

/** Returns the classes of each inner part. It is the same object until the look changes. */
export function useSlots(): SlotNames {
  return useShell().slots;
}

/** Returns the function that says a text to a screen reader, for example after a move. */
export function useAnnounce(): Shell["announce"] {
  return useShell().announce;
}

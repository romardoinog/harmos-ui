import { createContext } from "react";

/** Where an `ActionsCellItem` stands. */
export interface ActionsPlace {
  isInMenu: boolean;
  /** 0 only in the focused cell. */
  tabIndex: 0 | -1;
}

/** Tells an action whether it is a button of the cell or an item of the menu. */
export const ActionsContext = createContext<ActionsPlace>({
  isInMenu: false,
  tabIndex: 0,
});

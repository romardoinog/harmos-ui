import { type KeyboardEvent, type SyntheticEvent } from "react";

const stop = (event: SyntheticEvent) => event.stopPropagation();

/**
 * The handlers of a button inside of a title. A click on the title sorts, and a press drags it, so
 * the button keeps both for itself. The arrow keys still move the focus of the table.
 */
export const TITLE_BUTTON_EVENTS = {
  onDoubleClick: stop,
  onPointerDown: stop,
  onKeyDown(event: KeyboardEvent) {
    const isPress = event.key === "Enter" || event.key === " ";
    if (isPress && !event.ctrlKey && !event.metaKey) event.stopPropagation();
  },
};

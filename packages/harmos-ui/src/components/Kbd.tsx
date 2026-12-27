import createPart from "../theme/createPart";
import { ICON_SIZE } from "../utils/classes";

/** A key of the keyboard, for example `<Kbd>K</Kbd>`. */
const Kbd = createPart(
  "Kbd",
  "kbd",
  `inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-md border border-line bg-panel px-1.5 font-sans text-xs font-(weight:--label-weight) whitespace-nowrap text-muted ${ICON_SIZE}`,
);
export default Kbd;

/** Puts the keys that a person presses together side by side. */
export const KbdGroup = createPart(
  "KbdGroup",
  "span",
  "inline-flex items-center gap-1 text-xs text-muted",
);

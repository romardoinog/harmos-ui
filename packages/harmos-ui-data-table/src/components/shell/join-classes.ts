import createStyles from "@romardoinog/harmos-ui/createStyles";

/**
 * Adds the classes of the app to the ones of a slot. A class of the app removes one of the slot
 * that sets the same thing, which a plain text of both cannot do.
 *
 * @example
 * joinClasses("px-4 text-sm", "px-0") // → "text-sm px-0"
 */
export default function joinClasses(
  slotClasses: string,
  ...extras: ReadonlyArray<string | null | undefined>
): string {
  const extra = extras.filter((item) => item != null && item !== "").join(" ");
  // Most cells have no extra class, and a merge for each of them would cost time.
  if (extra === "") return slotClasses;
  return createStyles({ slots: { root: `${slotClasses} ${extra}` } })({}).root;
}

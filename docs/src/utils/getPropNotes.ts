import { type ApiElement } from "../types/api.types";

/** Returns a note for each prop that works with one element only, for example `minRows`. */
export function getPropNotes(
  elements: ReadonlyArray<ApiElement>,
): ReadonlyMap<string, string> {
  const notes = new Map<string, string>();
  for (const { switchProp, switchValue, onlyProps } of elements) {
    const word = switchValue ? "with" : "without";
    for (const name of onlyProps) {
      notes.set(name, `Only ${word} \`${switchProp}\`.`);
    }
  }
  return notes;
}

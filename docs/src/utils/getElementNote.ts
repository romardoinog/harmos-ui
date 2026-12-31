import { type ApiElement } from "../types/api.types";

/** Says which native element gets the other props of a component, or returns null if it takes none. */
export function getElementNote(
  elements: ReadonlyArray<ApiElement>,
): string | null {
  if (elements.length === 0) return null;
  let name = "native element";
  const conditions: Array<string> = [];
  for (const { tag, switchProp, switchValue } of elements) {
    const tagName = tag === "html" ? "HTML element" : `\`${tag}\` element`;
    if (switchProp == null) name = tagName;
    else {
      const value = switchValue ? "true" : "false or not set";
      conditions.push(
        `If \`${switchProp}\` is ${value}, it is the ${tagName}.`,
      );
    }
  }
  const text = `It also takes every other prop of its ${name}, for example \`id\`, \`aria-label\` and event handlers.`;
  return [text, ...conditions].join(" ");
}

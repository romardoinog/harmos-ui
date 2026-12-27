import { type ApiProp } from "../types/api.types";

/**
 * Returns the members with the given names, in the order of the names. The name of a group stands
 * for all its methods: `"history" → history.undo, history.redo, …`.
 */
export function pickMembers(
  members: ReadonlyArray<ApiProp>,
  names: ReadonlyArray<string>,
): ReadonlyArray<ApiProp> {
  return names.flatMap((name) =>
    members.filter(
      (member) => member.name === name || member.name.startsWith(`${name}.`),
    ),
  );
}

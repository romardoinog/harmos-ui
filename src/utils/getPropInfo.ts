import { DATA_TABLE_DESCRIPTIONS } from "../constants/dataTableDescriptions";
import { PROP_DESCRIPTIONS } from "../constants/propDescriptions";
import { API } from "../generated/api";
import { type ApiProp } from "../types/api.types";

/** What a page says about one prop, option, method or member, beside its type and its default. */
interface PropInfo {
  /** The name, with a `?` after an optional member of a type. */
  label: string;
  /** Whether a person must set it. False for a member of a type, whose label has the `?` instead. */
  isRequired: boolean;
  /** The comment of the code, or else a text of the site. It can be empty. */
  description: string;
}

function getDescription(owner: string, { name, description }: ApiProp): string {
  if (description !== "") return description;
  const dataTableText = DATA_TABLE_DESCRIPTIONS[owner]?.[name] ?? null;
  const ownText = dataTableText ?? PROP_DESCRIPTIONS[`${owner}.${name}`];
  if (ownText != null) return ownText;
  // The shared texts are about props. `children` of a component is not `children` of a row node.
  const isComponent = API.components[owner] != null;
  return isComponent ? (PROP_DESCRIPTIONS[name] ?? "") : "";
}

/** Returns the texts of one name of `owner`, which is a component or a type. */
export function getPropInfo(owner: string, prop: ApiProp): PropInfo {
  const { name, isRequired } = prop;
  // A person sets a prop or a column option. In every other type, `?` marks an optional member.
  const isSetting =
    API.components[owner] != null || owner === "DataTableColumn";
  return {
    label: isSetting || isRequired ? name : `${name}?`,
    isRequired: isSetting && isRequired,
    description: getDescription(owner, prop),
  };
}

import { type DataTableInitialState } from "../../types/state";

/** Returns the keys whose value differs. The state is safe as JSON, so its text is compared. */
function pickChanges<Part extends object>(
  value: Part,
  defaults: Part,
): Partial<Part> {
  const changes: Partial<Part> = {};
  for (const key in value) {
    if (JSON.stringify(value[key]) !== JSON.stringify(defaults[key])) {
      changes[key] = value[key];
    }
  }
  return changes;
}

/** Returns the part of an exported state that differs from the defaults of the table. */
export default function getStateChanges(
  state: Required<DataTableInitialState>,
  defaults: Required<DataTableInitialState>,
): DataTableInitialState {
  const changes = pickChanges(state, defaults);
  // These keys hold several settings, and only the changed ones belong to the result.
  if (changes.columns != null) {
    changes.columns = pickChanges(state.columns, defaults.columns);
  }
  if (changes.pagination != null) {
    changes.pagination = pickChanges(state.pagination, defaults.pagination);
  }
  if (changes.pivoting != null) {
    changes.pivoting = pickChanges(state.pivoting, defaults.pivoting);
  }
  return changes;
}

import { type DataTableProps } from "../types/props";
import { type TableSelectors } from "./table";

/** What one feature adds to a table. `createTable` joins the parts. */
export interface FeaturePart<
  Api extends object,
  SelectorName extends keyof TableSelectors = never,
> {
  /** The public methods of the feature. */
  api: Api;
  /** The derived data that the feature owns. */
  selectors: Pick<TableSelectors, SelectorName>;
  /** Runs after each new set of props, for example to take over new rows. */
  onPropsChange?: (previous: DataTableProps) => void;
  /** Runs when the table appears. Returns the clean-up, for example of a timer. */
  start?: () => () => void;
}

import { useLayoutEffect, useRef } from "react";
import createTheme from "@romardoinog/harmos-ui/createTheme";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import ThemeProvider from "@romardoinog/harmos-ui/theme";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type FilterOperator } from "../../features/filtering/types";
import { type Density } from "../../features/row-layout/types";
import { type ColumnState } from "../../types/column";
import FilterValueField from "../panels/filter-inputs/FilterValueField";
import useLabels from "../shell/use-labels";
import FilterOperatorMenu from "./FilterOperatorMenu";
import { type HeaderFilter } from "./use-header-filter";

import { CloseIcon } from "@romardoinog/harmos-ui/icons";

/** Finds the part of a header filter that takes the value. */
export const FILTER_FIELD = "input, textarea, select, [role=combobox]";

/** Finds each part of a header filter that a person can use. */
export const FILTER_CONTROL = `${FILTER_FIELD}, button, a[href]`;

/**
 * One frame around the operator, the field and the clear button, so a narrow column fits them. The
 * buttons touch its line, so their corners are smaller by the width of the line. It sets a weight,
 * because its text would take `--label-weight` from the titles, and a heavy date does not fit.
 */
const FRAME =
  "group/filter @container relative flex min-w-0 flex-auto items-stretch self-stretch overflow-hidden rounded-(--filter-corner) border border-field bg-field-fill font-medium text-ink shadow-(--control-shadow) outline-(--focus-color,var(--color-accent)) [--inner-corner:calc(var(--filter-corner)-var(--default-border-width)*var(--corner-scale,1))] focus-within:border-accent focus-within:outline-(length:--field-focus-width) has-data-invalid:border-stop has-data-invalid:outline-stop";

/** The corner of the frame. A row of another density gives it another height. */
const CORNERS = {
  compact: "[--filter-corner:var(--radius-lg)]",
  standard: "[--filter-corner:var(--radius-xl)]",
  comfortable: "[--filter-corner:var(--radius-2xl)]",
} as const satisfies Record<Density, string>;

/** In a narrow column, it covers the end of the value only while a person uses the filter. */
const CLEAR_BUTTON =
  "h-auto w-6 shrink-0 rounded-(--inner-corner) bg-field-fill text-muted focus-visible:-outline-offset-(--focus-width) pointer-coarse:min-h-0 pointer-coarse:min-w-8 @max-[9rem]:absolute @max-[9rem]:inset-y-0 @max-[9rem]:end-0 @max-[9rem]:opacity-0 @max-[9rem]:group-focus-within/filter:opacity-100 @max-[9rem]:pointer-fine:group-hover/filter:opacity-100";

const FIELD_CLASSES = {
  root: "flex-auto",
  // The icon of a button beside the field stands 4px inside of it. With 2px here, the gap to the
  // text is the 6px of a small field. A card has more room and sets `--field-inset`.
  box: "min-h-0 flex-auto rounded-none border-0 bg-transparent ps-[var(--field-inset,0.5rem)] pe-[var(--field-inset,0.25rem)] shadow-none focus-within:outline-0 focus-visible:outline-0 in-[button~div]:ps-0.5 @min-[9rem]:in-[div:has(+button)]:pe-0.5 pointer-coarse:min-h-0",
  // Without the small arrows of the browser, the keys still change a number. The date needs the
  // room of the calendar button in a narrow column and on a touch screen. The space key and a tap
  // on the date open the calendar too.
  input:
    "py-0 [input&]:self-stretch [appearance:textfield] [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:size-4 [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-datetime-edit]:p-0 pointer-coarse:[&::-webkit-calendar-picker-indicator]:hidden @max-[9rem]:[&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-inner-spin-button]:appearance-none",
};

/** The fields have no frame of their own here. */
const FIELD_THEME = createTheme({
  components: {
    TextField: { classes: FIELD_CLASSES },
    NumberField: { classes: FIELD_CLASSES },
    Select: { classes: FIELD_CLASSES },
    Autocomplete: { classes: FIELD_CLASSES },
    // In a narrow column, the text of a value matters more. The Backspace key removes it too.
    Chip: {
      classes: {
        root: "h-5 rounded-md",
        label: "rounded-md px-1",
        delete: "me-0.75 size-4 rounded-sm @max-[12rem]:hidden",
      },
    },
  },
});

/** Takes every control out of the Tab order, because the cell around them is the tab stop. */
function useNoTabStops() {
  const ref = useRef<HTMLDivElement | null>(null);
  // The field can add a control at each render, for example one per chosen value.
  useLayoutEffect(() => {
    const controls =
      ref.current?.querySelectorAll<HTMLElement>(FILTER_CONTROL) ?? [];
    for (const control of controls) control.tabIndex = -1;
  });
  return ref;
}

interface HeaderFilterControlsProps {
  column: ColumnState;
  operator: FilterOperator;
  filter: HeaderFilter;
  isMenuOpen: boolean;
  onMenuChange: (isOpen: boolean) => void;
}

/** The operator, the field and the clear button of one column. */
export default function HeaderFilterControls({
  column: { field, headerName },
  operator,
  filter,
  isMenuOpen,
  onMenuChange,
}: HeaderFilterControlsProps) {
  const labels = useLabels();
  const ref = useNoTabStops();
  // On a card, the frame is as high as in a comfortable row.
  const height = useTableValue((table) =>
    showsCards(table) ? "comfortable" : table.api.getDensity(),
  );

  function clear() {
    // The button goes away with the rule, and the focus must not go with it.
    const frame = ref.current;
    const target = frame?.querySelector<HTMLElement>(FILTER_FIELD);
    (target ?? frame?.parentElement)?.focus();
    filter.clear();
  }

  return (
    <div ref={ref} className={`${FRAME} ${CORNERS[height]}`}>
      {filter.operators.length > 1 ? (
        <FilterOperatorMenu
          title={headerName}
          operators={filter.operators}
          chosen={operator}
          isOpen={isMenuOpen}
          onOpenChange={onMenuChange}
          onPick={filter.pickOperator}
        />
      ) : null}
      <div className="flex min-w-0 flex-auto *:flex-auto">
        <ThemeProvider theme={FIELD_THEME}>
          <FilterValueField
            field={field}
            operator={operator}
            item={filter.item}
            label={labels.headerFilter(headerName)}
            onChange={filter.change}
            isHeaderFilter
          />
        </ThemeProvider>
      </div>
      {filter.isActive ? (
        <IconButton
          aria-label={labels.clearHeaderFilter(headerName)}
          tabIndex={-1}
          size="small"
          className={CLEAR_BUTTON}
          onClick={clear}
        >
          <CloseIcon />
        </IconButton>
      ) : null}
    </div>
  );
}

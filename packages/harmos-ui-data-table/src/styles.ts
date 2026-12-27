import createStyles from "@romardoinog/harmos-ui/createStyles";

/**
 * The sides of a pinned cell or title. A line stands where the pinned columns meet the ones that
 * scroll behind them. `cover` reaches out of the cell, because some zoom levels leave a hair between
 * two pinned cells and at the edge of the table, and the cells behind would show there. A variable
 * with the value 1 turns a part on. A shadow takes no space, so no text moves.
 */
const PINNED_SIDES = [
  "data-pinned:[box-shadow:inset_calc(var(--flow)*-1*var(--line-end,0))_0_0_var(--color-line),inset_calc(var(--flow)*var(--line-start,0))_0_0_var(--color-line),calc(var(--flow)*var(--cover-end,0))_0_0_var(--row-bg),calc(var(--flow)*-1*var(--cover-start,0))_0_0_var(--row-bg)]",
  "data-[pinned=start]:not-[[data-pinned=start]+*]:[--cover-start:1]",
  "data-[pinned=start]:has-[+[data-pinned=start]]:[--cover-end:1]",
  "data-[pinned=start]:not-has-[+[data-pinned=start]]:[--line-end:1]",
  "data-[pinned=end]:[--cover-end:1]",
  "data-[pinned=end]:not-[[data-pinned=end]+*]:[--line-start:1]",
].join(" ");

/**
 * The corners of the cells that stand in a corner of the frame. The frame cuts there, so a square
 * focus ring would lose its corner. `TableLayout` and `GridView` set the variables.
 */
const TOP_CORNERS =
  "[[aria-rowindex='1']>&]:first:rounded-ss-(--top-corner) [[aria-rowindex='1']>&]:last:rounded-se-[min(var(--end-corner),var(--top-corner))]";
const BOTTOM_CORNERS =
  "[[data-last]:last-child>&]:first:rounded-es-(--bottom-corner) [[data-last]:last-child>&]:last:rounded-ee-[min(var(--end-corner),var(--bottom-corner))]";

/**
 * The space at the two sides of the toolbar, the rows and the footer. It is larger than between the
 * cells, so the texts and the hover backgrounds stay clear of the round corners of the frame.
 */
const EDGE_PADDING = "[--edge-padding:1.125rem]";

/**
 * How far an icon button at a side of the toolbar or the footer reaches into the edge padding. Its
 * hover background then stands 12px from the frame at both sides, or 6px on a touch screen, where
 * the button is larger.
 */
const EDGE_SHIFT =
  "[--edge-shift:--spacing(1.5)] pointer-coarse:[--edge-shift:--spacing(3)]";

/**
 * The space at the start and the end inside a cell. The first and the last cell of a row have more at
 * their outer side only, so their lines reach the frame and their columns stay in line with the group
 * titles. A control stands in the middle of its cell, so it moves by half of the added space.
 */
const CELL_SIDES =
  "[--cell-start:var(--cell-padding)] [--cell-end:var(--cell-padding)] not-data-control:first:[--cell-start:var(--edge-padding)] not-data-control:last:[--cell-end:var(--edge-padding)] data-control:first:ps-[calc((var(--edge-padding)-var(--cell-padding))*2)] data-control:last:pe-[calc((var(--edge-padding)-var(--cell-padding))*2)]";

/**
 * A title in a narrow column, which `ColumnHeader` marks with `data-narrow`, has 12px at each side
 * where its text does not line up with the values, but not at the edge of the table. It has no idle
 * sort arrow, which `ColumnTitle` reads from `--idle-arrow`. The automatic width can end above the
 * limit, so a title keeps its full space while `measureElements` has `--has-menu` in its `style`.
 */
const NARROW_TITLE =
  "not-[[style*=--has-menu]]:has-[>[data-narrow]]:[--idle-arrow:none] not-[[style*=--has-menu]]:has-[>[data-narrow]]:not-data-[align=start]:not-first:[--cell-start:min(var(--cell-padding),--spacing(3))] not-[[style*=--has-menu]]:has-[>[data-narrow]]:not-data-[align=end]:not-last:[--cell-end:min(var(--cell-padding),--spacing(3))]";

/**
 * The added space of a last row with an automatic height, if no footer stands below it. The cells
 * give the row its height, so they add 2px above and 2px below to the padding that `density` sets. A
 * row with a fixed height gets the 4px in its height, and `items-center` centres the content in it.
 */
const END_SPACE =
  "[[data-auto][data-end-space]>&]:py-[calc(var(--auto-padding)+--spacing(0.5))]";

/** The first column pinned at the end has a line at its start, so the cell before it has none. */
const VERTICAL_LINES =
  "not-data-pinned:not-last:not-has-[+[data-pinned=end]]:[box-shadow:inset_calc(var(--flow)*-1)_0_0_var(--color-line)] data-pinned:not-last:[--line-end:1]";

/**
 * Takes the line and the colour of a row to the end of the table if its columns are narrower. Only
 * the titles set `--head-line`, so a row of the body keeps the default width.
 */
const FILLER =
  "after:flex-auto after:border-b-[length:var(--head-line,var(--default-border-width))] after:border-line after:bg-(--row-bg)";

/**
 * The fill of every second row, which `GridRow` marks with `data-striped`. Tailwind puts the rule of
 * `data-striped` after the ones of `hover` and `data-selected`, so a stripe that set `--row-bg` would
 * cover them. It sets the fill of a row at rest instead, and every other fill replaces that.
 */
const STRIPES =
  "[--rest-bg:var(--color-card)] data-striped:[--rest-bg:color-mix(in_srgb,var(--color-ink)_2%,var(--color-card))] [--row-bg:var(--rest-bg)]";

/**
 * The width of the line under a row of titles. The last row has 2px, which sets the titles apart
 * from the rows. The line lies inside the height of the row, so no height changes.
 */
const HEAD_LINE =
  "[--head-line:var(--default-border-width)] [&>:last-child]:[--head-line:2px]";

/** The focus ring of a title. It stands inside, because the titles beside it cover what is outside. */
const FOCUS_RING =
  "outline-(--focus-color,var(--color-accent)) focus:outline-(length:--focus-width) focus:-outline-offset-(--focus-width)";

/**
 * Whether a title shows its menu button, as 1 or 0. A click leaves the focus in the title, so only
 * `focus-visible` counts. The button also stays while its menu is open. The line of
 * `ColumnResizeHandle` reads the same value, so a title without a button sets it too.
 */
const HAS_MENU =
  "[--has-menu:0] hover:[--has-menu:1] focus-visible:[--has-menu:1] has-focus-visible:[--has-menu:1] has-aria-expanded:[--has-menu:1]";

/**
 * The focus ring of a cell. The keys always show it, because a person must see where they are. A
 * click shows it only on a cell with `data-click-ring`, which a person can edit or select. The browser
 * also counts some clicks as `:focus-visible`, so `data-pressed` takes the ring away again.
 */
const CELL_FOCUS_RING =
  "outline-(--focus-color,var(--color-accent)) focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) data-click-ring:focus:outline-(length:--focus-width) data-click-ring:focus:-outline-offset-(--focus-width) data-pressed:not-data-click-ring:outline-none!";

/**
 * The look of a `DataTable`. The variant `layout` has the classes of a table, and the ones of the
 * cards for a phone. The engine picks the layout, so the heights and the look always agree.
 */
export const DATA_TABLE_STYLES = createStyles({
  slots: {
    // The place of the tooltip for a cut-off text counts from here.
    root: "@container relative flex w-full min-w-0 flex-col text-ink",
    // The copy of the toolbar in a print has no buttons, so it needs no line and no space.
    toolbar:
      "flex flex-wrap items-center gap-2 border-b border-line px-(--edge-padding) py-3 empty:hidden print:border-0 print:p-0",
    frame:
      // `hidden` would make a scroll container, and `sticky` would then ignore the scroll of the page.
      `relative flex min-h-0 min-w-0 flex-auto flex-col overflow-clip rounded-3xl border border-edge bg-card shadow-(--card-shadow) card-filter [--frame-corner:calc(var(--radius-3xl)-var(--default-border-width)*var(--corner-scale,1))] ${EDGE_PADDING} ${EDGE_SHIFT}`,
    // `isolate` keeps the layers of the pinned parts under the menus of the page. `--flow` is the
    // width of a line towards the end of a text, for the shadows at the sides of a cell.
    table:
      "relative isolate text-sm [--flow:var(--default-border-width)] rtl:[--flow:calc(var(--default-border-width)*-1)]",
    head: "bg-card text-muted",
    headRow: "bg-card",
    headCell: `text-sm font-bold whitespace-nowrap ${FOCUS_RING}`,
    body: "relative",
    // The colours are opaque mixes, because a pinned cell takes them and covers other cells.
    row: "group/row data-clickable:cursor-pointer data-pinned:[--row-bg:color-mix(in_srgb,var(--color-ink)_4%,var(--color-card))] data-[type=footer]:font-(weight:--label-weight) data-[type=footer]:[--row-bg:color-mix(in_srgb,var(--color-ink)_4%,var(--color-card))]",
    cell: CELL_FOCUS_RING,
    // Only a card has it. The largest width leaves room for the value, and a long word breaks inside.
    cellLabel:
      "max-w-3/5 shrink-0 text-start text-xs font-normal text-muted wrap-anywhere",
    detailPanel: "overflow-auto border-b border-line bg-card",
    empty: "grid min-h-40 place-items-center p-6 text-sm text-muted",
    footer:
      "border-t border-line px-(--edge-padding) py-1.5 empty:hidden print:border-0 print:p-0",
  },
  variants: {
    layout: {
      table: {
        table: "min-w-full",
        // The shadow covers the hair of the rows that some zoom levels show above the titles.
        head: `${HEAD_LINE} sticky top-0 z-3 [box-shadow:0_-1px_0_var(--color-card)]`,
        headRow: "flex min-w-full [--row-bg:var(--color-card)]",
        // `isolate` keeps the resize handle of a title under the pinned titles.
        headCell: `${PINNED_SIDES} ${CELL_SIDES} ${NARROW_TITLE} ${TOP_CORNERS} ${HAS_MENU} relative isolate flex min-w-0 shrink-0 items-center gap-1 overflow-hidden border-b-(length:--head-line) border-line bg-card px-[var(--cell-start)_var(--cell-end)] data-pinned:sticky data-pinned:z-1 data-control:justify-center data-control:px-0 data-[align=center]:justify-center data-[align=end]:justify-end`,
        // The cells have the background and the line, so a cell over several rows stays visible
        // where the rows below it leave a gap.
        row: "flex min-w-full [--row-bg:var(--color-card)] hover:[--row-bg:color-mix(in_srgb,var(--color-ink)_6%,var(--color-card))] data-selected:[--row-bg:color-mix(in_srgb,var(--color-accent)_14%,var(--color-card))]",
        // In the list view, the first row has no titles above it.
        cell: `${PINNED_SIDES} ${CELL_SIDES} ${TOP_CORNERS} ${BOTTOM_CORNERS} ${END_SPACE} relative flex min-w-0 shrink-0 items-center overflow-hidden border-b border-line bg-(--row-bg) px-[var(--cell-start)_var(--cell-end)] group-data-last/row:border-b-0 data-edit:p-0 data-pinned:sticky data-pinned:z-1 data-control:justify-center data-control:px-0 data-[align=center]:justify-center data-[align=end]:justify-end`,
      },
      cards: {
        table: "w-full",
        // Not on `headRow`, because the ends of that line fade out.
        head: "border-b border-line",
        headRow:
          "flex items-center gap-x-4 px-(--edge-padding) py-1 data-top-space:py-1.5",
        // The short line shows where one title ends, because its marks stand beside its text.
        headCell:
          "relative flex min-h-10 shrink-0 items-center gap-1 after:absolute after:-end-2 after:h-4 after:w-px after:bg-line last:after:hidden data-control:after:hidden",
        // The first grid column holds the controls of the row, and it is empty without one. `dense`
        // puts the fields beside the controls. A pinned row has no checkbox, but keeps its width, so
        // the labels of all cards start at one line.
        row: "grid grid-flow-row-dense grid-cols-[auto_minmax(0,1fr)] border-b border-line bg-(--row-bg) px-(--edge-padding) py-3 data-end-space:py-3.5 [--row-bg:var(--color-card)] hover:[--row-bg:color-mix(in_srgb,var(--color-ink)_6%,var(--color-card))] data-last:border-b-0 data-selected:[--row-bg:color-mix(in_srgb,var(--color-accent)_14%,var(--color-card))]",
        // The margin gives the outline of the focus some room beside the text. A control stands in
        // the middle of the line of its field, which gets the 40 pixels that a finger needs.
        cell: "col-start-2 -mx-2 flex min-w-0 items-center justify-between gap-4 px-2 text-end data-control:col-start-1 data-control:ms-0 data-control:me-3 data-control:h-10 data-control:min-w-4 data-control:justify-center data-control:self-center data-control:px-0",
      },
    },
    // The cards and the list view have no columns, so `ShellProvider` turns these off for them.
    hasFiller: {
      true: { row: `${FILLER} data-last:after:border-b-0`, headRow: FILLER },
    },
    hasCellLines: { true: { cell: VERTICAL_LINES } },
    hasColumnLines: { true: { headCell: VERTICAL_LINES } },
    hasStripes: { true: { row: STRIPES } },
    density: {
      compact: {
        // `--frame-corner` is the inner corner of the border, so it follows the smaller radius.
        frame:
          "rounded-2xl [--frame-corner:calc(var(--radius-2xl)-var(--default-border-width)*var(--corner-scale,1))]",
        cell: "[--auto-padding:--spacing(1)] group-data-auto/row:py-(--auto-padding)",
      },
      standard: {
        cell: "[--auto-padding:--spacing(2)] group-data-auto/row:py-(--auto-padding)",
      },
      comfortable: {
        cell: "[--auto-padding:--spacing(3)] group-data-auto/row:py-(--auto-padding)",
      },
    },
  },
});

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Chip from "@romardoinog/harmos-ui/Chip";
import Popover from "@romardoinog/harmos-ui/Popover";

import { useTableValue } from "../../core/table-context";
import { createResizeObserver } from "../../core/utils/observe-resize";
import showsCards from "../../core/utils/shows-cards";
import selectRowSizes from "../../features/row-layout/utils/select-row-sizes";
import { type CellParams } from "../../types/column";
import { JUSTIFY } from "../shell/align-classes";
import { HAS_LAYOUT } from "../shell/has-layout";
import useLabels from "../shell/use-labels";
import CellButton from "./CellButton";

/** The room between two chips, in pixels. It equals the class `gap-1`. */
const GAP = 4;
/** The width of the button with the number of the other values, in pixels. */
const MORE_BUTTON_WIDTH = 32;
/** The least width of a chip that cuts its text, in pixels. */
const MIN_CHIP_WIDTH = 48;
/** A smaller difference between two widths comes from the rounding of the browser, in pixels. */
const SMALLEST_CHANGE = 0.5;
/** Breaks a long value over several lines where the chips have the room for it. */
const WHOLE_CHIP =
  "h-auto min-h-6 py-0.5 **:text-start **:wrap-anywhere **:whitespace-normal";

/** Returns the text of each value: the label of its option, or the value itself. */
function getChipTexts(
  { id, row, field, colDef }: CellParams,
  values: ReadonlyArray<unknown>,
): ReadonlyArray<string> {
  const { valueOptions = [] } = colDef;
  const options =
    typeof valueOptions === "function"
      ? valueOptions({ id, row, field })
      : valueOptions;
  const labels = new Map<unknown, string>();
  for (const option of options) {
    if (typeof option === "object") labels.set(option.value, option.label);
  }
  // Each text is also the key of its chip, so an equal one shows once.
  const texts = new Set<string>();
  for (const value of values) texts.add(labels.get(value) ?? String(value));
  return [...texts];
}

/** Returns how many chips stand in a width, beside the button for the others. */
function countFittingChips(widths: ReadonlyArray<number>, available: number) {
  const room = available - GAP - MORE_BUTTON_WIDTH;
  let total = -GAP;
  let count = 0;
  for (const width of widths) {
    total += width + GAP;
    if (total <= room) count++;
  }
  if (total <= available || widths.length === 1) return widths.length;
  // The first chip cuts a long text. Without the room for a few letters, only the button shows.
  return count === 0 && room >= MIN_CHIP_WIDTH ? 1 : count;
}

interface ChipLineProps {
  texts: ReadonlyArray<string>;
  params: CellParams;
}

/** The button for the chips without room. It opens all the values. */
function HiddenChips({
  count,
  texts,
  params,
}: ChipLineProps & { count: number }) {
  const { moreValues, showAllValues } = useLabels();
  const text = moreValues(count);
  return (
    <Popover
      aria-label={params.colDef.headerName}
      trigger={
        <CellButton
          aria-label={`${text} ${showAllValues}`}
          tabIndex={params.tabIndex}
          className="text-xs font-(weight:--label-weight)"
        >
          {/* Right-to-left text around it would turn "+2" into "2+". */}
          <bdi>{text}</bdi>
        </CellButton>
      }
    >
      <div className="flex max-w-72 flex-wrap gap-1.5">
        {texts.map((value) => (
          <Chip key={value} label={value} size="small" className={WHOLE_CHIP} />
        ))}
      </div>
    </Popover>
  );
}

function getWidth(element: Element): number {
  return element.getBoundingClientRect().width;
}

/**
 * Counts the chips that fit into the element of the returned `ref`. The count is null while every
 * chip must be in the page, because only then can each one be measured.
 */
function useShownCount(columnWidth: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const widthsRef = useRef<ReadonlyArray<number> | null>(null);
  const [shownCount, setShownCount] = useState<number | null>(null);
  const isCounted = shownCount != null;
  const hasChip = shownCount !== 0;

  const count = useEffectEvent(() => {
    const element = ref.current;
    // A cell in a hidden tab has no width yet.
    if (!HAS_LAYOUT || element == null || element.clientWidth === 0) return;
    widthsRef.current ??= Array.from(element.children, getWidth);
    setShownCount(countFittingChips(widthsRef.current, element.clientWidth));
  });

  const countAgain = useEffectEvent(() => {
    const element = ref.current;
    // A cell that is hidden for a while keeps its count.
    if (element == null || element.clientWidth === 0) return;
    const [oldWidth = 0] = widthsRef.current ?? [];
    const chip = element.firstElementChild;
    // All chips have one look, so the first one tells for all of them. A chip alone cuts its text,
    // and its width then says nothing about its look.
    const isWhole = chip != null && shownCount != null && shownCount > 1;
    if (!isWhole || Math.abs(getWidth(chip) - oldWidth) < SMALLEST_CHANGE) {
      count();
      return;
    }
    widthsRef.current = null;
    setShownCount(null);
  });

  // Before the paint, so a column that a person resizes never shows a cut chip.
  useLayoutEffect(() => {
    count();
  }, [columnWidth, isCounted]);

  // The padding of the cell and the weight of the text can change without a new column width.
  useEffect(() => {
    const element = ref.current;
    if (!HAS_LAYOUT || element == null) return;
    const observer = createResizeObserver(() => countAgain());
    observer.observe(element);
    const chip = element.firstElementChild;
    if (hasChip && chip != null) observer.observe(chip);
    return () => observer.disconnect();
  }, [hasChip]);

  return { ref, shownCount };
}

/** The chips on one line. The ones that do not fit stand behind a button with their number. */
function ChipLine({ texts, params }: ChipLineProps) {
  const { colDef } = params;
  const { ref, shownCount } = useShownCount(colDef.computedWidth);

  const shownTexts = texts.slice(0, shownCount ?? texts.length);
  const hiddenCount = texts.length - shownTexts.length;
  const isAlone = shownCount === 1;
  return (
    <div
      ref={ref}
      className={`flex min-w-0 flex-auto items-center gap-1 overflow-hidden ${JUSTIFY[colDef.align]}`}
    >
      {shownTexts.map((text) => (
        <Chip
          key={text}
          label={text}
          size="small"
          className={isAlone ? "min-w-0" : "max-w-none shrink-0"}
        />
      ))}
      {hiddenCount > 0 ? (
        <HiddenChips count={hiddenCount} texts={texts} params={params} />
      ) : null}
    </div>
  );
}

/** The values of a `multiSelect` cell as chips. A card shows all of them on several lines. */
export default function ChipsCell({
  params,
  values,
}: {
  params: CellParams;
  values: ReadonlyArray<unknown>;
}) {
  const texts = useMemo(() => getChipTexts(params, values), [params, values]);
  const canWrap = useTableValue(
    (table) =>
      showsCards(table) || selectRowSizes(table).autoIds.has(params.id),
  );
  if (!canWrap) {
    // The key measures the chips of other values again.
    return <ChipLine key={texts.join()} texts={texts} params={params} />;
  }
  return (
    <div
      className={`flex min-w-0 flex-auto flex-wrap gap-1 ${JUSTIFY[params.colDef.align]}`}
    >
      {texts.map((text) => (
        <Chip key={text} label={text} size="small" className={WHOLE_CHIP} />
      ))}
    </div>
  );
}

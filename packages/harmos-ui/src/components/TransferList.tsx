import { type ComponentProps, useMemo, useState } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import Button from "./Button";
import Checkbox from "./Checkbox";
import { FormControlLabel } from "./FormControl";
import { type SelectOption } from "./Select";

const styles = createStyles({
  slots: {
    // The lists stand below each other on a phone and beside each other from `sm` up.
    root: "grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center",
    list: "flex h-64 min-w-0 flex-col overflow-y-auto rounded-3xl border border-edge bg-card p-4",
    title: "mb-2 text-sm font-semibold",
    actions: "flex justify-center gap-2 sm:flex-col",
  },
});

/** The props of `TransferList`. */
export interface TransferListProps
  extends Styled<
    Omit<ComponentProps<"div">, "onChange" | "children">,
    "root" | "list" | "title" | "actions"
  > {
  /** Every item of both lists, in display order. */
  options: ReadonlyArray<SelectOption<string>>;
  /** The values in the second list. */
  value: ReadonlyArray<string>;
  /** The title of the first list. */
  sourceLabel?: string;
  /** The title of the second list. */
  targetLabel?: string;
  /** The text of the button that moves the ticked items to the second list. */
  addLabel?: string;
  /** The text of the button that moves the ticked items back. */
  removeLabel?: string;
  /** Receives the new values of the second list. */
  onChange: (value: ReadonlyArray<string>) => void;
}

/** Two lists where a person ticks items and moves them from one to the other. */
export default function TransferList(inProps: TransferListProps) {
  const {
    options,
    value,
    sourceLabel = "Available",
    targetLabel = "Chosen",
    addLabel = "Add",
    removeLabel = "Remove",
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("TransferList", inProps);
  const slot = useSlotClasses(
    "TransferList",
    styles,
    { className, classes },
    {},
  );
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const { source, target, canAdd, canRemove } = useMemo(
    () => splitOptions(options, value, ticked),
    [options, value, ticked],
  );

  function toggle(item: string) {
    const next = new Set(ticked);
    if (!next.delete(item)) next.add(item);
    setTicked(next);
  }

  function move(isAdding: boolean) {
    const from = isAdding ? source : target;
    const moved = new Set<string>();
    for (const option of from) {
      if (isMovable(option, ticked)) moved.add(option.value);
    }
    const kept = value.filter((item) => !moved.has(item));
    onChange(isAdding ? [...kept, ...moved] : kept);
    setTicked(new Set());
  }

  const list = { slot, ticked, onToggle: toggle };

  return (
    <div {...props} className={slot.root}>
      <TransferListColumn {...list} title={sourceLabel} items={source} />
      <TransferListActions
        className={slot.actions}
        addLabel={addLabel}
        removeLabel={removeLabel}
        canAdd={canAdd}
        canRemove={canRemove}
        onMove={move}
      />
      <TransferListColumn {...list} title={targetLabel} items={target} />
    </div>
  );
}

/** One list of `TransferList`, with a checkbox for each item. */
function TransferListColumn({
  title,
  items,
  slot,
  ticked,
  onToggle,
}: {
  title: string;
  items: ReadonlyArray<SelectOption<string>>;
  slot: Readonly<Record<"list" | "title", string>>;
  ticked: ReadonlySet<string>;
  onToggle: (item: string) => void;
}) {
  return (
    <fieldset className={slot.list}>
      <legend className="contents">
        <span className={slot.title}>{title}</span>
      </legend>
      {items.map((option) => (
        <FormControlLabel
          key={option.value}
          label={option.label}
          control={
            <Checkbox
              checked={ticked.has(option.value)}
              disabled={option.disabled}
              onChange={() => onToggle(option.value)}
            />
          }
        />
      ))}
    </fieldset>
  );
}

/**
 * The two buttons of `TransferList` that move the ticked items. A move leaves nothing ticked, so
 * the pressed button becomes disabled. `focusableWhenDisabled` keeps the focus on it.
 */
function TransferListActions({
  className,
  addLabel,
  removeLabel,
  canAdd,
  canRemove,
  onMove,
}: {
  className: string;
  addLabel: string;
  removeLabel: string;
  canAdd: boolean;
  canRemove: boolean;
  onMove: (isAdding: boolean) => void;
}) {
  return (
    <div className={className}>
      <Button
        variant="outlined"
        size="small"
        disabled={!canAdd}
        focusableWhenDisabled
        onClick={() => onMove(true)}
      >
        {addLabel}
      </Button>
      <Button
        variant="outlined"
        size="small"
        disabled={!canRemove}
        focusableWhenDisabled
        onClick={() => onMove(false)}
      >
        {removeLabel}
      </Button>
    </div>
  );
}

/** Says whether a move takes the option. The app can disable an option after a person ticks it. */
function isMovable(option: SelectOption<string>, ticked: ReadonlySet<string>) {
  return ticked.has(option.value) && option.disabled !== true;
}

/** Puts each option in its list, and says whether each list has a ticked item that can move. */
function splitOptions(
  options: ReadonlyArray<SelectOption<string>>,
  value: ReadonlyArray<string>,
  ticked: ReadonlySet<string>,
) {
  const chosen = new Set(value);
  const source: Array<SelectOption<string>> = [];
  const target: Array<SelectOption<string>> = [];
  let canAdd = false;
  let canRemove = false;
  for (const option of options) {
    const canMove = isMovable(option, ticked);
    if (chosen.has(option.value)) {
      target.push(option);
      canRemove ||= canMove;
    } else {
      source.push(option);
      canAdd ||= canMove;
    }
  }
  return { source, target, canAdd, canRemove };
}

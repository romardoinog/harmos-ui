import { type ReactNode, useRef } from "react";
import { Slider as BaseSlider } from "@base-ui/react/slider";

import useFormValue from "../hooks/useFormValue";
import useSharedRef from "../hooks/useSharedRef";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: {
    root: "flex w-full flex-col gap-1 data-disabled:opacity-50",
    label: "text-sm font-(weight:--label-weight)",
    value: "text-sm text-muted tabular-nums",
    // The area that reacts to a press is 32px high with a mouse and 44px where a finger points.
    // The visible track is thin and stands in its middle.
    control:
      "relative flex h-8 w-full touch-none items-center select-none pointer-coarse:h-11",
    track: "w-full rounded-xs bg-ink/12",
    indicator: "rounded-xs bg-(--tone)",
    thumb:
      "circle size-(--thumb) bg-(--tone) ring-3 ring-card shadow-sm has-focus-visible:outline-(length:--focus-width) has-focus-visible:outline-offset-3 has-focus-visible:outline-(--focus-color,var(--tone-text))",
    // A mark starts 10px below the middle of the control, so it follows the track at both heights.
    mark: "absolute top-[calc(50%+0.625rem)] -translate-x-1/2 rtl:translate-x-1/2 text-xs whitespace-nowrap text-muted",
  },
  variants: {
    size: {
      small: { root: "[--thumb:--spacing(3.5)]", track: "h-1" },
      medium: { root: "[--thumb:--spacing(5)]", track: "h-1.5" },
    },
    // The marks are absolute, so they take no room. They reach 10px below the control of 32px and
    // 4px below the one of 44px. The margin is as high as that reach, so the slider ends where its
    // marks end, and the next element starts below them.
    hasMarks: { true: { control: "mb-2.5 pointer-coarse:mb-1" } },
  },
});

type SliderValue = number | ReadonlyArray<number>;

/** Any number, also if TypeScript reads `value={40}` as exactly 40. */
type ChangedValue<Value> = Value extends number ? number : Value;

/** The props of `Slider`. */
export interface SliderProps<Value extends SliderValue = SliderValue>
  extends Styled<
    Omit<
      BaseSlider.Root.Props<Value>,
      | "onValueChange"
      | "onValueCommitted"
      | "onChange"
      | "orientation"
      | "thumbAlignment"
    >,
    | "root"
    | "label"
    | "value"
    | "control"
    | "track"
    | "indicator"
    | "thumb"
    | "mark"
  > {
  label?: ReactNode;
  color?: Color;
  size?: "small" | "medium";
  /** Shows the value beside the label. */
  showValue?: boolean;
  /** Named points below the track. */
  marks?: ReadonlyArray<{ value: number; label: string }>;
  /** The name of each thumb for a screen reader, for example "Lowest rent" and "Highest rent". */
  getAriaLabel?: (index: number) => string;
  /** Receives the event and the value while the thumb moves. */
  onChange?: (event: Event, value: ChangedValue<Value>) => void;
  /** Receives the event and the value once the person lets go. */
  onChangeCommitted?: (event: Event, value: ChangedValue<Value>) => void;
}

/** The named points below the track. */
function Marks({
  marks,
  min,
  max,
  className,
}: {
  marks: ReadonlyArray<{ value: number; label: string }>;
  min: number;
  max: number;
  className: string;
}) {
  return marks.map(({ value, label }) => {
    const ratio = (value - min) / (max - min);
    return (
      <span
        key={value}
        aria-hidden="true"
        className={className}
        // The thumb stays inside the track, so its middle never reaches 0% or 100%.
        style={{
          insetInlineStart: `calc(${ratio * 100}% + ${0.5 - ratio} * var(--thumb))`,
        }}
      >
        {label}
      </span>
    );
  });
}

/** The line above the track, with the label and the value. */
function Heading({
  label,
  showValue,
  slot,
}: {
  label: ReactNode;
  showValue: boolean;
  slot: Readonly<Record<"label" | "value", string>>;
}) {
  if (label == null && !showValue) return null;
  return (
    <div className="flex items-baseline justify-between gap-3">
      {label == null ? null : (
        <BaseSlider.Label className={slot.label}>{label}</BaseSlider.Label>
      )}
      {showValue ? <BaseSlider.Value className={slot.value} /> : null}
    </div>
  );
}

/** One thumb for each number of the value. */
function Thumbs({
  count,
  getLabel,
  className,
}: {
  count: number;
  getLabel: ((index: number) => string) | undefined;
  className: string;
}) {
  return Array.from({ length: count }, (_, index) => (
    <BaseSlider.Thumb
      // A thumb is its position, so the index is a stable key.
      key={index}
      index={index}
      getAriaLabel={getLabel}
      className={className}
    />
  ));
}

/** Picks a number from a range. An array as value gives a thumb for each number. */
export default function Slider<Value extends SliderValue = number>(
  inProps: SliderProps<Value>,
) {
  const {
    label = null,
    color = "primary",
    size = "medium",
    showValue = false,
    marks = [],
    getAriaLabel,
    value,
    defaultValue,
    onChange,
    onChangeCommitted,
    className,
    classes,
    ref,
    ...props
  } = useThemeProps("Slider", inProps);
  const state = { color, size, hasMarks: marks.length > 0 };
  const slot = useSlotClasses("Slider", styles, { className, classes }, state);
  const { min = 0, max = 100, "aria-label": ariaLabel } = props;
  // The input is inside the thumb, so the name of the slider goes there too.
  let getThumbLabel = getAriaLabel;
  if (ariaLabel != null) getThumbLabel ??= () => ariaLabel;
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useSharedRef(rootRef, ref);
  const [shown, setShown] = useFormValue<SliderValue>(
    rootRef,
    value,
    defaultValue ?? min,
    props.form,
  );
  return (
    <BaseSlider.Root<SliderValue>
      {...props}
      ref={setRoot}
      thumbAlignment="edge"
      value={shown}
      onValueChange={(next, details) => {
        setShown(next);
        // It has the shape of the value: a number, or an array with one number per thumb.
        onChange?.(details.event, next as ChangedValue<Value>);
      }}
      onValueCommitted={(next, details) =>
        onChangeCommitted?.(details.event, next as ChangedValue<Value>)
      }
      className={slot.root}
    >
      <Heading label={label} showValue={showValue} slot={slot} />
      <BaseSlider.Control className={slot.control}>
        <BaseSlider.Track className={slot.track}>
          <BaseSlider.Indicator className={slot.indicator} />
          <Thumbs
            count={typeof shown === "number" ? 1 : shown.length}
            getLabel={getThumbLabel}
            className={slot.thumb}
          />
        </BaseSlider.Track>
        <Marks marks={marks} min={min} max={max} className={slot.mark} />
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}

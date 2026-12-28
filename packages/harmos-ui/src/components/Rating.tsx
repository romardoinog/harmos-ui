import { type Ref, useRef, useState } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import useFormValue from "../hooks/useFormValue";
import useSharedRef from "../hooks/useSharedRef";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import { StarIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "inline-flex w-fit data-disabled:opacity-50",
    icon: `grid place-items-center rounded-lg p-0.5 text-ink/18 transition-colors data-filled:text-(--tone-text) ${FOCUS_RING}`,
  },
  variants: {
    size: {
      small: { icon: "text-lg" },
      medium: { icon: "text-2xl" },
      large: { icon: "text-3xl" },
    },
    // Each star is a 44px target where a finger points.
    readOnly: { false: { icon: "pointer-coarse:p-2.5" } },
  },
});

/** The props of `Rating`. */
export interface RatingProps
  extends Styled<
    Omit<
      RadioGroup.Props<number>,
      "onValueChange" | "onChange" | "value" | "defaultValue" | "children"
    >,
    "root" | "icon"
  > {
  value?: number | null;
  defaultValue?: number | null;
  /** The number of stars. */
  max?: number;
  color?: Color;
  size?: "small" | "medium" | "large";
  /** The text of a value for a screen reader, for example `4 → "4 of 5 stars"`. */
  getLabelText?: (value: number, max: number) => string;
  /** Receives the event and the new value. */
  onChange?: (event: Event, value: number) => void;
}

function getStarsText(value: number, max: number) {
  return `${value} of ${max} stars`;
}

/** What a `Rating` draws. */
interface ScoreData {
  value: number | null;
  stars: ReadonlyArray<number>;
  label: string;
  slot: Readonly<Record<"root" | "icon", string>>;
}

/** A score that a person can only read. A form still sends it. */
function Score({
  score: { value, stars, label, slot },
  name,
  form,
  disabled,
  style,
  ref,
  required: _required,
  inputRef: _inputRef,
  render: _render,
  ...props
}: RadioGroup.Props<number> & { score: ScoreData }) {
  return (
    <span
      role="img"
      aria-label={label}
      {...props}
      // A `span`, because a score can stand in a paragraph, where a `div` is not valid.
      ref={ref as Ref<HTMLSpanElement>}
      style={typeof style === "function" ? undefined : style}
      className={`relative ${slot.root}`}
    >
      {name == null || value == null ? null : (
        <input
          type="hidden"
          name={name}
          form={form}
          disabled={disabled}
          value={value}
        />
      )}
      {stars.map((star) => (
        <span key={star} className={slot.icon}>
          <StarIcon />
        </span>
      ))}
      {/* The same stars in the tone, cut at the score. */}
      <span
        className="absolute inset-0 flex overflow-hidden"
        style={{ width: `${((value ?? 0) / stars.length) * 100}%` }}
      >
        {stars.map((star) => (
          <span key={star} data-filled="" className={`shrink-0 ${slot.icon}`}>
            <StarIcon />
          </span>
        ))}
      </span>
    </span>
  );
}

/** A score in stars. With `readOnly` it shows a part of a star too, for example 3.5. */
export default function Rating(inProps: RatingProps) {
  const {
    value,
    defaultValue = null,
    max = 5,
    color = "warning",
    size = "medium",
    readOnly = false,
    getLabelText = getStarsText,
    onChange,
    className,
    classes,
    ref,
    ...props
  } = useThemeProps("Rating", inProps);
  const overrides = { className, classes };
  const state = { color, size, readOnly };
  const slot = useSlotClasses("Rating", styles, overrides, state);
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useSharedRef(rootRef, ref);
  const [chosen, setChosen] = useFormValue(
    rootRef,
    value,
    defaultValue,
    props.form,
  );
  const stars = Array.from({ length: max }, (_, index) => index + 1);
  const label = getLabelText(chosen ?? 0, max);
  const score = { value: chosen, stars, label, slot };

  if (readOnly) return <Score {...props} ref={setRoot} score={score} />;
  return (
    <StarGroup
      {...props}
      ref={setRoot}
      score={score}
      getLabel={(star) => getLabelText(star, max)}
      onValueChange={(next, details) => {
        if (next == null) return;
        setChosen(next);
        onChange?.(details.event, next);
      }}
    />
  );
}

/** The stars as a set of choices. They show the score below the pointer until it leaves. */
function StarGroup({
  score,
  getLabel,
  onValueChange,
  onPointerLeave,
  ...props
}: Omit<RadioGroup.Props<number | null>, "value" | "className"> & {
  score: ScoreData;
  getLabel: (star: number) => string;
}) {
  const { value, stars, slot } = score;
  const [hovered, setHovered] = useState<number | null>(null);
  const filledTo = hovered ?? value ?? 0;
  return (
    <RadioGroup<number | null>
      {...props}
      value={value}
      onValueChange={(next, details) => {
        // A finger leaves no hover behind, so the stars show the new value from here on.
        setHovered(null);
        onValueChange?.(next, details);
      }}
      onPointerLeave={(event) => {
        setHovered(null);
        onPointerLeave?.(event);
      }}
      className={slot.root}
    >
      {stars.map((star) => (
        <Star
          key={star}
          value={star}
          label={getLabel(star)}
          isFilled={star <= filledTo}
          onHover={props.disabled === true ? undefined : setHovered}
          className={slot.icon}
        />
      ))}
    </RadioGroup>
  );
}

/** One star that a person can choose. */
function Star({
  value,
  label,
  isFilled,
  onHover,
  className,
}: {
  value: number;
  label: string;
  isFilled: boolean;
  onHover: ((value: number) => void) | undefined;
  className: string;
}) {
  return (
    <Radio.Root
      value={value}
      aria-label={label}
      data-filled={isFilled ? "" : undefined}
      onPointerEnter={() => onHover?.(value)}
      className={className}
    >
      <StarIcon />
    </Radio.Root>
  );
}

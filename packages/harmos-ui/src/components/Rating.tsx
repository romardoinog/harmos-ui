import { useState } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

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

/** A score that a person can only read. */
function Score({
  score,
  stars,
  label,
  slot,
}: {
  score: number;
  stars: ReadonlyArray<number>;
  label: string;
  slot: Readonly<Record<"root" | "icon", string>>;
}) {
  return (
    <span role="img" aria-label={label} className={`relative ${slot.root}`}>
      {stars.map((star) => (
        <span key={star} className={slot.icon}>
          <StarIcon />
        </span>
      ))}
      {/* The same stars in the tone, cut at the score. */}
      <span
        className="absolute inset-0 flex overflow-hidden"
        style={{ width: `${(score / stars.length) * 100}%` }}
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
    ...props
  } = useThemeProps("Rating", inProps);
  const slot = useSlotClasses(
    "Rating",
    styles,
    { className, classes },
    { color, size, readOnly },
  );
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [hovered, setHovered] = useState<number | null>(null);
  const chosen = value === undefined ? ownValue : value;
  const stars = Array.from({ length: max }, (_, index) => index + 1);

  if (readOnly) {
    const score = chosen ?? 0;
    const label = getLabelText(score, max);
    return <Score score={score} stars={stars} label={label} slot={slot} />;
  }
  const filledTo = hovered ?? chosen ?? 0;
  return (
    <RadioGroup
      {...props}
      value={chosen}
      onValueChange={(next, details) => {
        if (next == null) return;
        setOwnValue(next);
        onChange?.(details.event, next);
      }}
      onPointerLeave={() => setHovered(null)}
      className={slot.root}
    >
      {stars.map((star) => (
        <Radio.Root
          key={star}
          value={star}
          aria-label={getLabelText(star, max)}
          data-filled={star <= filledTo ? "" : undefined}
          onPointerEnter={() => {
            if (props.disabled !== true) setHovered(star);
          }}
          className={slot.icon}
        >
          <StarIcon />
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

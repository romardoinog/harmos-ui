import { type ComponentProps, type ReactNode } from "react";
import { type Button as BaseButton } from "@base-ui/react/button";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { HEADING, INNER_FOCUS_RING } from "../utils/classes";
import Paper, { type PaperProps } from "./Paper";

const cardStyles = createStyles({
  slots: { root: "flex flex-col overflow-hidden" },
});

/** The props of `Card`: the ones of `Paper`. */
export type CardProps = PaperProps;

/** A block about one thing, with a header, content and actions. */
export default function Card(inProps: CardProps) {
  const { className, classes, ...props } = useThemeProps("Card", inProps);
  const { variant = "outlined", elevation = 1, square = false } = props;
  const slot = useSlotClasses(
    "Card",
    cardStyles,
    { className, classes },
    { variant, elevation, square },
  );
  return <Paper {...props} className={slot.root} />;
}

const headerStyles = createStyles({
  slots: {
    root: "flex min-w-0 items-center gap-3 p-(--card-padding) not-last:pb-0",
    title: `truncate text-base ${HEADING}`,
    subheader: "truncate text-sm text-muted",
    action: "ms-auto shrink-0",
  },
});

/** The props of `CardHeader`. */
export interface CardHeaderProps
  extends Styled<
    Omit<ComponentProps<"div">, "title" | "children">,
    "root" | "title" | "subheader" | "action"
  > {
  title: ReactNode;
  /** The level of the title for a screen reader. It does not change the look. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  subheader?: ReactNode;
  /** Shown before the title, for example an `Avatar`. */
  avatar?: ReactNode;
  /** Shown at the end, for example an `IconButton`. */
  action?: ReactNode;
}

/** The title row of a `Card`. */
export function CardHeader(inProps: CardHeaderProps) {
  const {
    title,
    headingLevel = 2,
    subheader = null,
    avatar = null,
    action = null,
    className,
    classes,
    ...props
  } = useThemeProps("CardHeader", inProps);
  const slot = useSlotClasses(
    "CardHeader",
    headerStyles,
    { className, classes },
    {},
  );
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...props} className={slot.root}>
      {avatar}
      <div className="min-w-0">
        <Heading className={slot.title}>{title}</Heading>
        {subheader == null ? null : (
          <p className={slot.subheader}>{subheader}</p>
        )}
      </div>
      {action == null ? null : <div className={slot.action}>{action}</div>}
    </div>
  );
}

/** The main part of a `Card`. */
export const CardContent = createPart(
  "CardContent",
  "div",
  "min-w-0 p-(--card-padding)",
);

/** The row of buttons at the end of a `Card`. */
export const CardActions = createPart(
  "CardActions",
  "div",
  "mt-auto flex flex-wrap items-center gap-2 px-(--card-padding) pb-(--card-padding)",
);

/** A picture that fills the width of a `Card`. Give it a height, and an `alt` text. */
export const CardMedia = createPart(
  "CardMedia",
  "img",
  "block w-full object-cover",
);

const actionAreaStyles = createStyles({
  slots: {
    root: `flex w-full flex-col text-start transition-colors hover:bg-ink/4 ${INNER_FOCUS_RING}`,
  },
});

/** The props of `CardActionArea`. */
export type CardActionAreaProps = Styled<BaseButton.Props, "root">;

/** Makes a part of a `Card` one button. For a link, pass `render={<a href="…" />}`. */
export function CardActionArea(inProps: CardActionAreaProps) {
  const { className, classes, ...props } = useThemeProps(
    "CardActionArea",
    inProps,
  );
  const slot = useSlotClasses(
    "CardActionArea",
    actionAreaStyles,
    { className, classes },
    {},
  );
  return <ButtonBase {...props} className={slot.root} />;
}

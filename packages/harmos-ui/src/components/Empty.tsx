import { type ComponentProps, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { HEADING, ICON_SIZE } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: "flex w-full min-w-0 flex-col items-center justify-center gap-5 px-6 py-12 text-center",
    icon: `grid size-12 shrink-0 place-items-center rounded-2xl bg-ink/6 text-2xl text-muted ${ICON_SIZE}`,
    title: `text-base ${HEADING} text-balance text-ink`,
    description: "mt-1.5 text-sm text-pretty text-muted",
    actions: "flex flex-wrap items-center justify-center gap-2 empty:hidden",
  },
  variants: {
    variant: {
      text: {},
      outlined: { root: "rounded-3xl border border-dashed border-field" },
    },
  },
});

/** The props of `Empty`. */
export interface EmptyProps
  extends Styled<
    Omit<ComponentProps<"div">, "title">,
    "root" | "icon" | "title" | "description" | "actions"
  > {
  title: ReactNode;
  /** The level of the title for a screen reader. It does not change the look. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Shown below the title, for example how to add the first entry. */
  description?: ReactNode;
  icon?: ReactNode;
  /** The actions below the text, for example a `Button`. */
  children?: ReactNode;
  variant?: "text" | "outlined";
}

/** What a page or a list shows while it has no content. */
export default function Empty(inProps: EmptyProps) {
  const {
    title,
    headingLevel = 2,
    description = null,
    icon = null,
    variant = "text",
    children = null,
    className,
    classes,
    ...props
  } = useThemeProps("Empty", inProps);
  const slot = useSlotClasses(
    "Empty",
    styles,
    { className, classes },
    { variant },
  );
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...props} className={slot.root}>
      {icon == null ? null : <div className={slot.icon}>{icon}</div>}
      <div className="max-w-md min-w-0 wrap-anywhere">
        <Heading className={slot.title}>{title}</Heading>
        {description == null ? null : (
          <div className={slot.description}>{description}</div>
        )}
      </div>
      {children == null ? null : <div className={slot.actions}>{children}</div>}
    </div>
  );
}

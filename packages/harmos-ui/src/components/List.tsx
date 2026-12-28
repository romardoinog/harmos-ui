import { type ComponentProps, type ReactNode } from "react";
import { type Button as BaseButton } from "@base-ui/react/button";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { ICON_SIZE } from "../utils/classes";

/** A list of `ListItem`s. */
const List = createPart(
  "List",
  "ul",
  "flex w-full min-w-0 flex-col p-1.5",
  // Safari with VoiceOver reads a list without bullets as no list, so the role is explicit.
  "list",
);
export default List;

/** A title between the items of a `List`. */
export const ListSubheader = createPart(
  "ListSubheader",
  "li",
  "px-3 pt-3 pb-1.5 text-xs font-semibold text-muted",
);

/** The place of an icon at the start of an item. */
export const ListItemIcon = createPart(
  "ListItemIcon",
  "span",
  `grid w-6 shrink-0 place-items-center text-xl text-muted ${ICON_SIZE}`,
);

/** The place of an `Avatar` at the start of an item. */
export const ListItemAvatar = createPart("ListItemAvatar", "span", "shrink-0");

const itemStyles = createStyles({
  slots: {
    root: "flex min-w-0 items-center gap-3",
    secondaryAction: "ms-auto shrink-0 pe-2",
  },
  variants: {
    disablePadding: { false: { root: "min-h-11 px-3 py-2" } },
    divider: { true: { root: "border-b border-line" } },
  },
});

/** The props of `ListItem`. */
export interface ListItemProps
  extends Styled<ComponentProps<"li">, "root" | "secondaryAction"> {
  /** Shown at the end of the item, for example an `IconButton`. */
  secondaryAction?: ReactNode;
  /** Leaves the room to a `ListItemButton` inside. */
  disablePadding?: boolean;
  divider?: boolean;
}

/** One item of a `List`. */
export function ListItem(inProps: ListItemProps) {
  const {
    secondaryAction = null,
    disablePadding = false,
    divider = false,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("ListItem", inProps);
  const slot = useSlotClasses(
    "ListItem",
    itemStyles,
    { className, classes },
    { disablePadding, divider },
  );
  return (
    <li {...props} className={slot.root}>
      {children}
      {secondaryAction == null ? null : (
        <span className={slot.secondaryAction}>{secondaryAction}</span>
      )}
    </li>
  );
}

const buttonStyles = createStyles({
  slots: {
    root: "flex min-h-11 w-full min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-start transition-colors hover:bg-ink/6 focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-(--focus-color,var(--tone-text)) data-disabled:pointer-events-none data-disabled:opacity-50",
  },
  variants: {
    selected: {
      true: {
        root: "bg-(--tone-text)/12 text-(--tone-text) hover:bg-(--tone-text)/16",
      },
    },
    dense: {
      true: { root: "min-h-9 rounded-xl py-1 pointer-coarse:min-h-11" },
    },
  },
});

/** The props of `ListItemButton`. */
export interface ListItemButtonProps extends Styled<BaseButton.Props, "root"> {
  /**
   * Marks the item as the chosen one, with `aria-current` for a screen reader. An `aria-current`,
   * `aria-pressed` or `aria-selected` of the app replaces that one.
   */
  selected?: boolean;
  dense?: boolean;
  color?: Color;
}

/** Makes a whole list item a button. For a link, pass `render={<a href="…" />}`. */
export function ListItemButton(inProps: ListItemButtonProps) {
  const {
    selected = false,
    dense = false,
    color = "primary",
    className,
    classes,
    ...props
  } = useThemeProps("ListItemButton", inProps);
  const slot = useSlotClasses(
    "ListItemButton",
    buttonStyles,
    { className, classes },
    { selected, dense, color },
  );
  const isMarkedByApp =
    props["aria-pressed"] != null || props["aria-selected"] != null;
  return (
    <ButtonBase
      aria-current={selected && !isMarkedByApp ? "true" : undefined}
      {...props}
      className={slot.root}
    />
  );
}

const textStyles = createStyles({
  slots: {
    root: "flex min-w-0 flex-1 flex-col",
    primary: "truncate text-sm font-(weight:--label-weight)",
    secondary: "truncate text-xs text-muted",
  },
});

/** The props of `ListItemText`. */
export interface ListItemTextProps
  extends Styled<
    Omit<ComponentProps<"span">, "children">,
    "root" | "primary" | "secondary"
  > {
  primary: ReactNode;
  secondary?: ReactNode;
}

/** The text of a list item: one line, and a second one in a quiet colour. */
export function ListItemText(inProps: ListItemTextProps) {
  const {
    primary,
    secondary = null,
    className,
    classes,
    ...props
  } = useThemeProps("ListItemText", inProps);
  const slot = useSlotClasses(
    "ListItemText",
    textStyles,
    { className, classes },
    {},
  );
  return (
    <span {...props} className={slot.root}>
      <span className={slot.primary}>{primary}</span>
      {secondary == null ? null : (
        <span className={slot.secondary}>{secondary}</span>
      )}
    </span>
  );
}

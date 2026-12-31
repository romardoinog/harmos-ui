import {
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
} from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, ICON_SIZE, PRESS_AREA } from "../utils/classes";

/** True inside an `ItemGroup`. */
const ItemGroupContext = createContext(false);

const styles = createStyles({
  slots: {
    // `[a&]` and `[button&]` match only if `render` makes the item a link or a button.
    root: `flex w-full min-w-0 flex-col rounded-2xl border border-transparent text-start text-ink transition-colors motion-reduce:transition-none [a&]:hover:bg-ink/6 [button&]:hover:bg-ink/6 ${FOCUS_RING}`,
    media: `inline-grid shrink-0 place-items-center text-muted [&>img]:size-[2em] [&>img]:rounded-xl [&>img]:object-cover ${ICON_SIZE}`,
    title: "block text-sm font-(weight:--label-weight) wrap-anywhere",
    description: "mt-0.5 block text-sm text-muted wrap-anywhere",
    actions: "ms-auto flex shrink-0 items-center gap-2",
    header: "flex w-full min-w-0 items-center justify-between gap-2 text-sm",
    footer: "flex w-full min-w-0 items-center justify-between gap-2 text-sm",
  },
  variants: {
    variant: {
      text: {},
      outlined: { root: "border-line" },
      filled: { root: "bg-panel" },
    },
    size: {
      small: {
        root: "min-h-11 justify-center gap-2 px-3 py-2",
        media: "text-lg",
        description: "text-xs",
      },
      medium: { root: "gap-3 px-4 py-3.5", media: "text-xl" },
      large: {
        root: "gap-4 px-5 py-5",
        media: "text-2xl",
        title: "text-base",
      },
    },
    isStretched: {
      true: {
        root: "relative isolate hover:bg-ink/6",
        actions: "relative z-1",
      },
    },
  },
});

/** The props of `Item`. */
export interface ItemProps
  extends Styled<
    Omit<ComponentProps<"div">, "title" | "children">,
    "root" | "media" | "title" | "description" | "actions" | "header" | "footer"
  > {
  title: ReactNode;
  /** Shown below the title in a muted colour, for example the details of the entry. */
  description?: ReactNode;
  icon?: ReactNode;
  /** Shown in place of `icon`, for example an `<img>` or an `Avatar`. */
  image?: ReactNode;
  /** Shown at the end, for example an `IconButton`. */
  actions?: ReactNode;
  /** Shown above the row. */
  header?: ReactNode;
  /** Shown below the row. */
  footer?: ReactNode;
  variant?: "text" | "outlined" | "filled";
  size?: Size;
  /**
   * Another element for the item, for example `<a href="…" />`. With `actions`, the link stands
   * around the title, because a link can't hold a button. A click on the item still opens it, and
   * the `aria-*` props go to the link. They stay on an item with a `role`, and so do `aria-hidden`,
   * `aria-busy` and `aria-live` on every item. If the item has an `onClick`, use a
   * `<button type="button" />`, so that the keyboard reaches it.
   */
  render?: useRender.RenderProp;
}

/** Whether `render` can be a link or a button. Only another plain HTML element can't. */
function isPressable(render: ItemProps["render"]) {
  if (render == null) return false;
  if (!isValidElement(render) || typeof render.type !== "string") return true;
  return render.type === "a" || render.type === "button";
}

/** These describe the whole box: a hidden item hides its actions too. */
const BOX_ARIA_PROPS: ReadonlySet<string> = new Set([
  "aria-hidden",
  "aria-busy",
  "aria-live",
]);

/**
 * Splits the `aria-*` props of the link from the props of the box. If the app gives the box a role,
 * the box keeps them all, because they describe that role.
 */
function splitAriaProps(props: Record<string, unknown>) {
  const ariaProps: Record<string, unknown> = {};
  const boxProps: Record<string, unknown> = {};
  const hasRole = props.role != null;
  for (const key in props) {
    const isAria = key.startsWith("aria-") && !BOX_ARIA_PROPS.has(key);
    if (isAria && !hasRole) ariaProps[key] = props[key];
    else boxProps[key] = props[key];
  }
  return { ariaProps, boxProps };
}

interface PressableTitleProps
  extends Pick<ItemProps, "title" | "render" | "onClick"> {
  ariaProps: Record<string, unknown>;
}

/** The link or the button of an item with actions. Its click area covers the whole item. */
function PressableTitle({
  title,
  render,
  onClick,
  ariaProps,
}: PressableTitleProps) {
  return useRender({
    render,
    props: { ...ariaProps, onClick, className: PRESS_AREA, children: title },
  });
}

/** An optional part. It is a `<span>`, because the item around it can be a `<button>`. */
function Part({ className, children }: ComponentProps<"span">) {
  if (children == null) return null;
  return <span className={className}>{children}</span>;
}

/** A row with a picture, a title, a text and actions. It works alone or in an `ItemGroup`. */
export default function Item(inProps: ItemProps) {
  const {
    title,
    description = null,
    icon = null,
    image = null,
    actions = null,
    header = null,
    footer = null,
    variant = "text",
    size = "medium",
    render,
    onClick,
    className,
    classes,
    ...props
  } = useThemeProps("Item", inProps);
  const isStretched = actions != null && isPressable(render);
  const slot = useSlotClasses(
    "Item",
    styles,
    { className, classes },
    { variant, size, isStretched },
  );
  const isInGroup = useContext(ItemGroupContext);
  // `aria-current` and the like describe the link, not the box around it.
  const { ariaProps, boxProps } = splitAriaProps(props);
  const pressable = { title, render, onClick, ariaProps };
  const children = (
    <>
      <Part className={slot.header}>{header}</Part>
      <span className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <Part className={slot.media}>{image ?? icon}</Part>
        <span className="min-w-0 flex-1 basis-32">
          <span className={slot.title}>
            {isStretched ? <PressableTitle {...pressable} /> : title}
          </span>
          <Part className={slot.description}>{description}</Part>
        </span>
        <Part className={slot.actions}>{actions}</Part>
      </span>
      <Part className={slot.footer}>{footer}</Part>
    </>
  );
  const item = useRender({
    render: isStretched ? undefined : render,
    props: {
      ...(isStretched ? boxProps : props),
      onClick: isStretched ? undefined : onClick,
      className: slot.root,
      children,
    },
  });
  // The list item is its own element, because the item can be a link.
  return isInGroup ? <li>{item}</li> : item;
}

const groupStyles = createStyles({
  slots: { root: "flex w-full min-w-0 flex-col" },
  variants: {
    divided: {
      true: { root: "divide-y divide-line [&>*]:py-1" },
      false: { root: "gap-2" },
    },
  },
});

/** The props of `ItemGroup`. */
export interface ItemGroupProps extends Styled<ComponentProps<"ul">, "root"> {
  /** Draws a line between the items. */
  divided?: boolean;
}

/** A list of `Item`s in a column. */
export function ItemGroup(inProps: ItemGroupProps) {
  const {
    divided = false,
    // Safari with VoiceOver reads a list without bullets as no list, so the role is explicit.
    role = "list",
    className,
    classes,
    ...props
  } = useThemeProps("ItemGroup", inProps);
  const slot = useSlotClasses(
    "ItemGroup",
    groupStyles,
    { className, classes },
    { divided },
  );
  return (
    <ItemGroupContext value={true}>
      <ul {...props} role={role} className={slot.root} />
    </ItemGroupContext>
  );
}

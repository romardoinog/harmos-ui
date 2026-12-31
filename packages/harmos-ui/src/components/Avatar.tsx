import { Children, type ComponentProps, type ReactNode } from "react";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";

import createStyles from "../theme/createStyles";
import { type Color, type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import { PersonIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    // An opaque mix, so an avatar in a group hides the one below it. The edge is an outline, so an
    // avatar that takes the focus needs the ring as a class: the one of `baseline.css` is weaker.
    root: `inline-grid shrink-0 place-items-center overflow-hidden bg-[color-mix(in_srgb,var(--tone-text)_14%,var(--color-card))] font-(weight:--label-weight) text-(--tone-text) outline-(length:--default-border-width) -outline-offset-(--default-border-width) outline-(color:--color-control-edge,transparent) select-none ${FOCUS_RING}`,
    image: "size-full object-cover",
  },
  variants: {
    variant: {
      circular: { root: "circle" },
      rounded: { root: "rounded-xl" },
      square: { root: "rounded-none" },
    },
    size: {
      small: { root: "size-8 text-xs" },
      medium: { root: "size-10 text-sm" },
      large: { root: "size-14 text-lg" },
    },
  },
});

/** The props of `Avatar`. */
export interface AvatarProps
  extends Styled<BaseAvatar.Root.Props, "root" | "image"> {
  src?: string | null;
  /** The name of the person. It is the text of the picture for a screen reader. */
  alt?: string;
  variant?: "circular" | "rounded" | "square";
  color?: Color;
  size?: Size;
}

/** A picture of a person. Without a picture it shows its children, for example initials. */
export default function Avatar(inProps: AvatarProps) {
  const {
    src = null,
    alt = "",
    variant = "circular",
    color = "secondary",
    size = "medium",
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Avatar", inProps);
  const slot = useSlotClasses(
    "Avatar",
    styles,
    { className, classes },
    { variant, color, size },
  );
  const hasName = alt !== "";
  return (
    <BaseAvatar.Root {...props} className={slot.root}>
      {src == null ? null : (
        <BaseAvatar.Image src={src} alt={alt} className={slot.image} />
      )}
      {/* Without a picture, a screen reader still reads the name and not the initials. */}
      <BaseAvatar.Fallback
        role={hasName ? "img" : undefined}
        aria-label={hasName ? alt : undefined}
        className="contents"
      >
        {children ?? <PersonIcon className="size-1/2" />}
      </BaseAvatar.Fallback>
    </BaseAvatar.Root>
  );
}

const groupStyles = createStyles({
  slots: {
    root: "flex items-center [&>*]:ring-2 [&>*]:ring-card [&>*:not(:first-child)]:-ms-2",
  },
});

/** The props of `AvatarGroup`. */
export interface AvatarGroupProps
  extends Styled<ComponentProps<"div">, "root"> {
  /** The most avatars to show. The rest becomes one avatar, for example "+3". */
  max?: number;
  /** The size of the avatar with the rest. */
  size?: Size;
  children: ReactNode;
}

/** Stacks avatars in a row. */
export function AvatarGroup(inProps: AvatarGroupProps) {
  const {
    max = 5,
    size = "medium",
    children,
    className,
    classes,
    ...props
  } = useThemeProps("AvatarGroup", inProps);
  const slot = useSlotClasses(
    "AvatarGroup",
    groupStyles,
    { className, classes },
    { size },
  );
  const avatars = Children.toArray(children);
  // The avatar with the rest takes one place itself.
  const shown = avatars.length > max ? Math.max(max - 1, 0) : avatars.length;
  return (
    <div {...props} className={slot.root}>
      {avatars.slice(0, shown)}
      {shown === avatars.length ? null : (
        <Avatar size={size}>+{avatars.length - shown}</Avatar>
      )}
    </div>
  );
}

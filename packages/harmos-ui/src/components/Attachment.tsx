import { type ComponentProps, type MouseEvent, type ReactNode } from "react";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import AttachmentText from "../utils/AttachmentText";
import { ICON_SIZE } from "../utils/classes";
import IconButton from "./IconButton";

import { CloseIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    // `isolate` keeps the layer of the actions inside the card.
    root: "relative isolate flex max-w-full min-w-0 rounded-2xl border border-edge bg-card text-sm text-ink transition-colors motion-reduce:transition-none",
    media: `grid shrink-0 place-items-center overflow-hidden rounded-xl bg-ink/6 text-muted ${ICON_SIZE}`,
    title: "flex min-w-0 items-center gap-1.5 font-(weight:--label-weight)",
    description: "mt-0.5 truncate text-xs text-muted",
    progress: "mt-2",
    // Above the press area of the title.
    actions: "relative z-1 flex shrink-0 items-center gap-1",
  },
  variants: {
    orientation: {
      horizontal: { root: "w-80 items-center" },
      vertical: {
        root: "w-44 flex-col",
        media: "aspect-video w-full",
        actions: "self-end",
      },
    },
    size: {
      small: {
        root: "gap-2.5 p-2",
        // The corner of the card minus the padding and the border, so both curves run parallel.
        media:
          "rounded-[calc(var(--radius-2xl)-(0.5rem+var(--default-border-width))*var(--corner-scale,1))] text-lg",
      },
      medium: { root: "gap-3 p-3", media: "text-xl" },
      large: { root: "gap-4 p-4", media: "text-2xl" },
    },
    state: {
      error: {
        root: "border-stop/60",
        media: "text-stop",
        description: "text-stop",
      },
    },
    pressable: { true: { root: "hover:bg-panel" } },
  },
  compoundVariants: [
    {
      when: { orientation: "horizontal", size: "small" },
      classes: { media: "size-9" },
    },
    {
      when: { orientation: "horizontal", size: "medium" },
      classes: { media: "size-11" },
    },
    {
      when: { orientation: "horizontal", size: "large" },
      classes: { media: "size-14" },
    },
  ],
});

/** The props of `Attachment`. */
export interface AttachmentProps
  extends Styled<
    Omit<ComponentProps<"div">, "title" | "children" | "onClick">,
    "root" | "media" | "title" | "description" | "progress" | "actions"
  > {
  title: ReactNode;
  /** For example the type and the size of the file, or the reason of an error. */
  description?: ReactNode;
  icon?: ReactNode;
  /** The address of a preview picture. It takes the place of `icon`. */
  image?: string | null;
  /** The text of `image` for a screen reader. Without it, the picture is decoration. */
  imageAlt?: string;
  /**
   * How far the upload is. `uploading` and `processing` show a bar, and `error` marks the card as
   * failed. It is `idle` by default.
   */
  state?: "idle" | "uploading" | "processing" | "error" | "done";
  /** What a screen reader says in front of the title if the upload failed. */
  errorLabel?: string;
  /** The uploaded part, from 0 to 100. Null means that it is unknown. */
  progress?: number | null;
  size?: Size;
  orientation?: "horizontal" | "vertical";
  /** Shown at the end, for example an `IconButton`. */
  actions?: ReactNode;
  /** Makes the whole card a button. */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | null;
  /** Makes the whole card a link. */
  href?: string | null;
  /** Adds a button that removes the file. */
  onRemove?: (() => void) | null;
  /** The name of that button for a screen reader. */
  removeLabel?: string;
}

/** A file in a chat or a form, with the state of its upload. */
export default function Attachment(inProps: AttachmentProps) {
  const {
    title,
    description,
    icon = null,
    image = null,
    imageAlt = "",
    state = "idle",
    errorLabel = "Error",
    progress,
    size = "medium",
    orientation = "horizontal",
    actions = null,
    onClick = null,
    href = null,
    onRemove = null,
    removeLabel = "Remove",
    className,
    classes,
    ...props
  } = useThemeProps("Attachment", inProps);
  const slot = useSlotClasses(
    "Attachment",
    styles,
    { className, classes },
    { state, size, orientation, pressable: onClick != null || href != null },
  );
  let media = icon;
  if (image != null) {
    media = (
      <img src={image} alt={imageAlt} className="size-full object-cover" />
    );
  }
  const text = { title, description, state, errorLabel, progress };
  return (
    <div {...props} className={slot.root}>
      {media == null ? null : <div className={slot.media}>{media}</div>}
      <AttachmentText {...text} href={href} onClick={onClick} slot={slot} />
      {actions == null && onRemove == null ? null : (
        <div className={slot.actions}>
          {actions}
          {onRemove == null ? null : (
            <IconButton
              size="small"
              aria-label={removeLabel}
              onClick={onRemove}
            >
              <CloseIcon />
            </IconButton>
          )}
        </div>
      )}
    </div>
  );
}

/** A row of `Attachment`s that scrolls sideways. */
export const AttachmentGroup = createPart(
  "AttachmentGroup",
  "div",
  // The room around the row keeps the focus ring of a card visible, because the row cuts it off.
  "-m-1 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-1 [&>*]:shrink-0",
);

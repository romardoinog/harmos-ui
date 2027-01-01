import {
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
  useState,
} from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import getPlacement, { type Placement } from "../utils/getPlacement";

const styles = createStyles({
  slots: {
    root: "max-w-72 origin-(--transform-origin) rounded-lg bg-ink px-2.5 py-1.5 text-xs font-(weight:--label-weight) text-surface shadow-md transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:opacity-0 data-instant:transition-none motion-reduce:transition-none",
  },
});

/** The props that can hold the name of an element. */
interface NamingProps {
  children?: ReactNode;
  label?: ReactNode;
  alt?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

/** Says whether an element has a name of its own: a text inside it, or a prop that names it. */
function hasName(node: ReactNode): boolean {
  if (typeof node === "string") return node.trim() !== "";
  if (typeof node === "number") return true;
  if (Array.isArray(node)) return node.some((child) => hasName(child));
  if (!isValidElement<NamingProps>(node)) return false;
  const { children, label, alt, ...aria } = node.props;
  if (String(aria["aria-hidden"]) === "true") return false;
  if (aria["aria-label"] != null || aria["aria-labelledby"] != null)
    return true;
  return hasName(label) || hasName(alt) || hasName(children);
}

/**
 * Says whether the title is the `aria-label` of the child. A description with the same text would
 * make a screen reader read the name twice.
 */
function repeatsName(title: ReactNode, child: ReactNode): boolean {
  if (typeof title !== "string" || !isValidElement<NamingProps>(child))
    return false;
  const { "aria-label": label, "aria-labelledby": labelledBy } = child.props;
  // A browser takes the name from `aria-labelledby` first, so the label is then not the name.
  if (labelledBy != null) return false;
  return typeof label === "string" && label.trim() === title.trim();
}

/** The props of `Tooltip`. */
export interface TooltipProps {
  /** The text of the tooltip. An empty text shows no tooltip. */
  title: ReactNode;
  /**
   * The element that the tooltip explains. It must take a ref and the focus. If it has no name
   * of its own, for example a plain button with only an icon, a string `title` names it. Give
   * an `aria-label` to a component of the app that shows its own text. The tooltip cannot see
   * that text, so a string `title` would replace it as the name. If the `aria-label` of the
   * child equals a string `title`, and the child has no `aria-labelledby`, the tooltip adds no
   * description.
   */
  children: ReactElement;
  placement?: Placement;
  /** The wait before the tooltip opens, in milliseconds. */
  enterDelay?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  classes?: SlotClasses<"root">;
}

/**
 * A short text that explains its child on hover and on focus. A touch screen has no hover,
 * so put nothing here that a person must read.
 */
export default function Tooltip(inProps: TooltipProps) {
  const {
    title,
    children,
    placement = "top",
    enterDelay = 400,
    open,
    onOpenChange,
    className,
    classes,
  } = useThemeProps("Tooltip", inProps);
  const slot = useSlotClasses(
    "Tooltip",
    styles,
    { className, classes },
    { placement },
  );
  const id = useId();
  const [isOwnOpen, setIsOwnOpen] = useState(false);
  const isEmpty = title == null || title === "";
  const isNamedByTitle =
    typeof title === "string" && !isEmpty && !hasName(children);
  const isDescribed =
    !isEmpty &&
    !isNamedByTitle &&
    !repeatsName(title, children) &&
    (open ?? isOwnOpen);
  return (
    <BaseTooltip.Root
      open={open}
      disabled={isEmpty}
      onOpenChange={(isOpen) => {
        setIsOwnOpen(isOpen);
        onOpenChange?.(isOpen);
      }}
    >
      <BaseTooltip.Trigger
        delay={enterDelay}
        // A key with the value `undefined` would erase a name that the child sets inside.
        {...(isNamedByTitle ? { "aria-label": title } : null)}
        {...(isDescribed ? { "aria-describedby": id } : null)}
        render={children}
      />
      {isEmpty ? null : (
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner
            {...getPlacement(placement)}
            sideOffset={6}
            className="z-50"
          >
            <BaseTooltip.Popup id={id} role="tooltip" className={slot.root}>
              {title}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      )}
    </BaseTooltip.Root>
  );
}

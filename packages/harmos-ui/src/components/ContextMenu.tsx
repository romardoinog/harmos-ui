import { type ReactElement, type ReactNode } from "react";
import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { POPUP_MENU } from "../utils/classes";
import useCloseWhenDisabled from "../utils/useCloseWhenDisabled";

const styles = createStyles({
  slots: {
    root: POPUP_MENU,
  },
});

/** The props of `ContextMenu`. */
export interface ContextMenuProps {
  /** The area that the menu belongs to. For the keyboard, it must take the focus or hold a control. */
  trigger: ReactElement;
  onOpen?: () => void;
  onClose?: () => void;
  /** Leaves the area with the menu of the browser. */
  disabled?: boolean;
  /** The `MenuItem`s, `MenuCheckboxItem`s, `SubMenu`s and `Divider`s. */
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

/**
 * A menu at the pointer. It opens with a right click, and with a long press on a phone. Many
 * people never find it, so offer each action in another place too.
 */
export default function ContextMenu(inProps: ContextMenuProps) {
  const {
    trigger,
    onOpen,
    onClose,
    disabled = false,
    children,
    className,
    classes,
  } = useThemeProps("ContextMenu", inProps);
  const closing = useCloseWhenDisabled(disabled);
  const slot = useSlotClasses(
    "ContextMenu",
    styles,
    { className, classes },
    {},
  );
  return (
    <BaseContextMenu.Root
      actionsRef={closing.actionsRef}
      disabled={disabled}
      onOpenChange={(isOpen, details) => {
        closing.onOpenChange(isOpen, details);
        if (details.isCanceled) return;
        if (isOpen) onOpen?.();
        else onClose?.();
      }}
    >
      <BaseContextMenu.Trigger render={trigger} />
      <BaseContextMenu.Portal>
        <BaseContextMenu.Positioner className="z-50 outline-none">
          <BaseContextMenu.Popup className={slot.root}>
            {children}
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}

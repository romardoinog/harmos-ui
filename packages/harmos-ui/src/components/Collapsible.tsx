import { type ReactElement, type ReactNode } from "react";
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { COLLAPSIBLE_PANEL } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: "min-w-0",
    panel: COLLAPSIBLE_PANEL,
  },
});

/** The props of `Collapsible`. */
export interface CollapsibleProps {
  /** The button that opens and closes the block. */
  trigger: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  /** Receives the event and the new state. */
  onChange?: (event: Event, open: boolean) => void;
  disabled?: boolean;
  /** Keeps the closed block in the page, so that its state stays. */
  keepMounted?: boolean;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "panel">;
}

/** Shows and hides one block below a button. For several blocks, use an `Accordion`. */
export default function Collapsible(inProps: CollapsibleProps) {
  const {
    trigger,
    open,
    defaultOpen,
    onChange,
    disabled,
    keepMounted,
    children,
    className,
    classes,
  } = useThemeProps("Collapsible", inProps);
  const slot = useSlotClasses(
    "Collapsible",
    styles,
    { className, classes },
    {},
  );
  return (
    <BaseCollapsible.Root
      open={open}
      defaultOpen={defaultOpen}
      disabled={disabled}
      onOpenChange={(isOpen, details) => onChange?.(details.event, isOpen)}
      className={slot.root}
    >
      <BaseCollapsible.Trigger render={trigger} />
      <BaseCollapsible.Panel keepMounted={keepMounted} className={slot.panel}>
        {children}
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

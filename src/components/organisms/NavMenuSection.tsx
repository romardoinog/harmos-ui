import { type ReactNode } from "react";
import { Button, Collapsible } from "@romardoinog/harmos-ui";

import { ChevronDown } from "lucide-react";

interface NavMenuSectionProps {
  title: string;
  isOpen: boolean;
  /** True if the open page is in this section. */
  isActive: boolean;
  onToggle: (open: boolean) => void;
  /** Extra classes of the block that opens and closes. */
  panelClassName?: string;
  children: ReactNode;
}

/** A part of the menu that a button opens and closes: a group of pages, or a category of groups. */
export default function NavMenuSection({
  title,
  isOpen,
  isActive,
  onToggle,
  panelClassName,
  children,
}: NavMenuSectionProps) {
  return (
    <Collapsible
      open={isOpen}
      onChange={(_, open) => onToggle(open)}
      classes={{ panel: panelClassName }}
      trigger={
        <Button
          fullWidth
          color="secondary"
          size="small"
          // The focus ring is inside the button, because the block of a category cuts off what stands outside of it.
          className={`group justify-between text-start text-xs font-semibold focus-visible:-outline-offset-(--focus-width) ${isActive ? "text-ink" : "text-muted"}`}
          endIcon={
            <ChevronDown className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
          }
        >
          {title}
        </Button>
      }
    >
      {children}
    </Collapsible>
  );
}

import { type ReactNode } from "react";
import { Button, Collapsible } from "@romardoinog/harmos-ui";

import { ChevronDown } from "lucide-react";

/** The look of each level: the title, and the block below it. */
const LEVELS = {
  category: { title: "text-sm font-semibold", content: "pt-0.5" },
  // The line at the side shows which pages belong to the group.
  group: {
    title: "font-medium text-muted",
    content: "ms-3 border-s border-line ps-1",
  },
} as const;

interface NavMenuSectionProps {
  level: keyof typeof LEVELS;
  title: string;
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  children: ReactNode;
}

/** A part of the menu that a button opens and closes: a category, or a group of pages in it. */
export default function NavMenuSection(props: NavMenuSectionProps) {
  const { level, title, isOpen, onToggle, children } = props;
  const look = LEVELS[level];
  return (
    <Collapsible
      open={isOpen}
      onChange={(_, open) => onToggle(open)}
      // Opens in one step: `DocsLayout` scrolls to the open page right after a navigation and needs the full height.
      classes={{ panel: "duration-0" }}
      trigger={
        <Button
          fullWidth
          color="secondary"
          size="small"
          // The focus ring is inside the button, because the block of a category cuts off what stands outside of it.
          className={`group justify-between text-start focus-visible:-outline-offset-(--focus-width) ${look.title}`}
          endIcon={
            <ChevronDown className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
          }
        >
          {title}
        </Button>
      }
    >
      <div className={look.content}>{children}</div>
    </Collapsible>
  );
}

import { type ReactNode } from "react";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

import { ChevronDownIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "w-full overflow-hidden rounded-3xl border border-edge bg-card",
  },
});

/** The props of `Accordion`. */
export interface AccordionProps
  extends Styled<
    Omit<BaseAccordion.Root.Props<string>, "onValueChange" | "onChange">,
    "root"
  > {
  /** Receives the names of the open items. */
  onChange?: (value: Array<string>) => void;
}

/**
 * Sections that open and close. It holds one `AccordionItem` per section. One item is open at a
 * time, or several with `multiple`.
 */
export default function Accordion(inProps: AccordionProps) {
  const { onChange, className, classes, ...props } = useThemeProps(
    "Accordion",
    inProps,
  );
  const slot = useSlotClasses("Accordion", styles, { className, classes }, {});
  return (
    <BaseAccordion.Root
      {...props}
      onValueChange={(value) => onChange?.(value)}
      className={slot.root}
    />
  );
}

const itemStyles = createStyles({
  slots: {
    root: "border-line not-last:border-b",
    summary:
      "group/summary flex min-h-12 w-full items-center justify-between gap-3 px-5 py-3 text-start text-sm font-(weight:--label-weight) outline-none transition-colors hover:bg-ink/4 focus-visible:bg-ink/8 data-disabled:pointer-events-none data-disabled:opacity-50",
    icon: "shrink-0 text-lg text-muted transition-transform group-data-panel-open/summary:rotate-180 motion-reduce:transition-none",
    panel:
      "h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none",
    details: "px-5 pt-1 pb-5 text-sm",
  },
});

/** The props of `AccordionItem`. */
export interface AccordionItemProps {
  /** The name of the item in the `value` of the `Accordion`. */
  value: string;
  /** The title that opens the section. */
  summary: ReactNode;
  /** The content of the section. */
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  classes?: SlotClasses<"root" | "summary" | "icon" | "panel" | "details">;
}

/** One section of an `Accordion`: a title, and content that opens below it. */
export function AccordionItem(inProps: AccordionItemProps) {
  const { summary, children, className, classes, ...props } = useThemeProps(
    "AccordionItem",
    inProps,
  );
  const slot = useSlotClasses(
    "AccordionItem",
    itemStyles,
    { className, classes },
    { disabled: props.disabled },
  );
  return (
    <BaseAccordion.Item {...props} className={slot.root}>
      <BaseAccordion.Header>
        <BaseAccordion.Trigger className={slot.summary}>
          {summary}
          <ChevronDownIcon className={slot.icon} />
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel className={slot.panel}>
        <div className={slot.details}>{children}</div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}

/** A row of buttons at the end of the content of an `AccordionItem`. */
export const AccordionActions = createPart(
  "AccordionActions",
  "div",
  "mt-4 flex flex-wrap justify-end gap-2",
);

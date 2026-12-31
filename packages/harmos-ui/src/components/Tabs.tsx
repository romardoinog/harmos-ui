import { type ReactNode, useRef } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";

import useTabsFit from "../hooks/useTabsFit";
import createStyles from "../theme/createStyles";
import { type Color, type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { ICON_BESIDE_TEXT, OVERSHOOT } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: "flex min-w-0 flex-col gap-4 data-[orientation=vertical]:flex-row",
    // More tabs than the screen is wide scroll sideways.
    list: "relative flex max-w-full shrink-0 overflow-x-auto [scrollbar-width:none] data-[orientation=horizontal]:border-b data-[orientation=horizontal]:border-line data-[orientation=vertical]:flex-col data-[orientation=vertical]:border-e data-[orientation=vertical]:border-line",
    indicator: `absolute bg-(--tone) transition-all ${OVERSHOOT} data-[orientation=horizontal]:bottom-0 data-[orientation=horizontal]:left-(--active-tab-left) data-[orientation=horizontal]:h-0.5 data-[orientation=horizontal]:w-(--active-tab-width) data-[orientation=vertical]:top-(--active-tab-top) data-[orientation=vertical]:end-0 data-[orientation=vertical]:h-(--active-tab-height) data-[orientation=vertical]:w-0.5 motion-reduce:transition-none`,
  },
  variants: {
    variant: {
      standard: {},
      fullWidth: { list: "[&>[role=tab]]:flex-1" },
    },
    // The indicator can move past the first and the last tab. A list that scrolls still cuts
    // it off, together with the tabs outside the view. With `contain-layout`, the browser only
    // paints that part. Without it, the page or a box around the tabs would scroll for a moment.
    fits: { true: { list: "overflow-visible contain-layout" } },
  },
});

/** The props of `Tabs`. */
export interface TabsProps
  extends Styled<
    Omit<
      BaseTabs.Root.Props,
      "value" | "defaultValue" | "onValueChange" | "onChange"
    >,
    "root" | "list" | "indicator"
  > {
  value?: string;
  defaultValue?: string;
  /** Receives the event and the name of the chosen tab. */
  onChange?: (event: Event, value: string) => void;
  /** The `Tab`s. */
  tabs: ReactNode;
  /** The name of the row of tabs for a screen reader. */
  "aria-label"?: string;
  /** `fullWidth` shares the width between the tabs. */
  variant?: "standard" | "fullWidth";
  color?: Color;
  /** The `TabPanel`s. */
  children?: ReactNode;
}

/** Shows one of several views. `tabs` holds the `Tab`s, and the children are the `TabPanel`s. */
export default function Tabs(inProps: TabsProps) {
  const {
    tabs,
    onChange,
    variant = "standard",
    color = "primary",
    "aria-label": label,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Tabs", inProps);
  const { listRef, fits } = useTabsFit();
  const slot = useSlotClasses(
    "Tabs",
    styles,
    { className, classes },
    { variant, color, orientation: props.orientation, fits },
  );
  // The last tab that `onChange` received since a pointer went down.
  const reportedRef = useRef<string | null>(null);
  return (
    <BaseTabs.Root
      {...props}
      onValueChange={(value, details) => {
        // Base UI also picks the first tab by itself, and null if there is no tab to pick.
        if (value == null || details.reason === "initial") return;
        const name = String(value);
        // A press of a pointer focuses a tab and then clicks it. If the app keeps the old value,
        // Base UI reports both. The click of a key or a screen reader has a `detail` of 0.
        const { event } = details;
        const isPointerClick = event instanceof MouseEvent && event.detail > 0;
        if (isPointerClick && reportedRef.current === name) return;
        reportedRef.current = name;
        onChange?.(event, name);
      }}
      className={slot.root}
    >
      <BaseTabs.List
        ref={listRef}
        aria-label={label}
        activateOnFocus
        onPointerDownCapture={() => {
          reportedRef.current = null;
        }}
        className={slot.list}
      >
        {tabs}
        <BaseTabs.Indicator className={slot.indicator} />
      </BaseTabs.List>
      {children}
    </BaseTabs.Root>
  );
}

const tabStyles = createStyles({
  slots: {
    root: `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 px-4 text-sm font-(weight:--label-weight) whitespace-nowrap text-muted outline-none transition-colors hover:text-ink focus-visible:bg-ink/8 data-active:text-(--tone-text) data-disabled:pointer-events-none data-disabled:opacity-50 ${ICON_BESIDE_TEXT}`,
  },
});

/** The props of `Tab`. */
export interface TabProps
  extends Styled<Omit<BaseTabs.Tab.Props, "children">, "root"> {
  /** The name of the tab. The `TabPanel` with the same name belongs to it. */
  value: string;
  label: ReactNode;
  icon?: ReactNode;
}

/** The button of one view. */
export function Tab(inProps: TabProps) {
  const {
    label,
    icon = null,
    className,
    classes,
    ...props
  } = useThemeProps("Tab", inProps);
  const slot = useSlotClasses("Tab", tabStyles, { className, classes }, {});
  return (
    <BaseTabs.Tab {...props} className={slot.root}>
      {icon}
      {label}
    </BaseTabs.Tab>
  );
}

/** The props of `TabPanel`. */
export interface TabPanelProps {
  /** The name of the `Tab` that shows this view. */
  value: string;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

const panelStyles = createStyles({
  slots: { root: "min-w-0 flex-1 outline-none" },
});

/** One view of `Tabs`. */
export function TabPanel(inProps: TabPanelProps) {
  const { className, classes, ...props } = useThemeProps("TabPanel", inProps);
  const slot = useSlotClasses(
    "TabPanel",
    panelStyles,
    { className, classes },
    {},
  );
  return <BaseTabs.Panel {...props} className={slot.root} />;
}

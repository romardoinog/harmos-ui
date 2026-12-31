import { Children, type ComponentProps, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { COLLAPSIBLE_PANEL, FOCUS_RING, ICON_SIZE } from "../utils/classes";
import CircularProgress from "./CircularProgress";

import { CheckIcon, ChevronDownIcon, ErrorIcon } from "../utils/icons";

/** The steps of an agent or a job, in their order. Its children are `TraceItem`s. */
const Trace = createPart(
  "Trace",
  "ol",
  "flex w-full min-w-0 flex-col",
  // Safari with VoiceOver reads a list without numbers as no list, so the role is explicit.
  "list",
);
export default Trace;

const styles = createStyles({
  slots: {
    root: "flex min-w-0 gap-1.5 text-sm",
    // `group-last` would match each step around this one, so a `Trace` inside the last step would
    // lose its lines. This class, and the one of the content below, look at the own `li` only.
    line: "my-1 w-px flex-1 bg-line [li:last-child>div>&]:hidden",
    icon: `grid h-6 w-4 shrink-0 place-items-center text-base text-muted ${ICON_SIZE}`,
    title:
      "min-h-6 min-w-0 leading-6 font-(weight:--label-weight) wrap-anywhere",
    description: "text-sm text-muted wrap-anywhere",
    details: COLLAPSIBLE_PANEL,
  },
  variants: {
    status: {
      done: {},
      running: { icon: "text-ink" },
      error: { icon: "text-stop" },
      pending: { title: "text-muted" },
    },
    expandable: {
      true: {
        // The icon grows with the title, so both stay on one line.
        icon: "pointer-coarse:h-11",
        title: `group/title flex max-w-full items-center gap-1.5 rounded-lg text-start transition-colors hover:text-muted motion-reduce:transition-none pointer-coarse:min-h-11 ${FOCUS_RING}`,
      },
    },
  },
});

/** How far a step is. */
export type TraceStatus = "done" | "running" | "error" | "pending";

const STATUS_ICONS: Readonly<Record<TraceStatus, ReactNode>> = {
  done: <CheckIcon />,
  running: <CircularProgress aria-hidden="true" color="inherit" size="1em" />,
  error: <ErrorIcon />,
  pending: (
    <span
      aria-hidden="true"
      className="circle size-2 border border-current opacity-70"
    />
  ),
};

const STATUS_LABELS: Readonly<Record<TraceStatus, string>> = {
  done: "Done",
  running: "Running",
  error: "Error",
  pending: "Pending",
};

/** The props of `TraceItem`. */
export interface TraceItemProps
  extends Styled<
    Omit<ComponentProps<"li">, "title" | "onChange">,
    "root" | "line" | "icon" | "title" | "description" | "details"
  > {
  title: ReactNode;
  /** Shown below the title, also while the details are closed. */
  description?: ReactNode;
  /** Shown in place of the icon of the status. */
  icon?: ReactNode;
  /**
   * How far the step is. It sets the icon and its name for a screen reader. It is `done` by
   * default.
   */
  status?: TraceStatus;
  /** The name of each status for a screen reader. */
  statusLabels?: Partial<Record<TraceStatus, string>>;
  /** Details that open below the title. */
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onChange?: (event: Event, open: boolean) => void;
}

/** One step of a `Trace`. With children, its title is a button that shows them. */
export function TraceItem(inProps: TraceItemProps) {
  const {
    title,
    description = null,
    icon = null,
    status = "done",
    statusLabels,
    children = null,
    open,
    defaultOpen,
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("TraceItem", inProps);
  // `toArray` leaves out null and false, so `{hasLog && <Log />}` gives no empty details.
  const isExpandable = Children.toArray(children).length > 0;
  const slot = useSlotClasses(
    "TraceItem",
    styles,
    { className, classes },
    { status, expandable: isExpandable },
  );
  const text =
    description == null ? null : (
      <div className={slot.description}>{description}</div>
    );
  return (
    <li {...props} className={slot.root}>
      <div className="relative flex shrink-0 flex-col items-center">
        <span className={slot.icon}>{icon ?? STATUS_ICONS[status]}</span>
        <span className="sr-only">
          {statusLabels?.[status] ?? STATUS_LABELS[status]}
        </span>
        <span aria-hidden="true" className={slot.line} />
      </div>
      <div className="min-w-0 flex-1 pb-4 [li:last-child>&]:pb-0">
        {isExpandable ? (
          <Collapsible.Root
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={(isOpen, { event }) => onChange?.(event, isOpen)}
          >
            <Collapsible.Trigger className={slot.title}>
              <span className="min-w-0">{title}</span>
              <ChevronDownIcon className="shrink-0 text-base text-muted transition-transform group-data-panel-open/title:rotate-180 motion-reduce:transition-none" />
            </Collapsible.Trigger>
            {text}
            <Collapsible.Panel className={slot.details}>
              <div className="pt-2">{children}</div>
            </Collapsible.Panel>
          </Collapsible.Root>
        ) : (
          <>
            <div className={slot.title}>{title}</div>
            {text}
          </>
        )}
      </div>
    </li>
  );
}

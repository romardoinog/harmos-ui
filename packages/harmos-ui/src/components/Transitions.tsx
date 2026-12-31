import { type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";

import joinClasses from "../utils/joinClasses";

/** The props that every transition shares. */
export interface TransitionProps {
  /** Shows or hides the children. */
  in: boolean;
  children: ReactNode;
  /** Keeps hidden children in the page, so that their state stays. */
  keepMounted?: boolean;
  className?: string;
}

/**
 * Makes a transition from classes. The panel of a `Collapsible` keeps its children until the
 * closing classes have run, and then removes them.
 */
function createTransition(classNames: string) {
  return function Transition({
    in: isShown,
    children,
    keepMounted = false,
    className,
  }: TransitionProps) {
    return (
      <Collapsible.Root open={isShown}>
        <Collapsible.Panel
          keepMounted={keepMounted}
          className={joinClasses(
            "duration-200 motion-reduce:transition-none",
            classNames,
            className,
          )}
        >
          {children}
        </Collapsible.Panel>
      </Collapsible.Root>
    );
  };
}

/** Fades its children in and out. */
export const Fade = createTransition(
  "transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0",
);

/** Fades its children while they grow a little. */
export const Grow = createTransition(
  "origin-top transition-[opacity,scale] data-starting-style:scale-90 data-starting-style:opacity-0 data-ending-style:scale-90 data-ending-style:opacity-0",
);

/** Grows its children from a point. */
export const Zoom = createTransition(
  "transition-[scale] data-starting-style:scale-0 data-ending-style:scale-0",
);

/** Slides its children up from below. */
export const Slide = createTransition(
  "transition-[opacity,translate] data-starting-style:translate-y-full data-starting-style:opacity-0 data-ending-style:translate-y-full data-ending-style:opacity-0",
);

/** Opens its children to their height. */
export const Collapse = createTransition(
  "h-(--collapsible-panel-height) overflow-hidden transition-[height] data-starting-style:h-0 data-ending-style:h-0",
);

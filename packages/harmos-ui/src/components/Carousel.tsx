import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactNode,
} from "react";

import useCarouselScroll from "../hooks/useCarouselScroll";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import CarouselControls from "../utils/CarouselControls";
import { FOCUS_RING } from "../utils/classes";
import getResponsiveVars, { type Responsive } from "../utils/getResponsiveVars";
import toSpacing from "../utils/toSpacing";
import { useDirection } from "./DirectionProvider";

const styles = createStyles({
  slots: {
    // `relative` holds the hidden status text, which could make a scroll area around it longer.
    root: "relative flex w-full min-w-0 flex-col gap-3",
    viewport: `relative grid snap-mandatory gap-(--slide-gap) scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden ${FOCUS_RING}`,
    slide: "min-h-0 min-w-0 snap-start",
    arrow: "border border-line",
    dots: "flex min-w-0 flex-wrap items-center justify-center",
    // The button is larger than the dot, so that a finger hits it.
    dot: `grid h-6 w-5 place-items-center rounded-lg before:circle before:size-2 before:bg-ink/25 before:transition-colors hover:before:bg-ink/50 aria-[current]:before:bg-ink pointer-coarse:h-11 pointer-coarse:w-7 motion-reduce:before:transition-none ${FOCUS_RING}`,
  },
  variants: {
    orientation: {
      // Every slide is a column of one row. `--columns-*` holds the width of the columns.
      horizontal: {
        viewport:
          "snap-x overflow-x-auto overflow-y-hidden overscroll-x-contain responsive-columns",
        arrow: "rtl:-scale-x-100",
      },
      vertical: {
        viewport:
          "h-80 snap-y grid-cols-1 grid-rows-(--rows-xs) overflow-x-hidden overflow-y-auto sm:grid-rows-(--rows-sm) md:grid-rows-(--rows-md) lg:grid-rows-(--rows-lg) xl:grid-rows-(--rows-xl)",
        arrow: "rotate-90",
      },
    },
  },
});

type Slot = "root" | "viewport" | "slide" | "arrow" | "dots" | "dot";

/** The props of `Carousel`. */
export interface CarouselProps
  extends Styled<Omit<ComponentProps<"section">, "onChange">, Slot> {
  /** The name of the carousel for a screen reader. */
  "aria-label": string;
  /** The slides, one per child. */
  children: ReactNode;
  /** A `vertical` carousel is 20rem high. Change it with `classes={{ viewport: "h-96" }}`. */
  orientation?: "horizontal" | "vertical";
  /** The slides in view. It can differ per breakpoint, and `1.2` shows a part of the next one. */
  slidesPerView?: Responsive<number>;
  /** The room between the slides, in steps of 4px. */
  spacing?: number;
  /** Goes from the last slide to the first one, and back. */
  loop?: boolean;
  /** The slide at the start of the view. The first one is 0. */
  index?: number;
  /** The slide that the carousel starts with if there is no `index`. It is 0 by default. */
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /**
   * Leaves out the two arrow buttons. A swipe and the arrow keys still work. It is off by
   * default.
   */
  hideArrows?: boolean;
  /**
   * Shows one dot for each slide that the view can start with. A press on a dot goes there. It is
   * off by default.
   */
  showDots?: boolean;
  /**
   * The name of the button that goes back, for a screen reader. It is "Previous slide" by
   * default.
   */
  previousLabel?: string;
  /** The name of the button that goes on, for a screen reader. It is "Next slide" by default. */
  nextLabel?: string;
  /**
   * The name of a slide for a screen reader, which also says it after a person moves to the
   * slide. The first index is 0.
   */
  slideLabel?: (index: number, count: number) => string;
}

/** `0, 3 → "1 of 3"` */
function getSlideText(index: number, count: number) {
  return `${index + 1} of ${count}`;
}

/** Returns the slides, and the key of the first one. A text or an empty row has no key. */
function getSlides(children: ReactNode) {
  // `toArray` leaves out the children that render nothing.
  const slides = Children.toArray(children);
  const [first] = slides;
  const firstKey = isValidElement(first) ? first.key : null;
  return { slides, firstKey };
}

/**
 * The size of each slide: the viewport without its gaps, divided by the slides in view. Tailwind
 * cannot write a class for a number that it learns at run time, so the classes read variables.
 */
function getTrackVars(
  slidesPerView: Responsive<number>,
  spacing: number,
  count: number,
  isVertical: boolean,
): Record<string, string> {
  const property = isVertical ? "rows" : "columns";
  const toTracks = (inView: number) =>
    `repeat(${count}, calc((100% - var(--slide-gap) * ${inView - 1}) / ${inView}))`;
  return {
    "--slide-gap": toSpacing(spacing),
    ...getResponsiveVars(property, slidesPerView, toTracks),
  };
}

interface SlideProps {
  label: string;
  className: string;
  children: ReactNode;
}

function Slide({ label, className, children }: SlideProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields.
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={label}
      className={className}
    >
      {children}
    </div>
  );
}

interface ViewportProps extends ComponentProps<"div"> {
  slides: ReadonlyArray<ReactNode>;
  slideLabel: (index: number, count: number) => string;
  slideClassName: string;
}

/** The scroll area. It takes the focus, so it is a group with a name. */
const Viewport = ({
  slides,
  slideLabel,
  slideClassName,
  ...props
}: ViewportProps) => {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields.
    <div {...props} role="group">
      {Children.map(slides, (slide, i) => (
        <Slide label={slideLabel(i, slides.length)} className={slideClassName}>
          {slide}
        </Slide>
      ))}
    </div>
  );
};

/** Slides in a row. A finger swipes them, and the arrow keys move the focused row. */
export default function Carousel(inProps: CarouselProps) {
  const {
    "aria-label": label,
    children,
    orientation = "horizontal",
    slidesPerView = 1,
    spacing = 4,
    loop = false,
    index,
    defaultIndex = 0,
    onChange,
    hideArrows = false,
    showDots = false,
    previousLabel = "Previous slide",
    nextLabel = "Next slide",
    slideLabel = getSlideText,
    className,
    classes,
    ...props
  } = useThemeProps("Carousel", inProps);
  const overrides = { className, classes };
  const slot = useSlotClasses("Carousel", styles, overrides, { orientation });
  const isVertical = orientation === "vertical";
  const isRtl = useDirection() === "rtl";
  const { slides, firstKey } = getSlides(children);
  const count = slides.length;
  const place = { count, index, defaultIndex, loop, isVertical, isRtl };
  const scroll = useCarouselScroll({ ...place, firstKey, onChange });
  const { current, last } = scroll;
  const status = scroll.isMovedByPerson ? slideLabel(current, count) : null;
  const labels = { previousLabel, nextLabel, slideLabel };
  const controls = { ...labels, count, current, last, loop, hideArrows };
  return (
    <section
      {...props}
      aria-label={label}
      aria-roledescription="carousel"
      className={slot.root}
    >
      <Viewport
        {...scroll.viewportProps}
        aria-label={label}
        slides={slides}
        slideLabel={slideLabel}
        slideClassName={slot.slide}
        className={slot.viewport}
        style={getTrackVars(slidesPerView, spacing, count, isVertical)}
      />
      <CarouselControls
        {...controls}
        showDots={showDots}
        slot={slot}
        onStep={scroll.step}
        onPick={scroll.goTo}
      />
      <span role="status" className="sr-only">
        {status}
      </span>
    </section>
  );
}

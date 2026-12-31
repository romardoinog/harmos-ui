import IconButton from "../components/IconButton";

import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

interface CarouselControlsProps {
  count: number;
  current: number;
  /** The last slide that the viewport can start with. */
  last: number;
  loop: boolean;
  hideArrows: boolean;
  showDots: boolean;
  previousLabel: string;
  nextLabel: string;
  slideLabel: (index: number, count: number) => string;
  onStep: (by: 1 | -1) => void;
  onPick: (index: number) => void;
  slot: Readonly<Record<"arrow" | "dots" | "dot", string>>;
}

/** The row below the slides of a `Carousel`: the arrows, with the dots between them. */
export default function CarouselControls({
  current,
  last,
  loop,
  hideArrows,
  showDots,
  onStep,
  onPick,
  slot,
  ...props
}: CarouselControlsProps) {
  if (hideArrows && !showDots) return null;
  // Without slides, `last` is still 0.
  const length = props.count === 0 ? 0 : last + 1;
  const stops = Array.from({ length }, (_, stop) => stop);
  return (
    <div className="flex items-center justify-center gap-2">
      {hideArrows ? null : (
        <IconButton
          aria-label={props.previousLabel}
          disabled={last === 0 || (!loop && current === 0)}
          onClick={() => onStep(-1)}
          className={slot.arrow}
        >
          <ChevronLeftIcon />
        </IconButton>
      )}
      {showDots ? (
        <div className={slot.dots}>
          {stops.map((stop) => (
            <button
              key={stop}
              type="button"
              aria-label={props.slideLabel(stop, props.count)}
              aria-current={stop === current ? "true" : undefined}
              onClick={() => onPick(stop)}
              className={slot.dot}
            />
          ))}
        </div>
      ) : null}
      {hideArrows ? null : (
        <IconButton
          aria-label={props.nextLabel}
          disabled={last === 0 || (!loop && current === last)}
          onClick={() => onStep(1)}
          className={slot.arrow}
        >
          <ChevronRightIcon />
        </IconButton>
      )}
    </div>
  );
}

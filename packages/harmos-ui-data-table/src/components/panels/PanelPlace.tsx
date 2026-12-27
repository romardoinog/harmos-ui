import { useHeadSizes } from "../grid/head-sizes";

/** Marks the place below the titles where a dropdown without a button stands. */
export const PANEL_PLACE_ATTRIBUTE = "data-panel-place";

/**
 * An invisible box over the titles. A dropdown stands at it and not at the titles, because they
 * leave the page while every column is hidden.
 */
export default function PanelPlace() {
  const { totalHeight } = useHeadSizes();
  return (
    <span
      {...{ [PANEL_PLACE_ATTRIBUTE]: "" }}
      aria-hidden="true"
      className="pointer-events-none invisible absolute inset-x-0 top-0"
      style={{ height: totalHeight }}
    />
  );
}

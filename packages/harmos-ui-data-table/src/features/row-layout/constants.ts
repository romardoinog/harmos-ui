import { type Density } from "./types";

/** What each density multiplies the height of the rows and of the column titles with. */
export const DENSITY_FACTORS = {
  compact: 0.7,
  standard: 1,
  comfortable: 1.3,
} as const satisfies Record<Density, number>;

/** In pixels, before the density. */
export const DEFAULT_ROW_HEIGHT = 44;

/** The height of a detail panel in pixels, also of an `auto` one that is not measured yet. */
export const DEFAULT_PANEL_HEIGHT = 500;

/** How far outside of the view rows and columns render, in pixels. */
export const DEFAULT_BUFFER_PX = 150;

/** In pixels. A narrower table shows each row as a card. */
export const CARD_LAYOUT_WIDTH = 672;

/** In pixels. A narrower table is about as wide as a phone, so its bars show fewer parts. */
export const NARROW_TABLE_WIDTH = 480;

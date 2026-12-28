/** One quarter of the letter H, in a box of 512 by 512. The other three are its mirror images. */
export const LOGO_QUARTER =
  "M31 0h86a31 31 0 0 1 31 31v156a10 10 0 0 1-10 10H92a30 30 0 0 0-30 30v9a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10V31A31 31 0 0 1 31 0Z";

/** The bar of the letter H, with a square hole, in the same box. */
export const LOGO_BAR =
  "M184 169h144a14 14 0 0 1 14 14v24a12 12 0 0 0 12 12h62a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12h-62a12 12 0 0 0-12 12v24a14 14 0 0 1-14 14H184a14 14 0 0 1-14-14v-24a12 12 0 0 0-12-12H96a12 12 0 0 1-12-12v-50a12 12 0 0 1 12-12h62a12 12 0 0 0 12-12v-24a14 14 0 0 1 14-14Zm41 40a16 16 0 0 0-16 16v62a16 16 0 0 0 16 16h62a16 16 0 0 0 16-16v-62a16 16 0 0 0-16-16Z";

/** The transform that turns the first quarter into each of the four. */
export const LOGO_MIRRORS = {
  topLeft: "matrix(1 0 0 1 0 0)",
  topRight: "matrix(-1 0 0 1 512 0)",
  bottomLeft: "matrix(1 0 0 -1 0 512)",
  bottomRight: "matrix(-1 0 0 -1 512 512)",
} as const;

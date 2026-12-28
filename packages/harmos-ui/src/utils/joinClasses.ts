import { extendTailwindMerge } from "tailwind-merge";

/**
 * Joins classes. A later Tailwind class removes an earlier one that sets the same thing. This
 * includes the `responsive-*` and `tone-*` classes of `styles.css`, so `gap-4` removes
 * `responsive-gap`.
 * A `backdrop-blur-*` class of the app also removes `card-filter` and `overlay-filter`.
 */
const joinClasses = extendTailwindMerge<"tone">({
  extend: {
    classGroups: {
      tone: [{ tone: [() => true] }],
      gap: ["responsive-gap"],
      "flex-direction": ["responsive-direction"],
      "grid-cols": ["responsive-columns"],
      "col-start-end": ["responsive-span"],
      columns: ["responsive-count"],
      "backdrop-filter": ["card-filter", "overlay-filter"],
    },
    conflictingClassGroups: { "backdrop-blur": ["backdrop-filter"] },
  },
});

export default joinClasses;

import { BACKDROP } from "./classes";

/** The look that every window over the page shares, for `createStyles`. */
export const DIALOG_STYLES = {
  slots: {
    // The same layer as a popover: the part that opens last stands last in the page, and wins.
    backdrop: `${BACKDROP} z-50`,
    // On a phone the window stands at the bottom, near the thumb. From `sm` up it is centred.
    viewport:
      "fixed inset-0 z-50 flex items-end justify-center overflow-hidden p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6",
    // A form around the parts of a dialog takes over its column, so the content still scrolls.
    root: "flex max-h-full w-full flex-col overflow-hidden [&>form]:flex [&>form]:min-h-0 [&>form]:grow [&>form]:flex-col rounded-3xl border border-edge bg-overlay text-ink shadow-(--overlay-shadow) overlay-filter outline-none transition-[opacity,translate,scale] duration-200 data-starting-style:translate-y-4 data-starting-style:opacity-0 data-ending-style:translate-y-4 data-ending-style:opacity-0 motion-reduce:transition-none",
  },
  variants: {
    maxWidth: {
      xs: { root: "sm:max-w-sm" },
      sm: { root: "sm:max-w-lg" },
      md: { root: "sm:max-w-3xl" },
      lg: { root: "sm:max-w-5xl" },
      xl: { root: "sm:max-w-7xl" },
    },
  },
} as const;

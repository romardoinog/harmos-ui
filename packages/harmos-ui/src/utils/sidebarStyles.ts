import createStyles from "../theme/createStyles";

/** The look of a `Sidebar`: the box of a wide screen, and nearly nothing for the drawer of a phone. */
const sidebarStyles = createStyles({
  slots: {
    root: "[--sidebar-width:16rem]",
    header: "shrink-0 p-3",
    content:
      "flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-2",
    footer: "shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
  },
  variants: {
    // The drawer of a phone brings its own box. `max-md:hidden` hides the bar until the page
    // knows the width, because a server renders the bar for every screen.
    isPhone: {
      false: {
        root: "sticky top-0 flex h-dvh w-(--sidebar-width) shrink-0 flex-col overflow-hidden text-ink transition-[width,margin] duration-200 max-md:hidden motion-reduce:transition-none",
      },
    },
    // An avatar of 32px then has its centre on the line of the item icons, open and closed.
    collapsible: { icon: { header: "ps-3.5", footer: "ps-3.5" } },
    isIconOnly: { true: { content: "[scrollbar-width:none]" } },
  },
  compoundVariants: [
    // While the bar closes, its content leaves over the outer edge. A bar that closes to its icons
    // leaves this out, because its icons stay in view at that edge.
    {
      when: { isPhone: false, side: "left", collapsible: "offcanvas" },
      classes: { root: "items-end" },
    },
    {
      when: { isPhone: false, side: "right" },
      classes: { root: "order-last items-start" },
    },
    {
      when: { isPhone: false, variant: "sidebar", side: "left" },
      classes: { root: "border-e border-line bg-card" },
    },
    {
      when: { isPhone: false, variant: "sidebar", side: "right" },
      classes: { root: "border-s border-line bg-card" },
    },
    {
      when: { isPhone: false, variant: "floating" },
      classes: {
        root: "top-2 m-2 h-[calc(100dvh-1rem)] rounded-3xl border border-line bg-card shadow-sm",
      },
    },
    // The width includes the borders. Each variant adds its own, so that an icon has the same room
    // on both sides.
    {
      when: { isPhone: false, isIconOnly: true, variant: "inset" },
      classes: { root: "w-15" },
    },
    {
      when: { isPhone: false, isIconOnly: true, variant: "sidebar" },
      classes: { root: "w-[calc(3.75rem+var(--default-border-width))]" },
    },
    {
      when: { isPhone: false, isIconOnly: true, variant: "floating" },
      classes: { root: "w-[calc(3.75rem+2*var(--default-border-width))]" },
    },
    {
      when: { isPhone: false, isHidden: true },
      classes: { root: "mx-0 w-0 border-0" },
    },
  ],
});

export default sidebarStyles;

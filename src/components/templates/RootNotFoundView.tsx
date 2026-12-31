import NotFoundView from "./NotFoundView";

/** The "not found" page outside the frame of the docs pages. It adds the target of the skip link, which `DocsLayout` adds inside the frame. */
export default function RootNotFoundView() {
  return (
    // A `div` and not a `main`, because `NotFoundView` takes a `main` around it for the frame of a docs page.
    <div
      // The skip link in `SiteLayout` leads to this id.
      id="content"
      // Without it, the element takes no focus, and the skip link would only scroll.
      tabIndex={-1}
      className="scroll-mt-16 focus-visible:outline-none"
    >
      <NotFoundView />
    </div>
  );
}

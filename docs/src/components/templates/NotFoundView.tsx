import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import BrokenLogo from "../atoms/BrokenLogo";

/** Shown for an address that has no page. */
export default function NotFoundView() {
  return (
    // The least height is the one of the screen between the app bar and the footer. A screen that is as high
    // as the content then needs no scroll. The rule takes off the largest heights: 4rem and a line of 1px for
    // the app bar, and 5rem more for the padding of `main` in the frame of a docs page. From `lg` up, the
    // sidebar of that frame keeps the page higher than the screen.
    <div className="mx-auto flex min-h-[calc(100dvh-4rem-1px-var(--site-footer-height))] max-w-lg flex-col items-center justify-center gap-4 px-4 py-10 text-center in-[main]:min-h-[calc(100dvh-9rem-1px-var(--site-footer-height))] in-[main]:p-0">
      <title>Page not found | HARMOS UI</title>
      <BrokenLogo className="w-full max-w-96" />
      <Typography variant="overline" color="primary">
        Error 404
      </Typography>
      <Typography variant="h3" render={<h1 />} className="text-balance">
        This page does not exist
      </Typography>
      <Typography color="muted" className="text-balance">
        The address may be old. The search finds every page.
      </Typography>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button variant="contained" render={<Link to="/" />}>
          Go to the start page
        </Button>
        <Button variant="outlined" render={<Link to="/components" />}>
          See all components
        </Button>
      </div>
    </div>
  );
}

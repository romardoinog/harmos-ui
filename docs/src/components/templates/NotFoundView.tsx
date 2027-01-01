import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import BrokenLogo from "../atoms/BrokenLogo";

/** Shown for an address that has no page. */
export default function NotFoundView() {
  return (
    // The least height is the one of the screen between the app bar and the footer, so the page is exactly one
    // screen high. `--app-bar` is the height of the app bar without its line of 1px, and `--main-pad` is the
    // padding of `main` in the frame of a docs page.
    <div className="mx-auto flex min-h-[calc(100dvh-var(--app-bar)-var(--main-pad)-1px-var(--site-footer-height))] max-w-lg flex-col items-center justify-center gap-4 px-4 py-10 text-center [--app-bar:3.5rem] [--main-pad:0px] in-[main]:p-0 in-[main]:[--main-pad:4rem] sm:[--app-bar:4rem] lg:in-[main]:[--main-pad:4.5rem]">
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

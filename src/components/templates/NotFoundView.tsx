import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

/** Shown for an address that has no page. */
export default function NotFoundView() {
  return (
    // The frame of a docs page has a `main` with its own room. For an unknown address there is none.
    <div className="flex flex-col items-start gap-4 not-in-[main]:mx-auto not-in-[main]:max-w-7xl not-in-[main]:px-4 not-in-[main]:py-14 not-in-[main]:sm:px-8">
      <title>Page not found | Harmos UI</title>
      <Typography variant="h3" render={<h1 />}>
        This page does not exist
      </Typography>
      <Typography color="muted">
        The address may be old. The menu and the search list every page.
      </Typography>
      <Button variant="contained" render={<Link to="/" />}>
        Go to the start page
      </Button>
    </div>
  );
}

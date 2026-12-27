import { Button, Typography } from "@romardoinog/harmos-ui";

/** Shown when a page fails, for example when the browser cannot load its code. */
export default function ErrorView() {
  return (
    // The frame of a docs page has a `main` with its own room. Outside it there is none.
    <div className="flex flex-col items-start gap-4 not-in-[main]:mx-auto not-in-[main]:max-w-7xl not-in-[main]:px-4 not-in-[main]:py-14 not-in-[main]:sm:px-8">
      <title>Page not loaded | Harmos UI</title>
      <Typography variant="h3" render={<h1 />}>
        This page did not load
      </Typography>
      <Typography color="muted">
        The connection may be down, or the site may have a new version.
      </Typography>
      <Button variant="contained" onClick={() => window.location.reload()}>
        Load the page again
      </Button>
    </div>
  );
}

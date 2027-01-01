import { Typography } from "@romardoinog/harmos-ui";

import { COPYRIGHT_YEAR } from "../../constants/site";
import Logo from "../atoms/Logo";

/** The logo in its tile beside the name of the brand, as both footers of the site show it. */
export function FooterBrand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center gap-2 whitespace-nowrap font-heading ${className}`}
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10">
        <Logo className="size-3.5" />
      </span>
      HARMOS UI
    </span>
  );
}

/** The simple footer of a page: a line, then the brand and the copyright. `className` sets the width of the line and the row. */
export default function PageFooter({ className = "" }: { className?: string }) {
  return (
    // The least height is a setting in `styles.css`, because `NotFoundView` takes it off the height of the screen.
    <footer className="min-h-(--site-footer-height) px-4 pb-8 sm:px-8 lg:px-12">
      <Typography
        variant="body2"
        color="muted"
        render={<div />}
        className={`mx-auto w-full ${className}`}
      >
        {/* The line is on an inner element, because `className` can hold end padding for the page navigation, and a border on that element spans the padding too. */}
        <div className="border-t border-line pt-4">
          <div className="flex min-h-8 items-center justify-between gap-6">
            <FooterBrand />
            <span className="text-end">{`© ${COPYRIGHT_YEAR}. All rights reserved.`}</span>
          </div>
        </div>
      </Typography>
    </footer>
  );
}

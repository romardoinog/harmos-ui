import { Typography } from "@romardoinog/harmos-ui";

import { COPYRIGHT_YEAR } from "../../constants/site";
import Logo from "../atoms/Logo";

/** The logo in its tile beside the name of the brand, as both footers of the site show it. */
export function FooterBrand({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 whitespace-nowrap ${className}`}>
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10">
        <Logo className="size-3.5" />
      </span>
      HARMOS UI
    </span>
  );
}

/** The simple footer of a page: the brand and the copyright. `className` sets the width of the row inside it. */
export default function PageFooter({ className = "" }: { className?: string }) {
  return (
    // The least height is a setting in `styles.css`, because `NotFoundView` takes it off the height of the screen.
    <footer className="flex min-h-(--site-footer-height) items-center border-t border-line px-4 py-6 sm:px-8 lg:px-12">
      <Typography
        variant="body2"
        color="muted"
        render={<div />}
        className={`mx-auto flex w-full items-center justify-between gap-6 ${className}`}
      >
        <FooterBrand />
        <span className="text-end">{`© ${COPYRIGHT_YEAR}. All rights reserved.`}</span>
      </Typography>
    </footer>
  );
}

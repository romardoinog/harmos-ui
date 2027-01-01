import { Typography } from "@romardoinog/harmos-ui";

import { COPYRIGHT_YEAR } from "../../constants/site";
import Logo from "../atoms/Logo";

/** The logo in its tile beside the name of the brand. `size="small"` is for the simple footer of a page. */
export function FooterBrand({
  className = "",
  size = "default",
}: {
  className?: string;
  size?: "default" | "small";
}) {
  const isSmall = size === "small";

  return (
    <span
      className={`flex items-center gap-2 whitespace-nowrap font-heading ${className}`}
    >
      <span
        className={`grid shrink-0 place-items-center rounded-lg bg-ink/10 ${isSmall ? "size-5" : "size-7"}`}
      >
        <Logo className={isSmall ? "size-2.5" : "size-3.5"} />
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
        className={`mx-auto w-full text-[0.6875rem]/5 ${className}`}
      >
        {/* The line is on an inner element, because `className` can hold end padding for the page navigation, and a border on that element spans the padding too. */}
        <div className="border-t border-line pt-4">
          <div className="flex min-h-5 items-center justify-between gap-6">
            <FooterBrand size="small" className="font-bold" />
            <span className="text-end font-bold uppercase">{`© ${COPYRIGHT_YEAR}. All rights reserved.`}</span>
          </div>
        </div>
      </Typography>
    </footer>
  );
}

import { COPYRIGHT_YEAR } from "../../constants/site";
import Logo from "../atoms/Logo";

const BRAND_SIZE_CLASSES = {
  small: { tile: "size-5", logo: "size-2.5", text: "" },
  default: { tile: "size-7", logo: "size-3.5", text: "" },
  large: { tile: "size-9", logo: "size-5.25", text: "text-3xl" },
} as const;

interface FooterBrandProps {
  className?: string;
  /** Sets the size of the tile and the logo. `large` also enlarges the name. */
  size?: "small" | "default" | "large";
}

/** The logo in its tile beside the name of the brand. `size="large"` is for the footer of the start page, and `size="small"` for the simple footer of a page. */
export function FooterBrand({
  className = "",
  size = "default",
}: FooterBrandProps) {
  const { tile, logo, text } = BRAND_SIZE_CLASSES[size];

  return (
    <span
      className={`flex items-center gap-2 whitespace-nowrap font-heading ${text} ${className}`}
    >
      <span
        className={`grid shrink-0 place-items-center rounded-lg bg-ink/10 ${tile}`}
      >
        <Logo className={logo} />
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
      <div
        className={`mx-auto w-full text-[0.6875rem]/5 text-muted ${className}`}
      >
        {/* The line is on an inner element, because `className` can hold end padding for the page navigation, and a border on that element spans the padding too. */}
        <div className="border-t border-line pt-4">
          <div className="flex items-center justify-between gap-4">
            <FooterBrand size="small" className="font-bold" />
            <span className="text-end font-bold uppercase">{`© ${COPYRIGHT_YEAR}. All rights reserved.`}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

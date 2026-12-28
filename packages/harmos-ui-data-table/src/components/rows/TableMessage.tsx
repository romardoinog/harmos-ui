import { type ReactNode } from "react";

/** The props of `TableMessage`. */
export interface TableMessageProps {
  /** What the person reads below the picture. */
  text: ReactNode;
  /** What the person can do about it, for example a `Button`. It stands below the text. */
  children?: ReactNode;
  /** Leaves out the picture, for example in a low box. */
  hidePicture?: boolean;
}

/** An empty table in the grey of the theme. The text says everything, so a screen reader skips it. */
const Picture = () => (
  <svg
    data-table-picture=""
    aria-hidden="true"
    viewBox="0 0 120 84"
    width="120"
    height="84"
    fill="none"
    strokeLinecap="round"
    className="stroke-ink/30"
  >
    <rect
      x="18"
      y="10"
      width="84"
      height="64"
      rx="10"
      strokeWidth="1.5"
      className="fill-ink/4"
    />
    <path d="M18 28h84" strokeWidth="1.5" />
    <path d="M28 19h18M56 19h12M78 19h14" strokeWidth="4" />
    {/* The dashes show where the cells of three rows would be. */}
    <path
      d="M28 40h22M60 40h32M28 51h16M60 51h24M28 62h26M60 62h18"
      strokeWidth="3"
      strokeDasharray="3 6"
    />
  </svg>
);

/**
 * A picture of an empty table with a text below it. The table shows it if it has no rows to show, and an
 * app can use it for its own state, also outside of a table. The text takes the size and the colour around it.
 */
export default function TableMessage({
  text,
  children,
  hidePicture = false,
}: TableMessageProps) {
  return (
    <div className="grid justify-items-center gap-3 text-center text-balance">
      {hidePicture ? null : <Picture />}
      <div>{text}</div>
      {children}
    </div>
  );
}

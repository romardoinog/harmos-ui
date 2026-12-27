import { type ComponentProps } from "react";

/** One quarter of the letter H. The other three are its mirror images. */
const QUARTER =
  "M31 0h86a31 31 0 0 1 31 31v156a10 10 0 0 1-10 10H92a30 30 0 0 0-30 30v9a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10V31A31 31 0 0 1 31 0Z";

/** The bar of the letter H, with a square hole. */
const BAR =
  "M184 169h144a14 14 0 0 1 14 14v24a12 12 0 0 0 12 12h62a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12h-62a12 12 0 0 0-12 12v24a14 14 0 0 1-14 14H184a14 14 0 0 1-14-14v-24a12 12 0 0 0-12-12H96a12 12 0 0 1-12-12v-50a12 12 0 0 1 12-12h62a12 12 0 0 0 12-12v-24a14 14 0 0 1 14-14Zm41 40a16 16 0 0 0-16 16v62a16 16 0 0 0 16 16h62a16 16 0 0 0 16-16v-62a16 16 0 0 0-16-16Z";

/** The logo of Harmos UI. It is a decoration, so the link or the text around it carries the name. */
export default function Logo(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" {...props}>
      <g fill="#6176fc">
        <path d={QUARTER} />
        <path d={QUARTER} transform="matrix(-1 0 0 1 512 0)" />
        <path d={QUARTER} transform="matrix(1 0 0 -1 0 512)" />
        <path d={QUARTER} transform="matrix(-1 0 0 -1 512 512)" />
      </g>
      <path className="fill-(--logo-bar)" fillRule="evenodd" d={BAR} />
    </svg>
  );
}

import { Typography } from "@romardoinog/harmos-ui";

const VARIANTS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "subtitle1",
  "subtitle2",
  "body1",
  "body2",
  "button",
  "caption",
  "overline",
] as const;

export default function Variants() {
  return (
    <div className="flex w-full flex-col gap-3">
      {VARIANTS.map((variant) => (
        <Typography key={variant} variant={variant} render={<p />}>
          {variant}
        </Typography>
      ))}
    </div>
  );
}

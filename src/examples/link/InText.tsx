import { Link, Typography } from "@romardoinog/harmos-ui";

export default function InText() {
  return (
    <Typography>
      You can change every prop of this component. The{" "}
      <Link href="#api" underline="always">
        list of props
      </Link>{" "}
      is at the end of the page.
    </Typography>
  );
}

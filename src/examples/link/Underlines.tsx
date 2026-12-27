import { Link } from "@romardoinog/harmos-ui";

export default function Underlines() {
  return (
    <>
      <Link href="#api" underline="hover">
        Hover
      </Link>
      <Link href="#api" underline="always">
        Always
      </Link>
      <Link href="#api" underline="none">
        None
      </Link>
    </>
  );
}

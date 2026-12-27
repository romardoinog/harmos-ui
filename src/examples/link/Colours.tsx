import { Link } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <>
      <Link href="#api">Primary</Link>
      <Link href="#api" color="secondary">
        Secondary
      </Link>
      <Link href="#api" color="success">
        Success
      </Link>
      <Link href="#api" color="error">
        Error
      </Link>
      <span className="text-muted">
        <Link href="#api" color="inherit" underline="always">
          Inherit
        </Link>
      </span>
    </>
  );
}

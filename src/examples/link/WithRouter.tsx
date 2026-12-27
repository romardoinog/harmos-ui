import { Link } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

export default function WithRouter() {
  return (
    <>
      <Link render={<RouterLink to="/" activeOptions={{ exact: true }} />}>
        Start page
      </Link>
      <Link
        render={
          <RouterLink to="/components/$slug" params={{ slug: "button" }} />
        }
      >
        Button
      </Link>
    </>
  );
}

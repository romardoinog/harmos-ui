import { Breadcrumbs, Link } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

export default function Path() {
  return (
    <Breadcrumbs>
      <Link render={<RouterLink to="/" activeOptions={{ exact: true }} />}>
        Start
      </Link>
      <Link
        render={<RouterLink to="/components/$slug" params={{ slug: "link" }} />}
      >
        Link
      </Link>
      <span>Breadcrumbs</span>
    </Breadcrumbs>
  );
}

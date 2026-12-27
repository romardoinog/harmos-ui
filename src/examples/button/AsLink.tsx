import { Button } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

export default function AsLink() {
  return (
    <>
      <Button
        variant="outlined"
        href="https://github.com/romardoinog/harmos-ui"
      >
        Open GitHub
      </Button>
      <Button render={<Link to="/" />}>Go to the start page</Button>
    </>
  );
}

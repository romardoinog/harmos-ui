import { Typography } from "@romardoinog/harmos-ui";

export default function Elements() {
  return (
    <div className="flex w-full flex-col gap-3">
      <Typography variant="h4">An h4 that looks like an h4</Typography>
      <Typography variant="h6" render={<h4 />}>
        An h4 that looks like an h6
      </Typography>
      <Typography variant="h4" render={<p />}>
        A paragraph that looks like an h4
      </Typography>
    </div>
  );
}

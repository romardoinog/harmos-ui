import { Skeleton, Typography } from "@romardoinog/harmos-ui";

export default function TextSize() {
  return (
    <div className="grid w-full max-w-md grid-cols-2 items-center gap-4">
      <Typography variant="h4" render={<p />}>
        Title
      </Typography>
      <Typography variant="h4" render={<div />}>
        <Skeleton />
      </Typography>
      <Typography>Text</Typography>
      <Typography render={<div />}>
        <Skeleton />
      </Typography>
    </div>
  );
}

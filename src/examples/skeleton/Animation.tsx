import { Skeleton } from "@romardoinog/harmos-ui";

export default function Animation() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Skeleton animation="pulse" />
      <Skeleton animation="none" />
    </div>
  );
}

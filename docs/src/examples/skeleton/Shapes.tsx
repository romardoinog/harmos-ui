import { Skeleton } from "@romardoinog/harmos-ui";

export default function Shapes() {
  return (
    <>
      <Skeleton variant="text" width={120} />
      <Skeleton variant="circular" width={48} height={48} />
      <Skeleton variant="rounded" width={120} height={64} />
      <Skeleton variant="rectangular" width={120} height={64} />
    </>
  );
}

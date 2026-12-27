import { CircularProgress } from "@romardoinog/harmos-ui";

export default function CircleSizes() {
  return (
    <>
      <CircularProgress size={20} aria-label="Loading, small" />
      <CircularProgress aria-label="Loading, default size" />
      <CircularProgress size={64} aria-label="Loading, large" />
      <CircularProgress
        size={64}
        thickness={2}
        aria-label="Loading, thin line"
      />
    </>
  );
}

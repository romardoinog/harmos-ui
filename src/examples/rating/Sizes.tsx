import { Rating } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <>
      <Rating size="small" defaultValue={3} aria-label="Small rating" />
      <Rating size="medium" defaultValue={3} aria-label="Medium rating" />
      <Rating size="large" defaultValue={3} aria-label="Large rating" />
    </>
  );
}

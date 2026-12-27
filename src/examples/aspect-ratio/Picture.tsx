import { AspectRatio } from "@romardoinog/harmos-ui";

export default function Picture() {
  return (
    <AspectRatio className="max-w-md rounded-2xl border border-line">
      <img src="/images/sea.svg" alt="The sea in the evening" />
    </AspectRatio>
  );
}

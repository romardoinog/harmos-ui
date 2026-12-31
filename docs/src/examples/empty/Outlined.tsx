import { Button, Empty } from "@romardoinog/harmos-ui";

import { ImagePlus } from "lucide-react";

export default function Outlined() {
  return (
    <Empty
      variant="outlined"
      icon={<ImagePlus />}
      title="No pictures"
      description="Add up to ten pictures of the book."
      className="mx-auto max-w-md"
    >
      <Button variant="outlined">Choose pictures</Button>
    </Empty>
  );
}

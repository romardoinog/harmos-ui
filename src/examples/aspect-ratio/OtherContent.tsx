import { AspectRatio } from "@romardoinog/harmos-ui";

import { ImageOff } from "lucide-react";

export default function OtherContent() {
  return (
    <AspectRatio
      ratio={4 / 3}
      className="max-w-xs rounded-2xl border border-line bg-panel"
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted">
        <ImageOff />
        This book has no picture
      </div>
    </AspectRatio>
  );
}

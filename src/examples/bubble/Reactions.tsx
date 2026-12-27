import { Bubble } from "@romardoinog/harmos-ui";

import { Heart, ThumbsUp } from "lucide-react";

export default function Reactions() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Bubble
        reactions={
          <>
            <ThumbsUp role="img" aria-label="Likes" className="size-3" />3
          </>
        }
      >
        The new shelf is ready.
      </Bubble>
      <Bubble
        align="end"
        variant="filled"
        color="primary"
        reactions={
          <>
            <Heart role="img" aria-label="Hearts" className="size-3" />1
          </>
        }
      >
        It looks great. Thank you!
      </Bubble>
    </div>
  );
}

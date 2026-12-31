import { useState } from "react";
import { IconButton } from "@romardoinog/harmos-ui";

import { Heart } from "lucide-react";

export default function Favourite() {
  const [isFavourite, setIsFavourite] = useState(true);
  return (
    <IconButton
      size="large"
      color={isFavourite ? "error" : "secondary"}
      aria-label="Favourite"
      aria-pressed={isFavourite}
      onClick={() => setIsFavourite(!isFavourite)}
    >
      <Heart fill={isFavourite ? "currentColor" : "none"} />
    </IconButton>
  );
}

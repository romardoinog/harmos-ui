import { useState } from "react";
import { IconButton, Item } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { House, Star } from "lucide-react";

export default function Links() {
  const [isSaved, setIsSaved] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Item
        variant="outlined"
        title="GitHub"
        description="Opens another site"
        render={<a href="https://github.com/romardoinog/harmos-ui" />}
      />
      <Item
        variant="outlined"
        icon={<House />}
        title="Start page"
        description="A link with a button beside it"
        render={<Link to="/" />}
        actions={
          <IconButton
            aria-label="Save the start page"
            aria-pressed={isSaved}
            onClick={() => setIsSaved(!isSaved)}
          >
            <Star fill={isSaved ? "currentColor" : "none"} />
          </IconButton>
        }
      />
    </div>
  );
}

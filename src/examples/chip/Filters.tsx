import { useState } from "react";
import { Chip, Typography } from "@romardoinog/harmos-ui";

const GENRES = ["All", "Novel", "Poetry", "History"] as const;

export default function Filters() {
  const [chosen, setChosen] = useState<string>("All");
  return (
    <>
      {GENRES.map((genre) => (
        <Chip
          key={genre}
          label={genre}
          color="primary"
          variant={genre === chosen ? "filled" : "outlined"}
          onClick={() => setChosen(genre)}
        />
      ))}
      <Typography
        variant="body2"
        color="muted"
        role="status"
        className="w-full"
      >
        Chosen filter: {chosen}
      </Typography>
    </>
  );
}

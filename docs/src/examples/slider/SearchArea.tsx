import { useState } from "react";
import { Slider } from "@romardoinog/harmos-ui";

export default function SearchArea() {
  const [distance, setDistance] = useState(5);
  const [searched, setSearched] = useState(5);
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Slider
        label={`Distance: ${distance} km`}
        min={1}
        max={20}
        value={distance}
        onChange={(_, value) => setDistance(value)}
        onChangeCommitted={(_, value) => setSearched(value)}
      />
      <p className="text-sm text-muted">
        The list shows the places within {searched} km.
      </p>
    </div>
  );
}

import { useState } from "react";
import { Button, Marker } from "@romardoinog/harmos-ui";

import { Check } from "lucide-react";

export default function Loading() {
  const [isSearching, setIsSearching] = useState(true);
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <Marker loading={isSearching} icon={<Check />}>
        {isSearching ? "Searching the notes" : "Found four notes"}
      </Marker>
      <Button
        variant="outlined"
        size="small"
        onClick={() => setIsSearching(!isSearching)}
      >
        {isSearching ? "End the search" : "Search again"}
      </Button>
    </div>
  );
}

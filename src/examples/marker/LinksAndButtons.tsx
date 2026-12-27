import { useState } from "react";
import { Bubble, Marker } from "@romardoinog/harmos-ui";

import { ChevronUp, Image } from "lucide-react";

export default function LinksAndButtons() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {isOpen ? (
        <Bubble>We meet at the harbour.</Bubble>
      ) : (
        <Marker
          icon={<ChevronUp />}
          render={<button type="button" onClick={() => setIsOpen(true)} />}
        >
          Show one older message
        </Marker>
      )}
      <Bubble>Look for the blue boat.</Bubble>
      <Marker
        variant="outlined"
        icon={<Image />}
        render={<a href="/images/sea.svg" />}
      >
        Dan shared a picture
      </Marker>
    </div>
  );
}

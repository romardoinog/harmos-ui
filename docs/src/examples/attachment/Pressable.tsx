import { useState } from "react";
import {
  Attachment,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from "@romardoinog/harmos-ui";

import { Star } from "lucide-react";

export default function Pressable() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  return (
    <>
      <Attachment
        image="/images/city.svg"
        imageAlt="Houses of a city"
        title="city.svg"
        description="Opens a preview"
        onClick={() => setIsOpen(true)}
        actions={
          <IconButton
            size="small"
            aria-label="Add city.svg to the favourites"
            aria-pressed={isSaved}
            onClick={() => setIsSaved(!isSaved)}
          >
            <Star fill={isSaved ? "currentColor" : "none"} />
          </IconButton>
        }
      />
      <Attachment
        image="/images/sea.svg"
        imageAlt="The sea in the evening"
        title="sea.svg"
        description="Opens the file"
        href="/images/sea.svg"
      />
      <Dialog open={isOpen} onClose={() => setIsOpen(false)} maxWidth="sm">
        <DialogTitle>city.svg</DialogTitle>
        <DialogContent>
          <img
            src="/images/city.svg"
            alt="Houses of a city"
            className="w-full rounded-xl"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

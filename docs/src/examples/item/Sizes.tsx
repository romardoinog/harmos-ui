import { Item } from "@romardoinog/harmos-ui";

import { BookOpen } from "lucide-react";

const SIZES = ["small", "medium", "large"] as const;

export default function Sizes() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {SIZES.map((size) => (
        <Item
          key={size}
          size={size}
          variant="outlined"
          icon={<BookOpen />}
          title="Emma"
          description={`An item with the size ${size}`}
        />
      ))}
    </div>
  );
}

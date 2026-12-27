import { Avatar, Item } from "@romardoinog/harmos-ui";

import { CalendarDays } from "lucide-react";

export default function Pictures() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Item
        variant="outlined"
        icon={<CalendarDays />}
        title="Meeting"
        description="Friday, 15 January 2027"
      />
      <Item
        variant="outlined"
        image={<Avatar>AC</Avatar>}
        title="Ana Cruz"
        description="Editor"
      />
      <Item
        variant="outlined"
        image={<img src="/images/hill.svg" alt="Blue hills below the sun" />}
        title="Walk up the hill"
        description="Two hours, for beginners"
      />
    </div>
  );
}

import { Marker } from "@romardoinog/harmos-ui";

import { CalendarDays, Lock, UserPlus } from "lucide-react";

export default function Icons() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker icon={<UserPlus />}>Ben joined the chat</Marker>
      <Marker variant="outlined" icon={<Lock />}>
        This chat is private
      </Marker>
      <Marker variant="divider" icon={<CalendarDays />}>
        15 January
      </Marker>
    </div>
  );
}

import { Avatar, Bubble, Marker, Message } from "@romardoinog/harmos-ui";

import { UserPlus } from "lucide-react";

export default function InChat() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Marker variant="divider">Today</Marker>
      <Message align="end">
        <Bubble variant="filled" color="primary">
          I added Carla. She knows the way.
        </Bubble>
      </Message>
      <Marker icon={<UserPlus />}>Carla joined the chat</Marker>
      <Message
        avatar={
          <Avatar size="small" alt="Carla Santos">
            CS
          </Avatar>
        }
      >
        <Bubble>Hello! The path starts behind the school.</Bubble>
      </Message>
      <Marker loading>Carla is typing</Marker>
    </div>
  );
}

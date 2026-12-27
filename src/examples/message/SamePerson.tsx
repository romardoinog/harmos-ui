import { Avatar, Bubble, Message, MessageGroup } from "@romardoinog/harmos-ui";

const CARLA = (
  <Avatar size="small" alt="Carla Santos">
    CS
  </Avatar>
);

export default function SamePerson() {
  return (
    <MessageGroup className="max-w-lg">
      <Message avatar={CARLA} header="Carla Santos">
        <Bubble>I finished the list for the trip.</Bubble>
      </Message>
      <Message avatar={CARLA}>
        <Bubble>We need two tents and one lamp.</Bubble>
      </Message>
      <Message avatar={CARLA} footer="14:20">
        <Bubble>Can you bring the lamp?</Bubble>
      </Message>
    </MessageGroup>
  );
}

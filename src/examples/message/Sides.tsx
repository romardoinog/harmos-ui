import { Avatar, Bubble, Message } from "@romardoinog/harmos-ui";

export default function Sides() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Message
        avatar={
          <Avatar size="small" alt="Ana Cruz">
            AC
          </Avatar>
        }
      >
        <Bubble>Do you still have the book about birds?</Bubble>
      </Message>
      <Message align="end">
        <Bubble variant="filled" color="primary">
          Yes. I can bring it on Friday.
        </Bubble>
      </Message>
    </div>
  );
}

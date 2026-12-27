import { Avatar, Bubble, Message } from "@romardoinog/harmos-ui";

export default function HeaderAndFooter() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Message
        avatar={
          <Avatar size="small" alt="Ben Reyes">
            BR
          </Avatar>
        }
        header="Ben Reyes"
        footer="9:02"
      >
        <Bubble>The meeting starts at ten, not at nine.</Bubble>
      </Message>
      <Message align="end" footer="9:05, read">
        <Bubble variant="filled" color="primary">
          Thank you. I will tell the others.
        </Bubble>
      </Message>
    </div>
  );
}

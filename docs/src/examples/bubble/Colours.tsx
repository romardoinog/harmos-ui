import { Bubble } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble variant="filled" color="primary">
        I sent the order this morning.
      </Bubble>
      <Bubble color="success">The order has arrived.</Bubble>
      <Bubble color="warning">The order is one day late.</Bubble>
      <Bubble variant="outlined" color="error">
        We could not send this message.
      </Bubble>
    </div>
  );
}

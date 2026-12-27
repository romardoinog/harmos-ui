import { Bubble, BubbleGroup } from "@romardoinog/harmos-ui";

export default function OnePerson() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <BubbleGroup>
        <Bubble>I am at the market.</Bubble>
        <Bubble>They have fresh mangoes today.</Bubble>
        <Bubble>How many do you want?</Bubble>
      </BubbleGroup>
      <BubbleGroup>
        <Bubble align="end" variant="filled" color="primary">
          Six, please.
        </Bubble>
        <Bubble align="end" variant="filled" color="primary">
          And some rice.
        </Bubble>
      </BubbleGroup>
    </div>
  );
}

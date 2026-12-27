import { Bubble } from "@romardoinog/harmos-ui";

export default function Sides() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble>Is the library open on Sunday?</Bubble>
      <Bubble align="end" variant="filled" color="primary">
        Yes, from ten to four.
      </Bubble>
    </div>
  );
}

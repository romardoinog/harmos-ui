import { Bubble } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble variant="soft">Soft: the train leaves at noon.</Bubble>
      <Bubble variant="filled">Filled: the train leaves at noon.</Bubble>
      <Bubble variant="outlined">Outlined: the train leaves at noon.</Bubble>
      <Bubble variant="text">Text: the train leaves at noon.</Bubble>
    </div>
  );
}

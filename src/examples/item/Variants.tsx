import { Item } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Item title="Text" description="No frame and no background" />
      <Item
        variant="outlined"
        title="Outlined"
        description="A line around the item"
      />
      <Item variant="filled" title="Filled" description="A quiet background" />
    </div>
  );
}

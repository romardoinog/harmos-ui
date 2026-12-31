import { Slider } from "@romardoinog/harmos-ui";

export default function ColoursAndSizes() {
  return (
    <>
      <Slider
        size="small"
        color="secondary"
        label="Small"
        defaultValue={30}
        className="max-w-sm"
      />
      <Slider
        size="medium"
        color="success"
        label="Medium"
        defaultValue={60}
        className="max-w-sm"
      />
    </>
  );
}

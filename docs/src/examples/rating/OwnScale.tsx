import { Rating } from "@romardoinog/harmos-ui";

export default function OwnScale() {
  return (
    <>
      <span className="text-sm font-medium">How hard was the hike?</span>
      <Rating
        aria-label="How hard was the hike?"
        max={3}
        color="error"
        defaultValue={2}
        getLabelText={(value, max) => `Level ${value} of ${max}`}
      />
    </>
  );
}

import { Kbd } from "@romardoinog/harmos-ui";

import { ArrowBigUp, CornerDownLeft } from "lucide-react";

export default function Keys() {
  return (
    <>
      <Kbd>K</Kbd>
      <Kbd>Esc</Kbd>
      <Kbd>
        <ArrowBigUp /> Shift
      </Kbd>
      <Kbd>
        Enter <CornerDownLeft />
      </Kbd>
    </>
  );
}

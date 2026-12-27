import { useState } from "react";
import { Bubble, Button } from "@romardoinog/harmos-ui";

const START = "The walk begins at the old bridge and follows the river north.";
const REST =
  "After two hours, you reach a small lake. Bring water and a hat, because there is no shade on the last part. The bus back leaves at five from the car park.";

export default function ShowMore() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="w-full max-w-md">
      <Bubble>
        <p>{isOpen ? `${START} ${REST}` : START}</p>
        <Button
          size="small"
          variant="outlined"
          className="mt-2"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? "Show less" : "Show more"}
        </Button>
      </Bubble>
    </div>
  );
}

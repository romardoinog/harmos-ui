import { useState } from "react";
import { Badge, Button, IconButton } from "@romardoinog/harmos-ui";

import { ShoppingCart } from "lucide-react";

export default function ChangingCount() {
  const [count, setCount] = useState(1);
  return (
    <>
      <Badge badgeContent={count} color="error">
        <IconButton aria-label={`Cart, ${count} books`}>
          <ShoppingCart />
        </IconButton>
      </Badge>
      <Button variant="outlined" onClick={() => setCount(count + 1)}>
        Add a book
      </Button>
      <Button
        disabled={count === 0}
        // A press can turn this button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setCount(count - 1)}
      >
        Remove a book
      </Button>
    </>
  );
}

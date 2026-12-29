import { createContext } from "react";

import { type ButtonVariant } from "../components/Button";
import { type Color, type ControlSize } from "../theme/types";

/** What a `ButtonGroup` gives to each button in it. It is null outside a group. */
const ButtonGroupContext = createContext<{
  variant: ButtonVariant;
  color: Color;
  size: ControlSize;
} | null>(null);

export default ButtonGroupContext;

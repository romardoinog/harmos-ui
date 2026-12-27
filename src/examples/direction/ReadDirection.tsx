import { useState } from "react";
import {
  Button,
  DirectionProvider,
  FormControlLabel,
  Switch,
  useDirection,
} from "@romardoinog/harmos-ui";

import { ArrowLeft, ArrowRight } from "lucide-react";

function NextButton() {
  const direction = useDirection();
  const Arrow = direction === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <Button variant="contained" endIcon={<Arrow />}>
      Next
    </Button>
  );
}

export default function ReadDirection() {
  const [isRtl, setIsRtl] = useState(false);
  const direction = isRtl ? "rtl" : "ltr";
  return (
    <>
      <FormControlLabel
        label="Right to left"
        control={
          <Switch
            checked={isRtl}
            onChange={(_, checked) => setIsRtl(checked)}
          />
        }
      />
      <DirectionProvider direction={direction}>
        <div dir={direction}>
          <NextButton />
        </div>
      </DirectionProvider>
    </>
  );
}

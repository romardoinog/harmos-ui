import { useState } from "react";
import {
  Backdrop,
  CircularProgress,
  FormControlLabel,
  Switch,
} from "@romardoinog/harmos-ui";

export default function OneBlock() {
  const [isLoading, setIsLoading] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <FormControlLabel
        label="Loading"
        control={
          <Switch
            checked={isLoading}
            onChange={(_, checked) => setIsLoading(checked)}
          />
        }
      />
      <div className="relative overflow-hidden rounded-2xl border border-line">
        <img src="/images/hill.svg" alt="A hill below the sun" />
        <Backdrop open={isLoading} className="absolute z-10">
          <CircularProgress color="inherit" aria-label="Loading the picture" />
        </Backdrop>
      </div>
    </div>
  );
}

import { useState } from "react";
import { IconButton, TextField } from "@romardoinog/harmos-ui";

import { Eye, EyeOff, Search } from "lucide-react";

export default function Adornments() {
  const [isShown, setIsShown] = useState(false);
  return (
    <>
      <TextField
        type="search"
        label="Search"
        startAdornment={<Search className="text-muted" />}
        className="max-w-52"
      />
      <TextField
        label="Weight"
        inputMode="decimal"
        endAdornment={<span className="text-muted">kg</span>}
        className="max-w-52"
      />
      <TextField
        type={isShown ? "text" : "password"}
        label="Password"
        autoComplete="new-password"
        endAdornment={
          <IconButton
            size="small"
            edge="end"
            aria-label="Show the password"
            aria-pressed={isShown}
            onClick={() => setIsShown(!isShown)}
          >
            {isShown ? <EyeOff /> : <Eye />}
          </IconButton>
        }
        className="max-w-52"
      />
    </>
  );
}

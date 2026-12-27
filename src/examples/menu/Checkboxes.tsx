import { useState } from "react";
import {
  Button,
  Menu,
  MenuCheckboxItem,
  Typography,
} from "@romardoinog/harmos-ui";

export default function Checkboxes() {
  const [hasAuthor, setHasAuthor] = useState(true);
  const [hasYear, setHasYear] = useState(false);
  return (
    <>
      <Menu trigger={<Button variant="outlined">Details</Button>}>
        <MenuCheckboxItem
          checked={hasAuthor}
          onChange={(_, checked) => setHasAuthor(checked)}
        >
          Author
        </MenuCheckboxItem>
        <MenuCheckboxItem
          checked={hasYear}
          onChange={(_, checked) => setHasYear(checked)}
        >
          Year
        </MenuCheckboxItem>
      </Menu>
      <Typography>
        Emma
        {hasAuthor ? ", Jane Austen" : null}
        {hasYear ? ", 1815" : null}
      </Typography>
    </>
  );
}

import {
  Button,
  Checkbox,
  Drawer,
  DrawerClose,
  FormControlLabel,
  Typography,
} from "@romardoinog/harmos-ui";

import { ListFilter } from "lucide-react";

const GENRES = ["Novels", "Poems", "History", "Travel"] as const;

export default function Filters() {
  return (
    <Drawer
      anchor="bottom"
      aria-label="Filters"
      trigger={
        <Button variant="outlined" startIcon={<ListFilter />}>
          Filters
        </Button>
      }
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 p-5">
        <Typography variant="h6" render={<h4 />}>
          Kind of book
        </Typography>
        {GENRES.map((genre) => (
          <FormControlLabel
            key={genre}
            label={genre}
            control={<Checkbox defaultChecked={genre === "Novels"} />}
          />
        ))}
        <DrawerClose render={<Button variant="contained" fullWidth />}>
          Show the books
        </DrawerClose>
      </div>
    </Drawer>
  );
}

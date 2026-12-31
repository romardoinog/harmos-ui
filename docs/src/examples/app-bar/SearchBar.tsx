import { AppBar, TextField, Toolbar, Typography } from "@romardoinog/harmos-ui";

import { Search } from "lucide-react";

export default function SearchBar() {
  return (
    <div className="w-full">
      <AppBar position="static">
        <Toolbar variant="dense" className="justify-between gap-4">
          <Typography variant="subtitle1">Recipes</Typography>
          <TextField
            type="search"
            size="small"
            aria-label="Search the recipes"
            placeholder="Search"
            startAdornment={<Search />}
            className="max-w-56"
          />
        </Toolbar>
      </AppBar>
    </div>
  );
}

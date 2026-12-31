import {
  Button,
  CommandDialog,
  type CommandGroup,
  useSnackbar,
} from "@romardoinog/harmos-ui";

import { BookOpen, Search, Settings, Users } from "lucide-react";

const PAGES: ReadonlyArray<CommandGroup> = [
  {
    label: "Pages",
    options: [
      { value: "books", label: "Books", icon: <BookOpen /> },
      { value: "readers", label: "Readers", icon: <Users /> },
      { value: "settings", label: "Settings", icon: <Settings /> },
    ],
  },
];

export default function InWindow() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <CommandDialog
      aria-label="Pages of the library"
      trigger={
        <Button variant="outlined" startIcon={<Search />}>
          Find a page
        </Button>
      }
      groups={PAGES}
      onSelect={({ label }) =>
        enqueueSnackbar({ message: `You chose ${label}.` })
      }
    />
  );
}

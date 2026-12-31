# Harmos UI examples

Copy the example that is closest to your screen, then change the content. No example sets a colour, a corner or a font.

## A form with errors

- The `Card` is the `<form>`. `noValidate` turns off the messages of the browser, so check the format too, and not only an empty field.
- An error is in the `helperText` of its field. It goes away when the person corrects the value.
- After a failed submit, the focus moves to the first wrong field.
- A `Button` submits the form only with `type="submit"`.
- `minDate` can be picked too. If the end must be a later day, for example for nights in a hotel, pass the day after the start and check `end <= start`.
- Here, Cancel empties the form. If the app has a page to go back to, go there.

```tsx
import { type SyntheticEvent, useState } from "react";
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Checkbox,
  Container,
  DatePicker,
  FormControlLabel,
  Grid,
  NumberField,
  Select,
  type SelectOption,
  Stack,
  TextField,
  Typography,
  useSnackbar,
} from "@romardoinog/harmos-ui";

type Category = "travel" | "food";

const CATEGORIES = [
  { value: "travel", label: "Travel" },
  { value: "food", label: "Food" },
] as const satisfies ReadonlyArray<SelectOption<Category>>;

const EMPTY_EXPENSE = {
  email: "",
  category: null as Category | null,
  start: null as Date | null,
  end: null as Date | null,
  people: 1 as number | null,
  isBillable: false,
};

function getErrors({ email, category, start, end, people }: typeof EMPTY_EXPENSE) {
  return {
    email: /^\S+@\S+\.\S+$/.test(email) ? null : "Enter an email address.",
    category: category == null ? "Choose a category." : null,
    start: start == null ? "Pick the first day." : null,
    end:
      end == null || (start != null && end < start)
        ? "Pick a last day that is not before the first day."
        : null,
    people: people == null ? "Enter the number of people." : null,
  };
}

export default function ExpensePage() {
  const [expense, setExpense] = useState(EMPTY_EXPENSE);
  const [showErrors, setShowErrors] = useState(false);
  const { enqueueSnackbar } = useSnackbar();
  const errors = getErrors(expense);

  const update = (change: Partial<typeof EMPTY_EXPENSE>) =>
    setExpense((current) => ({ ...current, ...change }));
  const getErrorProps = (name: keyof typeof errors) =>
    showErrors && errors[name] != null
      ? { error: true, helperText: errors[name] }
      : {};
  const reset = () => {
    setExpense(EMPTY_EXPENSE);
    setShowErrors(false);
  };

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.values(errors).some((error) => error != null)) {
      setShowErrors(true);
      const form = event.currentTarget;
      // The fields get `aria-invalid` with the next render.
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    reset();
    enqueueSnackbar({ message: "Expense saved", severity: "success" });
  }

  return (
    <Container maxWidth="sm" className="py-8" render={<main />}>
      <Stack spacing={6}>
        <Typography variant="h4" render={<h1 />}>
          New expense
        </Typography>
        <Card render={<form noValidate onSubmit={handleSubmit} />}>
          <CardHeader title="Details" />
          <CardContent>
            <Stack spacing={4}>
              <TextField
                label="Email"
                type="email"
                required
                value={expense.email}
                onChange={(event) => update({ email: event.target.value })}
                {...getErrorProps("email")}
              />
              <Select
                label="Category"
                required
                placeholder="Choose a category"
                options={CATEGORIES}
                value={expense.category}
                onChange={(_event, category) => update({ category })}
                {...getErrorProps("category")}
              />
              <Grid container spacing={4}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DatePicker
                    label="First day"
                    required
                    value={expense.start}
                    onChange={(start) => update({ start })}
                    {...getErrorProps("start")}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DatePicker
                    label="Last day"
                    required
                    minDate={expense.start ?? undefined}
                    value={expense.end}
                    onChange={(end) => update({ end })}
                    {...getErrorProps("end")}
                  />
                </Grid>
              </Grid>
              <NumberField
                label="People"
                required
                min={1}
                value={expense.people}
                onChange={(_event, people) => update({ people })}
                {...getErrorProps("people")}
              />
              <FormControlLabel
                label="Bill it to the client"
                control={
                  <Checkbox
                    checked={expense.isBillable}
                    onChange={(_event, isBillable) => update({ isBillable })}
                  />
                }
              />
            </Stack>
          </CardContent>
          <CardActions>
            <Button type="submit" variant="contained">
              Save expense
            </Button>
            <Button onClick={reset}>Cancel</Button>
          </CardActions>
        </Card>
      </Stack>
    </Container>
  );
}
```

## A list with a filter and details

- A `Button` in the first cell opens the details. A `TableRow` with `onClick` does not work with a keyboard. The classes of the button line its text up with the header. With `size="small"`, use `-ms-3`.
- On a phone, the second column hides and its value moves below the name.
- Fields fill their parent. In a row, give the short field a width and `md:shrink-0`.
- The `Drawer` has no padding and no title. Give it an `aria-label`, and set its padding once in the `@theme` block of the app: `--drawer-padding: 1.5rem`. For another width of one side only, use a theme `variants` entry with `props: { anchor: "right" }`.
- The `role="status"` around the result tells a screen reader when nothing matches.

```tsx
import { useState } from "react";
import {
  Button,
  Container,
  Drawer,
  DrawerClose,
  Empty,
  Select,
  type SelectOption,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@romardoinog/harmos-ui";

interface Supplier {
  id: string;
  name: string;
  city: string;
}

type CityFilter = "all" | "Cebu" | "Davao";

const CITIES = [
  { value: "all", label: "All cities" },
  { value: "Cebu", label: "Cebu" },
  { value: "Davao", label: "Davao" },
] as const satisfies ReadonlyArray<SelectOption<CityFilter>>;

/** `suppliers` is null while they load. */
export default function SuppliersPage({ suppliers }: { suppliers: ReadonlyArray<Supplier> | null }) {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState<CityFilter>("all");
  // The supplier stays set while the drawer closes, so its text does not disappear.
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const visible = (suppliers ?? []).filter(
    (supplier) =>
      (city === "all" || supplier.city === city) &&
      supplier.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Container maxWidth="lg" className="py-8" render={<main />}>
      <Stack spacing={6}>
        <Typography variant="h4" render={<h1 />}>
          Suppliers
        </Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={4}>
          <TextField
            label="Search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="City"
            options={CITIES}
            value={city}
            onChange={(_event, value) => setCity(value ?? "all")}
            className="md:w-56 md:shrink-0"
          />
        </Stack>
        {suppliers == null ? (
          <Stack spacing={3} role="status" aria-label="The suppliers load">
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
          </Stack>
        ) : (
          <>
            {visible.length === 0 ? null : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell className="hidden md:table-cell">City</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visible.map((supplier) => (
                      <TableRow key={supplier.id}>
                        <TableCell>
                          <Button
                            className="-ms-4 justify-start text-start"
                            onClick={() => {
                              setSelected(supplier);
                              setIsOpen(true);
                            }}
                          >
                            {supplier.name}
                          </Button>
                          <Typography variant="caption" color="muted" className="block md:hidden">
                            {supplier.city}
                          </Typography>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{supplier.city}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <div role="status">
              {visible.length > 0 ? null : (
                <Empty
                  variant="outlined"
                  title="No supplier matches"
                  description="Try another name or another city."
                />
              )}
            </div>
          </>
        )}
      </Stack>
      <Drawer
        anchor="right"
        aria-label="Supplier details"
        open={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <Stack spacing={5}>
          <Typography variant="h6" render={<h2 />}>
            {selected?.name}
          </Typography>
          <Typography variant="body2">{selected?.city}</Typography>
          <DrawerClose render={<Button variant="outlined" />}>Close</DrawerClose>
        </Stack>
      </Drawer>
    </Container>
  );
}
```

## A confirmation before a delete

- Both buttons stand in a `DialogClose`, so both close the window. The `onClick` of the button runs too.
- It also works inside a `Drawer` or a `Dialog`.
- If the row holds the window, the window leaves with the row and does not fade. For a list, keep one `AlertDialog` outside the rows, with `open` and the chosen item in state, as the drawer above does.

```tsx
import {
  AlertDialog,
  Button,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

export default function DeleteSupplier({ name, onDelete }: { name: string; onDelete: () => void }) {
  return (
    <AlertDialog trigger={<Button color="error">Delete</Button>}>
      <DialogTitle>Delete {name}?</DialogTitle>
      <DialogContent>
        <DialogContentText>You cannot undo this.</DialogContentText>
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button />}>Cancel</DialogClose>
        <DialogClose render={<Button variant="contained" color="error" onClick={onDelete} />}>
          Delete
        </DialogClose>
      </DialogActions>
    </AlertDialog>
  );
}
```

## A row of settings

The text stands at the start and the switch at the end. The two classes set only the layout.

```tsx
import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from "@romardoinog/harmos-ui";

export default function PrivacySettings() {
  const [isPublic, setIsPublic] = useState(false);
  return (
    <Card>
      <CardHeader title="Privacy" subheader="A change applies at once." />
      <CardContent>
        <Stack spacing={3}>
          <FormControlLabel
            labelPlacement="start"
            className="w-full justify-between"
            label={
              <Stack>
                <Typography variant="subtitle2" render={<span />}>
                  Public profile
                </Typography>
                <Typography variant="body2" color="muted" render={<span />}>
                  Anyone with the link can see your name.
                </Typography>
              </Stack>
            }
            control={
              <Switch checked={isPublic} onChange={(_event, isOn) => setIsPublic(isOn)} />
            }
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
```

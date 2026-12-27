import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
} from "@romardoinog/harmos-ui";

const LINES = [
  { item: "Notebook", count: 3, price: "₱360" },
  { item: "Pencil", count: 10, price: "₱150" },
  { item: "Eraser", count: 2, price: "₱40" },
] as const;

export default function Totals() {
  return (
    <TableContainer className="max-w-md">
      <Table size="small" aria-label="Order">
        <TableHead>
          <TableRow>
            <TableCell>Item</TableCell>
            <TableCell align="right">Count</TableCell>
            <TableCell align="right">Price</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {LINES.map(({ item, count, price }) => (
            <TableRow key={item}>
              <TableCell>{item}</TableCell>
              <TableCell align="right">{count}</TableCell>
              <TableCell align="right">{price}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell align="right">₱550</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  );
}

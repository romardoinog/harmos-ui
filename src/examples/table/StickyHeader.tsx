import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@romardoinog/harmos-ui";

const ORDERS = Array.from({ length: 20 }, (_, index) => ({
  id: 1001 + index,
  books: (index % 4) + 1,
}));

export default function StickyHeader() {
  return (
    <TableContainer className="max-h-72 max-w-md overflow-y-auto">
      <Table stickyHeader aria-label="Orders">
        <TableHead>
          <TableRow>
            <TableCell>Order</TableCell>
            <TableCell align="right">Books</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {ORDERS.map(({ id, books }) => (
            <TableRow key={id}>
              <TableCell>Order {id}</TableCell>
              <TableCell align="right">{books}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

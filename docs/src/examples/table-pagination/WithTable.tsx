import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TablePagination,
  TableRow,
} from "@romardoinog/harmos-ui";

const TASKS = Array.from({ length: 23 }, (_, index) => `Task ${index + 1}`);

export default function WithTable() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const first = page * rowsPerPage;
  return (
    <div className="flex w-full flex-col gap-3">
      <TableContainer>
        <Table size="small" aria-label="Tasks">
          <TableBody>
            {TASKS.slice(first, first + rowsPerPage).map((task) => (
              <TableRow key={task}>
                <TableCell>{task}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        count={TASKS.length}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[5, 10, 25]}
        onPageChange={setPage}
        onRowsPerPageChange={(size) => {
          setRowsPerPage(size);
          setPage(0);
        }}
      />
    </div>
  );
}

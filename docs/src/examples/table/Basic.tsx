import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@romardoinog/harmos-ui";

const BOOKS = [
  { title: "Emma", author: "Jane Austen", year: 1815 },
  { title: "Dracula", author: "Bram Stoker", year: 1897 },
  { title: "Noli Me Tángere", author: "José Rizal", year: 1887 },
] as const;

export default function Basic() {
  return (
    <TableContainer>
      <Table aria-label="Books">
        <TableHead>
          <TableRow>
            <TableCell>Title</TableCell>
            <TableCell>Author</TableCell>
            <TableCell align="right">Year</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {BOOKS.map(({ title, author, year }) => (
            <TableRow key={title} hover>
              <TableCell>{title}</TableCell>
              <TableCell>{author}</TableCell>
              <TableCell align="right">{year}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
} from "@romardoinog/harmos-ui";

const CITIES = [
  { name: "Manila", people: 1_846_513 },
  { name: "Cebu City", people: 964_169 },
  { name: "Davao City", people: 1_776_949 },
] as const;

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

export default function Sorting() {
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const sign = direction === "asc" ? 1 : -1;
  const cities = [...CITIES].sort((a, b) => (a.people - b.people) * sign);
  return (
    <TableContainer className="max-w-md">
      <Table aria-label="Cities">
        <TableHead>
          <TableRow>
            <TableCell>City</TableCell>
            <TableCell align="right" aria-sort={ARIA_SORT[direction]}>
              <TableSortLabel
                active
                direction={direction}
                onClick={() =>
                  setDirection(direction === "asc" ? "desc" : "asc")
                }
              >
                People
              </TableSortLabel>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {cities.map(({ name, people }) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell align="right">{people.toLocaleString("en")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

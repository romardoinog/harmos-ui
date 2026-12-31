import { useState } from "react";
import { NativeSelect } from "@romardoinog/harmos-ui";

const GENRES = [
  { value: "novel", label: "Novel" },
  { value: "poetry", label: "Poetry" },
  { value: "travel", label: "Travel" },
];

export default function Controlled() {
  const [genre, setGenre] = useState("");
  return (
    <>
      <NativeSelect
        label="Kind of book"
        placeholder="All kinds"
        options={GENRES}
        value={genre}
        onChange={(_, value) => setGenre(value)}
        className="max-w-sm"
      />
      <p className="w-full text-sm text-muted">
        Value: {genre === "" ? "an empty text" : genre}
      </p>
    </>
  );
}

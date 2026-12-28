import { useState } from "react";
import { Button, Rating } from "@romardoinog/harmos-ui";

const WORDS = ["Very bad", "Bad", "Fine", "Good", "Very good"] as const;

export default function Controlled() {
  const [score, setScore] = useState<number | null>(null);
  return (
    <>
      <Rating
        aria-label="Your score for the book"
        value={score}
        onChange={(_, value) => setScore(value)}
      />
      <span className="text-sm text-muted">
        {score == null ? "No score yet" : WORDS[score - 1]}
      </span>
      <Button
        size="small"
        disabled={score == null}
        // A press can turn this button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setScore(null)}
      >
        Clear
      </Button>
    </>
  );
}

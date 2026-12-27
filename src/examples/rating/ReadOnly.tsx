import { Rating } from "@romardoinog/harmos-ui";

const BOOKS = [
  { title: "Emma", score: 4.5, reviews: 128 },
  { title: "Dracula", score: 3.7, reviews: 64 },
] as const;

export default function ReadOnly() {
  return (
    <ul className="flex w-full max-w-sm flex-col gap-4">
      {BOOKS.map(({ title, score, reviews }) => (
        <li key={title} className="flex flex-wrap items-center gap-x-3">
          <span className="w-full font-medium">{title}</span>
          <Rating readOnly size="small" value={score} />
          <span className="text-sm text-muted">
            {score} from {reviews} reviews
          </span>
        </li>
      ))}
    </ul>
  );
}

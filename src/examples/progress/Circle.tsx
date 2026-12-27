import { CircularProgress } from "@romardoinog/harmos-ui";

export default function Circle() {
  return (
    <>
      <CircularProgress aria-label="Loading the books" />
      <CircularProgress color="secondary" aria-label="Loading the tasks" />
      <CircularProgress color="success" aria-label="Loading the orders" />
    </>
  );
}

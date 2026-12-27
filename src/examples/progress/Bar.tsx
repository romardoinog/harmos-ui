import { LinearProgress } from "@romardoinog/harmos-ui";

export default function Bar() {
  return (
    <div className="flex w-full flex-col gap-6">
      <LinearProgress aria-label="Loading the books" />
      <LinearProgress value={40} aria-label="Sending the files" />
      <LinearProgress value={90} color="warning" aria-label="Used space" />
    </div>
  );
}

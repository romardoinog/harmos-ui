import { Marker } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker variant="text">Ana changed the name of the chat</Marker>
      <Marker variant="outlined">Only members can write here</Marker>
      <Marker variant="divider">15 January</Marker>
    </div>
  );
}

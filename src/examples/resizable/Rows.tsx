import {
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
} from "@romardoinog/harmos-ui";

export default function Rows() {
  return (
    <ResizableGroup
      orientation="vertical"
      className="h-72 rounded-2xl border border-line bg-card"
    >
      <ResizablePanel defaultSize={60} minSize={25} className="p-4">
        Map
      </ResizablePanel>
      <ResizableHandle withGrip aria-label="Resize the map" />
      <ResizablePanel defaultSize={40} minSize={25} className="p-4">
        Places near you
      </ResizablePanel>
    </ResizableGroup>
  );
}

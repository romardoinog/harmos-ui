import {
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
} from "@romardoinog/harmos-ui";

export default function Closing() {
  return (
    <ResizableGroup className="h-56 rounded-2xl border border-line bg-card">
      <ResizablePanel collapsible defaultSize={35} minSize={25}>
        <p className="p-4">Folders</p>
      </ResizablePanel>
      <ResizableHandle withGrip aria-label="Resize or close the folders" />
      <ResizablePanel defaultSize={65} minSize={30} className="p-4">
        Messages
      </ResizablePanel>
    </ResizableGroup>
  );
}

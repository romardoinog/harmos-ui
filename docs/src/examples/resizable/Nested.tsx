import {
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
} from "@romardoinog/harmos-ui";

export default function Nested() {
  return (
    <ResizableGroup className="h-80 rounded-2xl border border-line bg-card">
      <ResizablePanel defaultSize={35} minSize={25} className="p-4">
        Files
      </ResizablePanel>
      <ResizableHandle withGrip aria-label="Resize the list of files" />
      <ResizablePanel defaultSize={65} minSize={30}>
        <ResizableGroup orientation="vertical">
          <ResizablePanel defaultSize={70} minSize={25} className="p-4">
            Text
          </ResizablePanel>
          <ResizableHandle withGrip aria-label="Resize the text" />
          <ResizablePanel defaultSize={30} minSize={20} className="p-4">
            Comments
          </ResizablePanel>
        </ResizableGroup>
      </ResizablePanel>
    </ResizableGroup>
  );
}

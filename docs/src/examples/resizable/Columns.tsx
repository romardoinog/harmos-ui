import {
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
} from "@romardoinog/harmos-ui";

export default function Columns() {
  return (
    <ResizableGroup className="h-56 rounded-2xl border border-line bg-card">
      <ResizablePanel defaultSize={35} minSize={25} className="p-4">
        Books
      </ResizablePanel>
      <ResizableHandle aria-label="Resize the list of books" />
      <ResizablePanel defaultSize={65} minSize={30} className="p-4">
        The text of the book
      </ResizablePanel>
    </ResizableGroup>
  );
}

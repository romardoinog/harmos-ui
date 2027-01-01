import { SKIP_TARGET, SKIP_TARGET_CLASS } from "../../constants/skipTarget";
import PageFooter from "../molecules/PageFooter";
import NotFoundView from "./NotFoundView";

/** The "not found" page outside the frame of the docs pages. It adds the target of the skip link and the footer, which `DocsLayout` adds inside the frame. */
export default function RootNotFoundView() {
  return (
    <>
      {/* A `div` and not a `main`, because `NotFoundView` takes a `main` around it for the frame of a docs page. */}
      <div {...SKIP_TARGET} className={SKIP_TARGET_CLASS}>
        <NotFoundView />
      </div>
      <PageFooter />
    </>
  );
}

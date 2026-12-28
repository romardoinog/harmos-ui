import { Component, type ReactNode } from "react";
import { Alert, AlertTitle, Button } from "@romardoinog/harmos-ui";

interface LoadBoundaryProps {
  /** The title of the message, for example "This example did not load". */
  title: string;
  children: ReactNode;
}

interface LoadBoundaryState {
  hasError: boolean;
}

/**
 * Shows a message and a button that loads the page again in place of a part that fails to load or
 * to render, so the rest of the page stays on screen. It is a class, because React has no hook
 * that catches an error of the children.
 */
export default class LoadBoundary extends Component<
  LoadBoundaryProps,
  LoadBoundaryState
> {
  state: LoadBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LoadBoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Alert severity="error">
        <AlertTitle>{this.props.title}</AlertTitle>
        <p className="mb-3">
          The connection may be down, or the site may have a new version.
        </p>
        {/* Chromium remembers a failed `import()` until the page loads again, so a second call would
            fail without a request. */}
        <Button
          size="small"
          variant="outlined"
          onClick={() => window.location.reload()}
        >
          Load the page again
        </Button>
      </Alert>
    );
  }
}

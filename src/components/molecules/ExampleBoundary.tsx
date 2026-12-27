import { Component, type ReactNode } from "react";
import { Alert, AlertTitle, Button } from "@romardoinog/harmos-ui";

interface ExampleBoundaryProps {
  children: ReactNode;
}

interface ExampleBoundaryState {
  hasError: boolean;
}

/**
 * Shows a message and a button that loads the page again in place of an example that fails to load
 * or to render, so the rest of the page stays on screen. It is a class, because React has no hook
 * that catches an error of the children.
 */
export default class ExampleBoundary extends Component<
  ExampleBoundaryProps,
  ExampleBoundaryState
> {
  state: ExampleBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ExampleBoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Alert severity="error">
        <AlertTitle>This example did not load</AlertTitle>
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

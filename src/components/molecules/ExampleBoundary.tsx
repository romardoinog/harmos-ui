import { Component, type ReactNode } from "react";
import { Alert, AlertTitle, Button } from "@romardoinog/harmos-ui";

interface ExampleBoundaryProps {
  /** Runs before the children render again. It must give them a new load, because the old one failed. */
  onRetry: () => void;
  children: ReactNode;
}

interface ExampleBoundaryState {
  hasError: boolean;
}

/**
 * Shows a message with a Retry button in place of an example that fails to load or to render, so
 * the rest of the page stays on screen. It is a class, because React has no hook that catches an
 * error of the children.
 */
export default class ExampleBoundary extends Component<
  ExampleBoundaryProps,
  ExampleBoundaryState
> {
  state: ExampleBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ExampleBoundaryState {
    return { hasError: true };
  }

  retry = () => {
    this.props.onRetry();
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Alert
        severity="error"
        action={
          <Button size="small" variant="text" onClick={this.retry}>
            Retry
          </Button>
        }
      >
        <AlertTitle>This example did not load</AlertTitle>
        {/* Some browsers remember a failed file until the page loads again, and Retry cannot change that. */}
        If Retry does not help, load the page again.
      </Alert>
    );
  }
}

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep the details in the console for the analyst; the UI stays friendly.
    console.error("Incident Commander Console crashed", error, info.componentStack);
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-[700px] px-6 py-16" role="alert">
        <div className="card border-bad">
          <div className="mb-3 flex items-center gap-2 text-bad">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <h1 className="text-lg font-semibold">Something went wrong</h1>
          </div>
          <p className="text-sm text-muted">
            The console hit an unexpected error while rendering. Your stored data has not been modified. You can try
            rendering again, or reload the page.
          </p>
          <p className="mt-2 break-words font-mono text-xs text-faint">{this.state.error.message}</p>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-primary" onClick={this.reset}>
              Try again
            </button>
            <button type="button" className="btn" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}

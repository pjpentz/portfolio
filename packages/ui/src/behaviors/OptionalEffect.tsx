import { Component, Suspense, type ReactNode } from 'react';

/**
 * Holds a visual extra whose code loads on demand, such as the home palms or the
 * After hours light. It shows nothing while the code downloads, and nothing if the
 * download fails, so a dropped connection or a deploy that replaced the file costs
 * the effect and never the page. It doesn't try again: React.lazy keeps a failed
 * import for the rest of the visit.
 */
export function OptionalEffect({ children }: { children: ReactNode }) {
  return (
    <Quiet>
      <Suspense fallback={null}>{children}</Suspense>
    </Quiet>
  );
}

class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

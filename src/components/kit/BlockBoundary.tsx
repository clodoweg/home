/** BlockBoundary — Keeps one broken block (a bad date or value from the back) from blanking the rest of the screen. */
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { logger } from '../../lib/logger';

interface BlockBoundaryProps {
  /** What the block shows, for the fallback (« Lumières indisponible »). */
  name: string;
  children: ReactNode;
}

/**
 * Error boundary around one block: on a render error it logs it and shows « Indisponible » in
 * place of the block, the rest of the screen keeps working. Key it by route to retry on navigation.
 */
export class BlockBoundary extends Component<BlockBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error(`BlockBoundary (${this.props.name}):`, error, info);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="status"
        data-testid="block-unavailable"
        className="rounded-block bg-surface p-4 text-sm text-muted"
      >
        {this.props.name} : indisponible pour le moment.
      </div>
    );
  }
}

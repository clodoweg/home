/** LazyCharts — Keeps a page standing when a chart chunk loaded on first display (recharts) fails. */
import React from 'react';

/**
 * Shows a reload offer instead of breaking the whole page when a chart chunk cannot be loaded
 * (network failure, or files of an older deploy that the service worker has already dropped).
 */
export class ChartLoadBoundary extends React.Component<
  { height: number; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        className="flex w-full flex-col items-center justify-center gap-2 rounded-row bg-canvas text-xs text-muted"
        style={{ height: this.props.height }}
      >
        <span>Graphique indisponible</span>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-row border border-line px-3 py-1 text-ink"
        >
          Recharger
        </button>
      </div>
    );
  }
}

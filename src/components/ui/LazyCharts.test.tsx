/** LazyCharts tests — a chart chunk that fails to load offers a reload instead of breaking the page. */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ChartLoadBoundary } from './LazyCharts';

const FailedChunk = () => {
  throw new Error('Failed to fetch dynamically imported module');
};

describe('ChartLoadBoundary', () => {
  it('shows a reload offer when the chart cannot be loaded', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ChartLoadBoundary height={120}>
        <FailedChunk />
      </ChartLoadBoundary>,
    );

    expect(screen.getByText('Graphique indisponible')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument();
  });
});

/** BlockBoundary tests — a block that throws is replaced, its neighbours stay. */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BlockBoundary } from './BlockBoundary';

const Broken = (): never => {
  throw new RangeError('Invalid time value');
};

describe('BlockBoundary', () => {
  it('shows « indisponible » in place of a broken block and keeps the others', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <>
        <BlockBoundary name="Énergie">
          <Broken />
        </BlockBoundary>
        <BlockBoundary name="Lumières">
          <p>Salon</p>
        </BlockBoundary>
      </>,
    );
    expect(screen.getByTestId('block-unavailable')).toHaveTextContent('Énergie : indisponible');
    expect(screen.getByText('Salon')).toBeInTheDocument();
  });
});

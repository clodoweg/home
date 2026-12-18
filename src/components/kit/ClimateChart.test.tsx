/** ClimateChart tests — one labelled panel per measure, legend, and the hovered hour's values. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ClimateChart } from './ClimateChart';

const NOW = new Date(2026, 11, 18, 12, 0).getTime();
const temperature = Array.from({ length: 25 }, (_, hour) => 19 + hour / 10);
const humidity = [50, 55];

describe('ClimateChart', () => {
  it('draws a panel per measure with its range, and reads the hour under the pointer', () => {
    render(
      <ClimateChart
        now={NOW}
        series={[
          {
            label: 'Température',
            unit: '°',
            values: temperature,
            decimals: 1,
            colorClass: 'text-accent',
          },
          {
            label: 'Humidité',
            unit: '%',
            values: humidity,
            decimals: 0,
            colorClass: 'text-humidity',
          },
        ]}
      />,
    );
    expect(screen.getByText('Température (°)')).toBeInTheDocument();
    const temperaturePanel = screen.getByRole('img', {
      name: /Température sur 24 heures : de 19° à 21,4°, 21,4° maintenant/,
    });
    expect(
      screen.getByRole('img', { name: /Humidité sur 24 heures : de 50 % à 55 %/ }),
    ).toBeInTheDocument();

    temperaturePanel.getBoundingClientRect = () => ({ left: 0, width: 240 }) as DOMRect;
    fireEvent.pointerMove(temperaturePanel, { clientX: 240 });
    expect(screen.getByText('12 h : 21,4°, 55 %')).toBeInTheDocument();
    fireEvent.pointerMove(temperaturePanel, { clientX: 0 });
    // Humidity started later: only the temperature is known 24 h ago.
    expect(screen.getByText('12 h : 19°')).toBeInTheDocument();
    fireEvent.pointerLeave(temperaturePanel);
    expect(screen.queryByText(/12 h :/)).not.toBeInTheDocument();
  });

  it('draws nothing without two readings', () => {
    const { container } = render(
      <ClimateChart
        now={NOW}
        series={[{ label: 'Température', unit: '°', values: [20], decimals: 1, colorClass: '' }]}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

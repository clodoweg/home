/** ClimateChart tests — one labelled panel per measure, legend, and the hovered hour's values. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ClimateChart } from './ClimateChart';

const NOW = new Date(2026, 11, 18, 12, 0).getTime();
const temperature = Array.from({ length: 25 }, (_, hour) => 19 + hour / 10);
const humidity = [50, 55];

describe('ClimateChart', () => {
  it('draws both measures on one chart with their range, and reads the hour under the pointer', () => {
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
    expect(screen.getByText('Température (°, à gauche)')).toBeInTheDocument();
    expect(screen.getByText('Humidité (%, à droite)')).toBeInTheDocument();
    // Noon 24 h ago is the window's start: only last midnight is marked.
    expect(screen.getAllByTestId('climate-chart-day-mark')).toHaveLength(1);
    expect(screen.getByText('minuit')).toBeInTheDocument();
    const temperaturePanel = screen.getByRole('img', {
      name: 'Sur 24 heures : Température de 19° à 21,4°, 21,4° maintenant ; Humidité de 50 % à 55 %, 55 % maintenant',
    });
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

/** settings-lists tests — rooms from lights and sensors, in the user's order. */
import { describe, expect, it } from 'vitest';

import { makeHAState } from '../test/hooks/ha-fixtures';
import { settingsLists } from './settings-lists';

describe('settingsLists', () => {
  it('lists rooms of lights and sensors once, user order first', () => {
    const result = settingsLists({
      lights: [
        makeHAState('light.a', 'on'),
        makeHAState('light.b', 'off'),
        makeHAState('light.c', 'on'),
      ],
      sensors: [
        makeHAState('sensor.cave_temperature', '12', {
          device_class: 'temperature',
          unit_of_measurement: '°C',
        }),
      ],
      metadata: {
        'light.a': { area: 'Salon', model: 'x' },
        'light.b': { area: 'Cuisine', model: 'x' },
        'sensor.cave_temperature': { area: 'Cave', floor: 'Sous-sol', model: 'y' },
      },
      roomOrder: ['Salon'],
      floorOrder: [],
    });
    expect(result.rooms).toEqual(['Salon', 'Autres', 'Cave', 'Cuisine']);
    expect(result.sensors).toEqual([
      { id: 'sensor.cave_temperature', name: expect.any(String), area: 'Cave' },
    ]);
  });
});

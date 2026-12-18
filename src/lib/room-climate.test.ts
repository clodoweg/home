/** room-climate tests — the air conditioner of a room, the spa left out. */
import { describe, expect, it } from 'vitest';

import { makeHAState } from '../test/hooks/ha-fixtures';
import { climateOfRoom, hvacModeLabel } from './room-climate';

const ALL = [
  makeHAState('climate.salon', 'cool'),
  makeHAState('climate.spa_thermostat', 'heat'),
  makeHAState('light.jardin', 'on'),
];
const METADATA = {
  'climate.salon': { area: 'Salon', model: 'Clim' },
  'climate.spa_thermostat': { area: 'Jardin', model: 'Spa' },
  'light.jardin': { area: 'Jardin', model: 'Hue' },
};

describe('climateOfRoom', () => {
  it("finds the room's air conditioner", () => {
    expect(climateOfRoom(ALL, METADATA, 'Salon')?.entity_id).toBe('climate.salon');
  });

  it('returns null for a room without one', () => {
    expect(climateOfRoom(ALL, METADATA, 'Chambre')).toBeNull();
  });

  it('never takes the spa for an air conditioner', () => {
    expect(climateOfRoom(ALL, METADATA, 'Jardin')).toBeNull();
  });
});

describe('hvacModeLabel', () => {
  it('names the usual modes in French and keeps an unknown one', () => {
    expect(hvacModeLabel('cool')).toBe('Froid');
    expect(hvacModeLabel('off')).toBe('Arrêt');
    expect(hvacModeLabel('eco')).toBe('eco');
  });
});

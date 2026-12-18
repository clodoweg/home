/** rooms tests — level of a room's lights, its link slug, and its lights. */
import { describe, expect, it } from 'vitest';

import { makeHAState } from '../test/hooks/ha-fixtures';
import { roomLevel, roomLights, roomScenes, roomSlug } from './rooms';

const dimmable = (id: string, state: string, brightness?: number) =>
  makeHAState(id, state, {
    supported_color_modes: ['brightness'],
    ...(brightness !== undefined ? { brightness } : {}),
  });

describe('roomLevel', () => {
  it('averages the lights that are on, in %', () => {
    expect(roomLevel([dimmable('light.a', 'on', 178.5), dimmable('light.b', 'off', 0)])).toEqual({
      on: true,
      level: 70,
      dimmable: true,
    });
  });

  it('reads an on/off light as 100 % and not dimmable', () => {
    expect(roomLevel([makeHAState('light.c', 'on', { supported_color_modes: ['onoff'] })])).toEqual(
      { on: true, level: 100, dimmable: false },
    );
  });

  it('reads an on light without brightness as 100 %', () => {
    expect(roomLevel([dimmable('light.a', 'on')]).level).toBe(100);
  });

  it('reads a room fully off as 0', () => {
    expect(roomLevel([dimmable('light.a', 'off'), dimmable('light.b', 'off')])).toEqual({
      on: false,
      level: 0,
      dimmable: true,
    });
  });

  it('ignores an unavailable light', () => {
    expect(
      roomLevel([dimmable('light.a', 'unavailable', 255), dimmable('light.b', 'on', 127.5)]),
    ).toEqual({ on: true, level: 50, dimmable: true });
    expect(roomLevel([dimmable('light.a', 'unavailable')])).toEqual({
      on: false,
      level: 0,
      dimmable: false,
    });
  });
});

describe('roomSlug', () => {
  it('lowercases, drops accents and joins words with dashes', () => {
    expect(roomSlug('Salon')).toBe('salon');
    expect(roomSlug('Salle de bain')).toBe('salle-de-bain');
    expect(roomSlug('Entrée  Nord')).toBe('entree-nord');
  });
});

describe('roomLights', () => {
  it("lists a room's bulbs, or its group when it has nothing else", () => {
    const metadata = {
      'light.salon': { area: 'Salon', model: 'Room' },
      'light.lampe': { area: 'Salon', model: 'Hue' },
      'light.bureau': { area: 'Bureau', model: 'Room' },
    };
    const lights = Object.keys(metadata).map((id) => dimmable(id, 'on', 255));
    expect(roomLights(lights, metadata, 'Salon').map((l) => l.entity_id)).toEqual(['light.lampe']);
    expect(roomLights(lights, metadata, 'Bureau').map((l) => l.entity_id)).toEqual([
      'light.bureau',
    ]);
  });
});

describe('roomScenes', () => {
  const scene = (id: string, attributes: Record<string, unknown>) =>
    makeHAState(id, '2026-12-18T10:00:00Z', attributes);

  it('finds a room scene by Hue group, area or name prefix, named without the room', () => {
    const scenes = [
      scene('scene.chambre_nuit', {
        friendly_name: 'Chambre Nuit',
        group_name: 'Chambre',
        name: 'Nuit',
      }),
      scene('scene.chambre_lecture', { friendly_name: 'Chambre Lecture' }),
      scene('scene.zen', { friendly_name: 'Zen' }),
      scene('scene.chambres_amis', { friendly_name: 'Chambres amis' }),
      scene('scene.salon_cinema', { friendly_name: 'Salon Cinéma' }),
    ];
    const metadata = { 'scene.zen': { area: 'Chambre', model: '' } };
    expect(roomScenes(scenes, metadata, 'Chambre')).toEqual([
      { id: 'scene.chambre_lecture', name: 'Lecture' },
      { id: 'scene.chambre_nuit', name: 'Nuit' },
      { id: 'scene.zen', name: 'Zen' },
    ]);
  });
});

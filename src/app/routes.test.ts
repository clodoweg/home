/** routes tests — hash parsing (new and legacy links), links, and the tabs offered by rights. */
import { describe, expect, it } from 'vitest';

import { parseRoute, routeHref, visibleTabs } from './routes';

describe('parseRoute', () => {
  it('opens the home screen for an empty or unknown hash', () => {
    expect(parseRoute('')).toEqual({ screen: 'maison' });
    expect(parseRoute('#')).toEqual({ screen: 'maison' });
    expect(parseRoute('#nimporte')).toEqual({ screen: 'maison' });
  });

  it('reads a screen and its parameter', () => {
    expect(parseRoute('#piece/salon')).toEqual({ screen: 'piece', param: 'salon' });
    expect(parseRoute('#chat')).toEqual({ screen: 'chat' });
    expect(parseRoute('#reglages')).toEqual({ screen: 'reglages' });
  });

  it('decodes an encoded parameter', () => {
    expect(parseRoute('#piece/salle%20de%20bain')).toEqual({
      screen: 'piece',
      param: 'salle de bain',
    });
  });

  it('opens a room screen without a room on the home screen', () => {
    expect(parseRoute('#piece')).toEqual({ screen: 'maison' });
    // A malformed escape (hand-typed link) is kept as typed rather than crashing the app.
    expect(parseRoute('#piece/50%')).toEqual({ screen: 'piece', param: '50%' });
  });

  it('maps the links of the previous app (alerts already sent) to the new screens', () => {
    expect(parseRoute('#securite/alarm')).toEqual({ screen: 'securite' });
    expect(parseRoute('#maison/lights')).toEqual({ screen: 'maison' });
    expect(parseRoute('#maison/temperature/sensor.salon')).toEqual({ screen: 'maison' });
    expect(parseRoute('#animaux/feeder')).toEqual({ screen: 'chat' });
    expect(parseRoute('#energie/gas')).toEqual({ screen: 'energie' });
    expect(parseRoute('#appareils/spa')).toEqual({ screen: 'appareils' });
    expect(parseRoute('#historique')).toEqual({ screen: 'historique' });
    expect(parseRoute('#accueil')).toEqual({ screen: 'maison' });
  });
});

describe('routeHref', () => {
  it('writes a link that parses back to the same route', () => {
    for (const route of [
      { screen: 'maison' as const },
      { screen: 'piece' as const, param: 'salle de bain' },
      { screen: 'alertes' as const },
    ]) {
      expect(parseRoute(routeHref(route))).toEqual(route);
    }
    expect(routeHref({ screen: 'piece', param: 'salon' })).toBe('#piece/salon');
    expect(routeHref({ screen: 'maison' })).toBe('#maison');
  });
});

describe('visibleTabs', () => {
  it('offers every tab with every right', () => {
    expect(visibleTabs({ history: true, securityVisible: true, devicesVisible: true })).toEqual([
      'maison',
      'securite',
      'energie',
      'appareils',
    ]);
  });

  it('hides energy without the history right, and empty tabs', () => {
    expect(visibleTabs({ history: false, securityVisible: false, devicesVisible: true })).toEqual([
      'maison',
      'appareils',
    ]);
  });
});

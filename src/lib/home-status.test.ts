/** home-status tests — the sentence at the top of the home screen. */
import { describe, expect, it } from 'vitest';

import { homeHeadline } from './home-status';

const living = { name: 'Salon', temperature: 20.4 };

describe('homeHeadline', () => {
  it('says first that the alarm went off', () => {
    expect(homeHeadline({ armed: true, triggered: true, roomsOn: 3, living })).toBe(
      'Alarme déclenchée !',
    );
  });

  it('says the house is protected when the alarm is on', () => {
    expect(homeHeadline({ armed: true, roomsOn: 3, living })).toBe('Maison protégée.');
  });

  it('says everything is off', () => {
    expect(homeHeadline({ armed: false, roomsOn: 0, living })).toBe('Tout est éteint.');
  });

  it('counts the rooms on and gives the living room temperature', () => {
    expect(homeHeadline({ armed: false, roomsOn: 1, living })).toBe(
      '1 pièce allumée, 20,4° au salon.',
    );
    expect(homeHeadline({ armed: false, roomsOn: 3, living })).toBe(
      '3 pièces allumées, 20,4° au salon.',
    );
  });

  it('leaves the temperature out without a living room', () => {
    expect(homeHeadline({ armed: false, roomsOn: 2, living: null })).toBe('2 pièces allumées.');
  });

  it('names another room after « au »', () => {
    expect(
      homeHeadline({ armed: false, roomsOn: 1, living: { name: 'Bureau', temperature: 19 } }),
    ).toBe('1 pièce allumée, 19° au bureau.');
  });
});

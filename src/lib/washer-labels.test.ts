/** washer-labels tests — French label of the washing machine program. */
import { describe, expect, it } from 'vitest';
import { formatProgramName } from './washer-labels';

describe('formatProgramName', () => {
  it.each([
    [null, null],
    ['  ', null],
    ['Laundry.Washer.Program.Cotton', 'Coton'],
    ['white bed linen', 'Linge de lit blanc'],
    ['program_towels', 'Serviettes'],
    ['12', 'Vapeur / Anti-allergies'],
    ['87', 'Programme 87'],
    ['lot_wash_super_special', 'Super special'],
  ])('%s → %s', (program, label) => {
    expect(formatProgramName(program)).toBe(label);
  });

  it.each([
    ['blanc coton 60', 'Coton blanc'],
    ['blanc lit', 'Linge de lit blanc'],
    ['blanc 40', 'Blanc'],
    ['couleur coton', 'Coton couleur'],
    ['couleur lit', 'Linge de lit couleur'],
    ['couleur 30', 'Couleur'],
    ['coloured bed set', 'Linge de lit couleur'],
    ['bed sheet set', 'Linge de lit / Draps'],
    ['eco cotton 40', 'Coton Éco'],
    ['coton 90', 'Coton'],
    ['easy care plus', 'Synthétiques'],
    ['laine fine', 'Laine'],
    ['soie fine', 'Délicat / Soie'],
    ['chemise 30', 'Chemises'],
    ['down jacket', 'Couette'],
    ['outdoor wear', 'Sport'],
    ['speed 15', 'Rapide'],
    ['mixte rapide', 'Rapide'],
    ['mixed jumbo', 'Mixte'],
    ['vapeur 40', 'Vapeur / Anti-allergies'],
    ['self clean', 'Nettoyage tambour'],
    ['jeans dark care', 'Linge foncé / Jeans'],
    ['essorage seul', 'Essorage'],
    ['rincage seul', 'Rinçage'],
    ['vidange seule', 'Vidange'],
    ['serviette 60', 'Serviettes'],
    ['012', 'Programme 12'],
  ])('reconnaît un nom composé : %s → %s', (program, label) => {
    expect(formatProgramName(program)).toBe(label);
  });
});

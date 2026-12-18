/** home-status — The sentence that sums up the house at the top of the home screen. */

interface HeadlineInput {
  /** Alarm on (any armed mode). */
  armed: boolean;
  /** Alarm sounding or about to (it wins over everything else). */
  triggered?: boolean;
  /** Rooms with at least one light on, among those shown. */
  roomsOn: number;
  /** Living room (or first indoor) sensor, when there is one. */
  living: { name: string; temperature: number } | null;
}

const formatDegrees = (value: number) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}°`;

/**
 * One sentence on the house: alarm going off, protected, all off, or how many rooms are lit and how warm the
 * living room is.
 *
 * @param input - Alarm, rooms lit and living room reading.
 * @returns The sentence, ending with a full stop.
 */
export function homeHeadline({ armed, triggered, roomsOn, living }: HeadlineInput): string {
  if (triggered) return 'Alarme déclenchée !';
  if (armed) return 'Maison protégée.';
  if (roomsOn === 0) return 'Tout est éteint.';
  const rooms = roomsOn === 1 ? '1 pièce allumée' : `${roomsOn} pièces allumées`;
  if (!living) return `${rooms}.`;
  return `${rooms}, ${formatDegrees(living.temperature)} au ${living.name.toLowerCase()}.`;
}

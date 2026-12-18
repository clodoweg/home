/**
 * SecurityScreen — The alarm in three modes (away, night, off) with today's changes, the cameras
 * (last known picture, a photo only on request) and the detections of the last 7 days.
 */
import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';

import { BarStrip } from '../../components/kit/BarStrip';
import { Section, Surface } from '../../components/kit/Surface';
import { ScreenTitle } from '../../components/kit/ScreenTitle';
import { Segmented } from '../../components/kit/Segmented';
import { SecureImage } from '../../components/ui/SecureImage';
import { useUserProfile } from '../../context/UserContext';
import { useDailyUsage } from '../../hooks/history/useHistoryData';
import { useAlarmControl } from '../../hooks/useAlarmControl';
import {
  alarmLevel,
  alarmSegments,
  useAlarmHistory,
  type AlarmStep,
} from '../../hooks/useAlarmHistory';
import type { HAState } from '../../services/api';
import { useCameras } from '../../hooks/useCameras';
import { useNow } from '../../hooks/useNow';
import type { AlarmMode, AlarmStatus } from '../../lib/alarm-modes';
import { cameraImageUrl } from '../../lib/arlo';
import { dayKey, type Period } from '../../lib/history/period';
import { usageDays } from '../../lib/history/series';
import { cn } from '../../lib/utils';

const MODES: readonly { value: AlarmMode; label: string }[] = [
  { value: 'away', label: 'Absence' },
  { value: 'night', label: 'Nuit' },
  { value: 'off', label: 'Coupée' },
];

const MODE_TEXT: Record<AlarmMode, { title: string; hint: string }> = {
  away: { title: 'Mise en mode absence', hint: 'Toute la maison est surveillée.' },
  night: { title: 'Mise en mode nuit', hint: 'La maison est surveillée pendant la nuit.' },
  off: { title: 'Coupée', hint: 'Personne ne surveille la maison.' },
};

const STATUS_TEXT: Record<Exclude<AlarmStatus, 'normal'>, { title: string; hint: string }> = {
  triggered: { title: 'Déclenchée', hint: 'Un détecteur a réagi. Coupez-la si c’est une erreur.' },
  unavailable: { title: 'Indisponible', hint: 'Home Assistant ne joint plus l’alarme.' },
};

/** Words for a level of `useAlarmHistory`. */
const STEP_TEXT: Record<number, string> = {
  3: 'Alarme déclenchée',
  2: 'Alarme mise en mode nuit',
  1: 'Alarme mise en absence',
  0: 'Alarme coupée',
  [-1]: 'Alarme injoignable',
};

const DETECTION_DAYS = 7;

/**
 * The alarm: its mode (or alert) in big, the three modes when the user may change them, and
 * with the history right its last 24 h as a band and the list of changes.
 */
export const AlarmBlock = () => {
  const { canAccessHistory } = useUserProfile();
  const { alarm, mode, status, canControl, setMode } = useAlarmControl();
  const { data: history } = useAlarmHistory(alarm?.entity_id ?? '', canAccessHistory && !!alarm);
  // The history is read every 5 min, the state every 30 s: end it on the state shown now.
  const steps = useMemo(() => withCurrentState(history, alarm), [history, alarm]);
  // The first step is the state at the window start, not a change: the band shows it.
  const changes = useMemo(
    () =>
      changesOf(steps ?? [])
        .slice(1)
        .reverse(),
    [steps],
  );
  if (!alarm) return null;
  const armed = mode !== 'off' && status === 'normal';
  const text = status === 'normal' ? MODE_TEXT[mode] : STATUS_TEXT[status];
  return (
    <section
      data-testid="security-alarm"
      data-status={status}
      className={cn(
        'flex flex-col gap-4 rounded-block p-5',
        status === 'triggered'
          ? 'bg-danger text-surface'
          : armed
            ? 'bg-ink text-surface'
            : 'bg-surface text-ink',
      )}
    >
      <div>
        <h2 className="text-[13px] opacity-70">Alarme</h2>
        <p className="text-[26px] font-extrabold tracking-[-0.02em]">{text.title}</p>
        <p className="text-sm opacity-80">{text.hint}</p>
      </div>
      {canControl && (
        <Segmented
          label="Mode de l’alarme"
          options={MODES}
          value={mode}
          onChange={setMode}
          // On the inverted (armed) card the pills invert too: surface pill, ink text.
          className={
            armed || status === 'triggered'
              ? 'bg-surface/15 [&_[aria-pressed=false]]:text-surface [&_[aria-pressed=true]]:bg-surface [&_[aria-pressed=true]]:text-ink'
              : undefined
          }
        />
      )}
      {steps && steps.length > 0 && <AlarmTimeline steps={steps} />}
      {steps && steps.length > 0 && (
        <ul data-testid="security-journal" className="flex flex-col gap-1 text-sm">
          {changes.length === 0 && <li className="opacity-70">Aucun changement en 24 h.</li>}
          {changes.slice(0, JOURNAL_SIZE).map((step) => (
            <li key={step.timestamp} className="flex gap-3">
              <span className="w-12 tabular-nums opacity-70">
                {format(step.timestamp, 'HH:mm')}
              </span>
              <span>{STEP_TEXT[step.state]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const JOURNAL_SIZE = 8;

/** The history, ending on the alarm's current state when the history has not caught up yet. */
function withCurrentState(history: AlarmStep[] | undefined, alarm: HAState | undefined) {
  if (!history || !alarm) return history;
  const level = alarmLevel(alarm.state);
  if (history.at(-1)?.state === level) return history;
  // A change just made (optimistic) keeps the old last_changed: it happened now.
  const changedAt = Date.parse(alarm.last_changed ?? '');
  const timestamp = changedAt > (history.at(-1)?.timestamp ?? 0) ? changedAt : Date.now();
  return [...history, { timestamp, state: level }];
}

/** Look of each level on the band (it sits on the alarm card, so it follows its text colour). */
const LEVEL_CLASS: Record<number, string> = {
  3: 'bg-danger ring-1 ring-current',
  2: 'bg-current opacity-60',
  1: 'bg-current',
  0: 'bg-current opacity-15',
  [-1]: 'bg-transparent',
};

const LEGEND = [
  { level: 1, label: 'Absence' },
  { level: 2, label: 'Nuit' },
  { level: 0, label: 'Coupée' },
] as const;

/** The alarm's last 24 h as one band, a stretch per mode. */
const AlarmTimeline = ({ steps }: { steps: AlarmStep[] }) => {
  const now = useNow();
  const segments = alarmSegments(steps, now);
  const summary = segments
    .map((segment) => `${STEP_TEXT[segment.state]} à ${format(segment.start, 'HH:mm')}`)
    .join(', ');
  return (
    <div data-testid="security-timeline" className="flex flex-col gap-1.5">
      <div
        role="img"
        aria-label={`Alarme sur 24 heures : ${summary}`}
        className="flex h-3 gap-0.5 overflow-hidden rounded-full"
      >
        {segments.map((segment) => (
          <span
            key={segment.start}
            className={cn('h-full rounded-full', LEVEL_CLASS[segment.state])}
            style={{ flexGrow: segment.end - segment.start }}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs whitespace-nowrap opacity-70" aria-hidden="true">
        <span>il y a 24 h</span>
        <span>maintenant</span>
      </div>
      <div className="flex gap-3 text-xs opacity-70" aria-hidden="true">
        {LEGEND.map(({ level, label }) => (
          <span key={level} className="flex items-center gap-1">
            <span className={cn('size-2 rounded-full', LEVEL_CLASS[level])} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
};

/** Steps where the level changed (the history repeats a state on every attribute update). */
function changesOf(steps: AlarmStep[]): AlarmStep[] {
  return steps.filter((step, index) => index === 0 || step.state !== steps[index - 1].state);
}

/** Each camera's last known picture, and a photo on request (never on load). */
export const CamerasSection = () => {
  const { cameras, taking, takePhoto } = useCameras(true);
  if (cameras.length === 0) return null;
  return (
    <Section title="Caméras" data-testid="security-cameras">
      <div className="grid gap-3 sm:grid-cols-2">
        {cameras.map((camera) => {
          const isTaking = taking.has(camera.id);
          const offline = camera.connectedEntity?.state === 'off';
          const motion = camera.motionEntity?.state === 'on';
          return (
            <div
              key={camera.id}
              data-testid={`security-camera-${camera.id}`}
              className="overflow-hidden rounded-block bg-surface"
            >
              <div className="relative aspect-video bg-data">
                <SecureImage
                  src={cameraImageUrl(camera)}
                  keepPrevious
                  alt={camera.name}
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-3 p-3">
                <div>
                  <p className="font-semibold">{camera.name}</p>
                  <p className={cn('text-xs', motion ? 'text-danger' : 'text-muted')}>
                    {offline ? 'Hors ligne' : motion ? 'Mouvement en cours' : 'Dernière image'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isTaking || offline}
                  onClick={() => void takePhoto(camera)}
                  className="min-h-11 rounded-full bg-canvas px-4 text-sm font-semibold disabled:opacity-50"
                >
                  {isTaking ? 'Photo en cours' : 'Prendre une photo'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
};

/** Motion detections of the cameras on each of the last 7 days (counted every night). */
export const DetectionsBlock = () => {
  const now = useNow();
  const period = useMemo<Period>(() => {
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    return { granularity: 'week', start: subDays(end, DETECTION_DAYS), end };
  }, [now]);
  const { data: usage } = useDailyUsage(period, period);
  const days = useMemo(() => {
    const byDay = new Map(usageDays(usage, 'motion').map((day) => [day.date, day.value]));
    return Array.from({ length: DETECTION_DAYS }, (_, index) => {
      const day = subDays(period.end, DETECTION_DAYS - index);
      return { day, value: byDay.get(dayKey(day)) ?? null };
    });
  }, [usage, period]);
  const known = days.filter((day) => day.value !== null);
  if (known.length === 0) return null;
  const last = days.at(-1)?.value;
  const average = Math.round(known.reduce((sum, day) => sum + (day.value ?? 0), 0) / known.length);
  return (
    <Surface title="Détections" data-testid="security-detections">
      <p className="text-sm text-muted">
        {last !== null && last !== undefined ? `${last} hier, ` : ''}
        {average} par jour en moyenne
      </p>
      <BarStrip
        values={days.map((day) => day.value)}
        highlightLast
        label={`Détections des 7 derniers jours : ${days.map((day) => day.value ?? 'inconnu').join(', ')}`}
        className="h-16"
      />
      <div className="grid grid-cols-7 text-center text-xs text-muted" aria-hidden="true">
        {days.map(({ day }) => (
          <span key={day.getTime()}>{format(day, 'EEEEE', { locale: fr })}</span>
        ))}
      </div>
    </Surface>
  );
};

/**
 * The security screen.
 *
 * @param props - Widgets the user may see (alarm, cameras).
 * @returns The screen.
 */
export const SecurityScreen = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const { canAccessHistory } = useUserProfile();
  const showCameras = visibleWidgets.has('arlo');
  return (
    <div data-testid="security-screen" className="flex flex-col gap-4 px-4 pb-6 xl:px-0">
      <div className="pt-4">
        <ScreenTitle>Sécurité</ScreenTitle>
      </div>
      {visibleWidgets.has('alarm') && <AlarmBlock />}
      {showCameras && <CamerasSection />}
      {showCameras && canAccessHistory && <DetectionsBlock />}
    </div>
  );
};

/**
 * DevicesScreen — The spa (water and setpoint), the washing machine, the 3D printer (progress
 * ring) and the plugs. A device whose widget is shown but that Home Assistant does not report
 * reads « Indisponible ».
 */
import { Stepper } from '../../components/kit/Stepper';
import { ScreenTitle } from '../../components/kit/ScreenTitle';
import { Section, Surface } from '../../components/kit/Surface';
import { Switch } from '../../components/kit/Switch';
import { useDevices } from '../../hooks/useDevices';
import type { HomeSummary } from '../../lib/home-summary';

const formatDegrees = (value: number) =>
  `${value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}°`;

const formatMinutes = (minutes: number) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
    : `${minutes} min`;

/** A device shown but not reported by Home Assistant. */
const Unavailable = ({ title, testId }: { title: string; testId: string }) => (
  <Surface title={title} data-testid={testId}>
    <p className="text-muted">Indisponible</p>
  </Surface>
);

const SpaBlock = ({
  spa,
  onTarget,
}: {
  spa: NonNullable<HomeSummary['spa']>;
  onTarget: (value: number) => void;
}) => {
  const status = spa.hasError
    ? 'Anomalie signalée'
    : spa.power === false
      ? 'Éteint'
      : spa.heating && spa.target !== null && spa.current < spa.target
        ? 'Chauffe'
        : 'À température';
  return (
    <Surface title="Spa" data-testid="devices-spa">
      <p className={spa.hasError ? 'text-sm text-danger' : 'text-sm text-muted'}>
        {status}
        {spa.connectionDown && ', connexion signalée coupée'}
      </p>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted">Eau</p>
          <p className="text-[40px] font-extrabold tracking-[-0.03em]">
            {formatDegrees(spa.current)}
          </p>
        </div>
        {spa.target !== null && (
          <Stepper
            value={spa.target}
            step={0.5}
            min={20}
            max={40}
            format={formatDegrees}
            onChange={onTarget}
            label="Consigne"
          />
        )}
      </div>
    </Surface>
  );
};

const WASHER_TEXT: Record<NonNullable<HomeSummary['washer']>['phase'], string> = {
  finished: 'Terminé, linge à sortir',
  running: 'En marche',
  paused: 'En pause',
  off: 'Arrêté',
};

const WasherBlock = ({ washer }: { washer: NonNullable<HomeSummary['washer']> }) => (
  <Surface title="Lave-linge" data-testid="devices-washer">
    <p className="text-[19px] font-bold">{WASHER_TEXT[washer.phase]}</p>
    {(washer.program || (washer.phase === 'running' && washer.remainingMinutes > 0)) && (
      <p className="text-sm text-muted">
        {[
          washer.program,
          washer.phase === 'running' && washer.remainingMinutes > 0
            ? `reste ${formatMinutes(washer.remainingMinutes)}`
            : null,
        ]
          .filter(Boolean)
          .join(', ')}
      </p>
    )}
  </Surface>
);

const RING_RADIUS = 26;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const PrinterBlock = ({ printer }: { printer: NonNullable<HomeSummary['printer']> }) => {
  const progress = Math.max(0, Math.min(100, Math.round(printer.progress)));
  return (
    <Surface title="Imprimante 3D" data-testid="devices-printer">
      <div className="flex items-center gap-4">
        <svg
          viewBox="0 0 64 64"
          className="size-16 shrink-0 -rotate-90"
          role="img"
          aria-label={`Impression à ${progress} %`}
        >
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            className="fill-none stroke-data"
            strokeWidth="6"
          />
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            className="fill-none stroke-accent"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress / 100)}
          />
        </svg>
        <div className="min-w-0">
          <p className="text-[19px] font-bold">
            {printer.active ? `${progress} %` : printer.statusLabel}
          </p>
          <p className="truncate text-sm text-muted">
            {[
              printer.filename,
              printer.active && printer.remainingMinutes > 0
                ? `reste ${formatMinutes(printer.remainingMinutes)}`
                : null,
            ]
              .filter(Boolean)
              .join(', ') || printer.statusLabel}
          </p>
        </div>
      </div>
    </Surface>
  );
};

const formatWatts = (watts: number) => `${Math.round(watts).toLocaleString('fr-FR')} W`;

/**
 * The devices screen.
 *
 * @param props - Widgets the user may see.
 * @returns The screen.
 */
export const DevicesScreen = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const { spa, washer, printer, plugs, setSpaTarget, togglePlug } = useDevices();
  return (
    <div data-testid="devices-screen" className="flex flex-col gap-4 px-4 pb-6 xl:px-0">
      <div className="pt-4">
        <ScreenTitle>Appareils</ScreenTitle>
      </div>
      {visibleWidgets.has('spa') &&
        (spa ? (
          <SpaBlock spa={spa} onTarget={setSpaTarget} />
        ) : (
          <Unavailable title="Spa" testId="devices-spa" />
        ))}
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleWidgets.has('washing_machine') &&
          (washer ? (
            <WasherBlock washer={washer} />
          ) : (
            <Unavailable title="Lave-linge" testId="devices-washer" />
          ))}
        {visibleWidgets.has('bambu_lab') &&
          (printer ? (
            <PrinterBlock printer={printer} />
          ) : (
            <Unavailable title="Imprimante 3D" testId="devices-printer" />
          ))}
      </div>
      {visibleWidgets.has('plugs') && plugs && plugs.length > 0 && (
        <Section title="Prises" data-testid="devices-plugs">
          <div className="flex flex-col gap-2">
            {plugs.map((plug) => (
              <div
                key={plug.id}
                data-testid={`devices-plug-${plug.id}`}
                className="flex min-h-16 items-center justify-between gap-3 rounded-row bg-surface px-4"
              >
                <div>
                  <p className="font-semibold">{plug.name}</p>
                  <p className="text-sm text-muted">
                    {plug.on
                      ? plug.watts !== null
                        ? `${formatWatts(plug.watts)} en ce moment`
                        : 'Allumée'
                      : 'Éteinte'}
                  </p>
                </div>
                <Switch
                  checked={plug.on}
                  onChange={() => togglePlug(plug)}
                  label={`Prise ${plug.name}`}
                />
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
};

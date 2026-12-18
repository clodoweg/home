/** ScreenOutlet — The screen a route names. */
import type { ReactNode } from 'react';

import type { Route, Screen } from './routes';
import { PendingScreen } from './screens/PendingScreen';
import { CatScreen } from './screens/CatScreen';
import { DevicesScreen } from './screens/DevicesScreen';
import { EnergyScreen } from './screens/EnergyScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RoomScreen } from './screens/RoomScreen';
import { SecurityScreen } from './screens/SecurityScreen';
// Static on purpose: as a lazy chunk it splits UserContext into a shared chunk, where the build no
// longer drops the simulated auth (caught by check:dist).
import { AlertsScreen } from './screens/AlertsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
// Static for the same reason; its recharts charts are loaded on first display (LazyHistoryCharts).
import { HistoryScreen } from './screens/history/HistoryScreen';
import { useHAData } from '../hooks/useHAData';
import { useUserProfile } from '../context/UserContext';

const TITLES: Record<Screen, string> = {
  maison: 'Maison',
  piece: 'Pièce',
  chat: 'Le chat',
  securite: 'Sécurité',
  energie: 'Énergie',
  historique: 'Historique',
  appareils: 'Appareils',
  alertes: 'Alertes',
  reglages: 'Réglages',
};

/** History screen with the data it is given today (restyled later). */
const History = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const { data } = useHAData();
  const { isAdmin } = useUserProfile();
  return (
    <HistoryScreen
      visibleWidgets={visibleWidgets}
      sensors={data?.sensors ?? []}
      metadata={data?.metadata ?? {}}
      isAdmin={isAdmin}
    />
  );
};

/**
 * Renders the screen of a route.
 *
 * @param props - The route and the widgets the user may see.
 * @returns The screen.
 */
export const ScreenOutlet = ({
  route,
  visibleWidgets,
}: {
  route: Route;
  visibleWidgets: ReadonlySet<string>;
}): ReactNode => {
  switch (route.screen) {
    case 'maison':
      return <HomeScreen visibleWidgets={visibleWidgets} />;
    case 'piece':
      return <RoomScreen slug={route.param ?? ''} visibleWidgets={visibleWidgets} />;
    case 'chat':
      return (
        <CatScreen
          showFeeder={visibleWidgets.has('feeder')}
          showFountain={visibleWidgets.has('fountain')}
        />
      );
    case 'securite':
      return <SecurityScreen visibleWidgets={visibleWidgets} />;
    case 'energie':
      return <EnergyScreen visibleWidgets={visibleWidgets} />;
    case 'appareils':
      return <DevicesScreen visibleWidgets={visibleWidgets} />;
    case 'historique':
      return <History visibleWidgets={visibleWidgets} />;
    case 'alertes':
      return <AlertsScreen />;
    case 'reglages':
      return <SettingsScreen />;
    default:
      return <PendingScreen title={TITLES[route.screen]} />;
  }
};

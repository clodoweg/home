/** ScreenOutlet — The screen a route names. */
import type { ReactNode } from 'react';

import { BlockBoundary } from '../components/kit/BlockBoundary';
import type { Route } from './routes';
import { CatScreen } from './screens/CatScreen';
import { ControlRoom } from './screens/ControlRoom';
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
import { useResponsive } from '../hooks/useResponsive';
import { useUserProfile } from '../context/UserContext';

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

/** On a computer (≥ 1280 px, the `xl` breakpoint) the home is the control room. */
const CONTROL_ROOM_MIN_WIDTH = 1280;

const Home = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) =>
  useResponsive().width >= CONTROL_ROOM_MIN_WIDTH ? (
    <ControlRoom visibleWidgets={visibleWidgets} />
  ) : (
    <HomeScreen visibleWidgets={visibleWidgets} />
  );

/**
 * Renders the screen of a route, behind a boundary so a crash keeps the navigation (retried on
 * the next route).
 *
 * @param props - The route and the widgets the user may see.
 * @returns The screen.
 */
export const ScreenOutlet = (props: {
  route: Route;
  visibleWidgets: ReadonlySet<string>;
}): ReactNode => (
  <BlockBoundary key={`${props.route.screen}/${props.route.param ?? ''}`} name="Cet écran">
    <RouteScreen {...props} />
  </BlockBoundary>
);

const RouteScreen = ({
  route,
  visibleWidgets,
}: {
  route: Route;
  visibleWidgets: ReadonlySet<string>;
}): ReactNode => {
  switch (route.screen) {
    case 'maison':
      return <Home visibleWidgets={visibleWidgets} />;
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
  }
};

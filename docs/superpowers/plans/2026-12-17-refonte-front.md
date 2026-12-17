# Refonte du front (direction « Pièces ») Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer toute l'interface (sections, widgets, tuiles) par les écrans de la direction
« Pièces » : Maison, Pièce, Le chat, Sécurité, Énergie, Historique, Appareils, Alertes, Réglages, en
clair et sombre, plus une salle de contrôle sur ordinateur.

**Architecture:** On garde `services/`, les hooks de données, `context/` (utilisateur, préférences,
requêtes), `lib/` (calculs purs), le service worker et l'auth. Une nouvelle couche d'écrans
(`src/app/`) et de primitives (`src/components/kit/`) remplace `screens/`, `components/widgets`,
`components/ui` (sauf ce qui est réutilisé), `constants/sections.ts` et `constants/widgets.ts`.
Tout se fait sur la branche `claude/project-thread-mqwdtj` (PR #23) : l'ancien front reste en
production jusqu'à la fusion finale.

**Tech Stack:** Vite 8, React 19, TypeScript, Tailwind 4 (`global.css`), TanStack Query, Vitest +
Testing Library + MSW, Playwright (desktop + iPhone 14), `@fontsource-variable/figtree`.

**Spec:** `docs/superpowers/specs/2026-12-17-refonte-front-design.md` ; maquettes : canevas
« Refonte Home — directions », page Direction Pièces (fichiers `Maison`, `Piece`, `Animaux`,
`Securite`, `Energie`, `Historique`, `Appareils`, `Alertes`, `Reglages`, `MaisonSombre`, `Bureau`).

## Global Constraints

- Couleurs uniquement par tokens dans `global.css` (`@theme`) ; aucun hex dans les composants.
  Clair : fond `#EDEEF0`, surface `#FFFFFF`, encre `#16181D`, secondaire `#5B6270`, filet
  `#DADDE2`, jauge `#FBD38D`, accent `#3B6FD9`, gris de données `#C9CED8`, confort `#EEF1F5`,
  succès `#D7EFDF`, danger `#B42318`. Sombre : fond `#121419`, surface `#1D2027`, encre `#ECEEF2`,
  secondaire `#A1A8B4`, filet `#2A2E36`, jauge `#7A5A1E`, accent `#7EA6F2`, succès `#1F4630`.
- Police Figtree (400 à 800) via `@fontsource-variable/figtree`, aucune police distante (CSP).
- Rayons : 22 px blocs, 16 px lignes et petites cartes, 999 px pastilles ; pas d'ombre portée.
- Textes en français, phrases courtes, sans majuscules de libellé ; un appui = une action (aucune
  confirmation pour lumières, alarme, ration, prises).
- Règles de `CLAUDE.md` inchangées : `ApiError` + toast + rollback (`lib/action-feedback.ts`),
  `SecureImage`, clés localStorage `hsh…`, `CACHE_BUSTER` si la forme du cache change, `m` sous
  `LazyMotion strict`, recharts seulement via `LazyCharts`, complexité cognitive ≤ 15, JSDoc et
  en-tête de module sur tout fichier créé.
- Pièces et capteurs masqués exclus partout ; droits `history`, `cameras`, `alarm_control`, admin
  appliqués comme aujourd'hui (`hasPermission`, `useDashboardWidgets` pour la visibilité).
- Données lourdes (historique, statistiques, images) chargées seulement par l'écran qui les montre.
- Chaque tâche finit avec `npm run typecheck`, `npm run lint` et les tests qu'elle touche verts ;
  la dernière avec `npm run verify` complet.

## Review Focus

1. Lumière sans variateur (on/off seulement) ou pièce faite d'un seul groupe : la ligne se remplit
   à 100 % allumée, le glissement ne fait rien, l'appui bascule. → test dans la tâche 4.
2. Glisser sur une ligne de pièce sur Android ne doit ni bloquer le défilement vertical ni allumer
   par erreur : `touch-action: pan-y`, seuil de 8 px avant de passer en glissement. → tâche 3.
3. Liens d'alerte déjà envoyés (push, cloche) au format `#securite/alarm`, `#maison/lights` :
   ils doivent ouvrir le bon nouvel écran. → tâche 2.
4. Compte famille sans `alarm_control`, `cameras` ni `history` : pas de bouton d'alarme, pas de
   caméras, pas d'onglet Énergie ni d'Historique ; aucun appel refusé. → tâches 2, 4, 7, 8.
5. Entité indisponible ou absente (spa hors ligne, lave-linge absent, capteur `unavailable`) :
   « Indisponible », jamais `NaN°` ni écran blanc. → tâches 4, 10.

---

### Task 1: Tokens, police et thème « Auto »

**Files:**
- Modify: `global.css` (remplacer `@theme` et les variables clair/sombre par les tokens ci-dessus,
  retirer tons de domaine et palette néon ; garder le correctif de hauteur de ligne et le curseur)
- Modify: `src/context/ThemeContext.tsx`, `src/components/ui/ThemeToggle.tsx` (supprimé en tâche
  13), `package.json` (`@fontsource-variable/figtree`, retirer `@fontsource-variable/bricolage-grotesque`)
- Modify: `src/main.tsx` (import de la police)
- Test: `src/context/ThemeContext.test.tsx`

**Interfaces:**
- Produces: `type ThemePreference = 'light' | 'dark' | 'auto'` ; `useTheme(): { preference:
  ThemePreference; theme: 'light' | 'dark'; setPreference(p: ThemePreference): void }`. Même clé
  localStorage qu'aujourd'hui ; `auto` suit `matchMedia('(prefers-color-scheme: dark)')` et son
  `change`. Classes Tailwind : `bg-canvas`, `bg-surface`, `text-ink`, `text-muted`, `border-line`,
  `bg-gauge`, `text-accent`/`bg-accent`, `bg-data`, `bg-comfort`, `bg-success`, `text-danger`.

- [ ] Step 1: tests `ThemeContext.test.tsx` : « auto suit le système et sa bascule », « une
  préférence enregistrée est relue », « une ancienne valeur light/dark reste valable ».
- [ ] Step 2: les lancer (`npx vitest run src/context/ThemeContext.test.tsx`), échec attendu.
- [ ] Step 3: implémenter ; tokens et police.
- [ ] Step 4: tests verts, `npm run typecheck && npm run lint`.
- [ ] Step 5: commit « Refonte : tokens, police Figtree, thème auto ».

### Task 2: Routes par hash et coquille de navigation

**Files:**
- Create: `src/app/routes.ts`, `src/app/routes.test.ts`, `src/app/useRoute.ts`,
  `src/app/AppShell.tsx`, `src/app/TabBar.tsx`, `src/app/SideNav.tsx`
- Modify: `App.tsx` (rend `AppShell` au lieu de `DashboardScreen`), `src/lib/alert-notifications.ts`
  (liens vers les nouvelles routes)
- Test: `e2e/approach-1-mocked/screens/navigation.spec.ts` (nouveau)

**Interfaces:**
- Produces: `type Screen = 'maison' | 'piece' | 'chat' | 'securite' | 'energie' | 'historique' |
  'appareils' | 'alertes' | 'reglages'` ; `interface Route { screen: Screen; param?: string }` ;
  `parseRoute(hash: string): Route` ; `routeHref(route: Route): string` (`#piece/salon`) ;
  `useRoute(): Route` ; `TABS: readonly { screen: Screen; label: string }[]` = Maison, Sécurité,
  Énergie, Appareils ; `visibleTabs(access: { history: boolean; securityVisible: boolean;
  devicesVisible: boolean }): Screen[]`.
- `AppShell` reprend de `DashboardScreen` : le rafraîchissement au `visibilitychange`, l'attente de
  `useIsRestoring`, le squelette du premier affichage, « MAJ hh:mm ». Barre basse sous 1280 px,
  `SideNav` au-delà (maquette `Bureau`).

- [ ] Step 1: tests `routes.test.ts` : `parseRoute('')` → maison ; `'#piece/salon'` → piece +
  `salon` ; inconnu → maison ; anciens liens : `#securite/alarm` → securite, `#maison/lights` →
  maison, `#maison/temperature/<id>` → piece de la pièce du capteur n'est pas connue ici → maison,
  `#animaux/feeder` → chat, `#energie/gas` → energie, `#appareils/spa` → appareils, `#historique`
  → historique ; `routeHref` aller-retour.
- [ ] Step 2: échec attendu.
- [ ] Step 3: implémenter routes, `useRoute` (hashchange, défilement en haut), coquille, onglets
  filtrés (onglet Énergie et Historique seulement avec `canAccessHistory`).
- [ ] Step 4: E2E `navigation.spec.ts` desktop et mobile : les 4 onglets mènent à leur écran
  (titre `h1`), retour arrière du navigateur revient à l'écran précédent, compte sans droit
  historique ne voit pas Énergie.
- [ ] Step 5: tests verts ; commit « Refonte : routes et coquille ».

### Task 3: Primitives du kit

**Files:**
- Create: `src/components/kit/{Surface,RoomGauge,Segmented,Switch,Stepper,BarStrip,BackLink,
  ScreenTitle}.tsx`, `src/components/kit/gauge.ts`, `src/components/kit/gauge.test.ts`,
  `src/components/kit/RoomGauge.test.tsx`
- Reuse: `src/components/ui/Sparkline.tsx` (restylé : trait accent 2 px, bande de confort
  optionnelle `band?: [number, number]`), `SecureImage`, `Skeleton`, `Toaster`.

**Interfaces:**
- Produces: `levelFromPointer(x: number, width: number): number` (0 à 100, pas de 5) ;
  `RoomGauge` props `{ name: string; level: number; on: boolean; dimmable: boolean; onToggle():
  void; onLevel(level: number): void; detailHref?: string }` (bouton réel, `aria-pressed`,
  `touch-action: pan-y`, glissement après 8 px horizontaux, `onLevel` au relâchement seulement) ;
  `Segmented<T extends string>` `{ options: { value: T; label: string }[]; value: T;
  onChange(v: T): void; label: string }` ; `Switch` `{ checked; onChange; label }` ; `Stepper`
  `{ value: number; step: number; min; max; format(v): string; onChange; label }` ; `BarStrip`
  `{ values: (number | null)[]; highlightLast?: boolean; label: string }` (null = jour inconnu,
  barre absente).

- [ ] Step 1: tests `gauge.test.ts` (0, milieu → 50, bord → 100, hors bornes bornées, pas de 5) et
  `RoomGauge.test.tsx` : appui → `onToggle` seul ; glissement de 4 px → `onToggle`, pas
  `onLevel` ; glissement de 60 px sur 200 → `onLevel(30)` sans `onToggle` ; `dimmable=false` :
  glissement → rien.
- [ ] Step 2: échec attendu.
- [ ] Step 3: implémenter les primitives (pointer events, `setPointerCapture`).
- [ ] Step 4: tests verts ; commit « Refonte : kit d'interface ».

### Task 4: Écran Maison

**Files:**
- Create: `src/app/screens/HomeScreen.tsx`, `src/lib/home-status.ts`,
  `src/lib/home-status.test.ts`, `src/lib/rooms.ts`, `src/lib/rooms.test.ts`
- Reuse: `summarizeHome` (`lib/home-summary.ts`), `useLights`, `useHAState().performAction`,
  `useOptimisticFeed`, `listTemperatureSensors`, `temperatureComfort`/`humidityComfort`,
  `useWeatherForecast`
- Test: `e2e/approach-1-mocked/screens/home.spec.ts`

**Interfaces:**
- Produces: `homeHeadline(input: { armed: boolean; roomsOn: number; living: { name: string;
  temperature: number } | null }): string` ; `roomLevel(lights: HAState[]): { on: boolean; level:
  number; dimmable: boolean }` (moyenne des lampes allumées en %, 100 si allumée sans variateur) ;
  `roomSlug(name: string): string` (minuscules, sans accents, `-`).
- Contenu : en-tête (date, cloche si admin avec pastille, avatar → `#reglages`), phrase d'état,
  bouton alarme (si droit : `alarm_arm_away` / `alarm_disarm`), bouton ration (+ lien `#chat`),
  « Lumières » (`RoomGauge` par pièce visible, `›` → `#piece/<slug>`, « Tout éteindre » sur les
  pièces visibles), « Températures » (capteurs visibles, Dehors en dernier avec prévision courte).

- [ ] Step 1: tests unitaires : `homeHeadline` — armée → « Maison protégée. » ; 0 pièce →
  « Tout est éteint. » ; 1 pièce → « 1 pièce allumée, 20,4° au salon. » ; 3 → « 3 pièces
  allumées, 20,4° au salon. » ; sans salon → sans la partie température. `roomLevel` — lampes à
  70 et 0 % → 70 ; lampe on/off allumée → 100, `dimmable` faux ; tout éteint → 0 ; `unavailable`
  ignorée.
- [ ] Step 2: échec attendu.
- [ ] Step 3: implémenter.
- [ ] Step 4: E2E `home.spec.ts` : appui sur une pièce envoie `light.turn_off`/`turn_on` (mock
  `POST /api/ha/call`) et la jauge change aussitôt ; « Tout éteindre » n'éteint pas une pièce
  masquée ; ration → « Ration donnée » ; compte sans `alarm_control` → pas de bouton d'alarme ;
  capteur `unavailable` → « Indisponible ».
- [ ] Step 5: verts ; commit « Refonte : écran Maison ».

### Task 5: Écran Pièce

**Files:**
- Create: `src/app/screens/RoomScreen.tsx`, `src/lib/room-climate.ts`, `src/lib/room-climate.test.ts`
- Reuse: `roomLevel`, `useLights`, `useHABatchHistory` + `lib/hourly-readings.ts`, `ClimateWidget`
  (logique de consigne et de modes à extraire si elle y est enfouie), `Sparkline`
- Test: `e2e/approach-1-mocked/screens/room.spec.ts`

**Interfaces:**
- Produces: `climateOfRoom(all: HAState[], metadata: Metadata, room: string): HAState | null`
  (entité `climate.*` de la même pièce, hors spa `SPA_ENTITIES.climate`).
- Contenu : retour « ‹ Maison », intensité globale (± 10 %), chaque lampe, courbe 24 h du capteur
  de la pièce avec bande `tempThresholds`, humidité, climatisation si `climateOfRoom`.
  Pièce inconnue dans le hash → retour à Maison.

- [ ] Step 1: tests `climateOfRoom` (trouvée, absente, spa exclu).
- [ ] Step 2: échec attendu. Step 3: implémenter. Step 4: E2E : `#piece/salon` montre les lampes du
  salon, « + » envoie `light.turn_on` avec `brightness_pct` 80 depuis 70.
- [ ] Step 5: verts ; commit « Refonte : écran Pièce ».

### Task 6: Écran Le chat

**Files:** Create `src/app/screens/CatScreen.tsx` ; reuse `usePetkitData`, `useOptimisticFeed`,
`useFeederDayRecords`, `useFeederDailyTotals`, `useFountainDay` ; Test
`e2e/approach-1-mocked/screens/cat.spec.ts` (remplace les tests du widget croquettes et fontaine).

- [ ] Step 1: E2E : ration → `POST /api/petkit/feed` et le repas apparaît sur la frise ; 7 barres de
  grammes ; fontaine (eau, passages, filtre) ; Petkit lent → squelette, pas d'écran vide.
- [ ] Step 2: échec attendu. Step 3: implémenter (frise 24 h en SVG, `BarStrip`).
- [ ] Step 4: verts ; commit « Refonte : écran Le chat ».

### Task 7: Écran Sécurité

**Files:** Create `src/app/screens/SecurityScreen.tsx`, `src/lib/alarm-modes.ts`,
`src/lib/alarm-modes.test.ts` ; reuse `useAlarmHistory`, `listArloCameras`, `cameraImageUrl`,
`SecureImage`, snapshot Arlo (service existant de `ArloWidget`), `useHistoryData` pour les
détections (`motion:*`) ; Test `e2e/approach-1-mocked/screens/security.spec.ts`.

**Interfaces:**
- Produces: `type AlarmMode = 'away' | 'night' | 'off'` ; `alarmModeOf(state: string): AlarmMode`
  (`armed_away`, `arming` → away ; `armed_night` → night ; reste → off) ;
  `serviceForMode(mode: AlarmMode): 'alarm_arm_away' | 'alarm_arm_night' | 'alarm_disarm'`.

- [ ] Step 1: tests `alarm-modes` (chaque état HA connu, `triggered` → away affiché, inconnu → off).
- [ ] Step 2: échec. Step 3: implémenter ; caméras seulement avec `canAccessCameras`, aucune
  capture au chargement. Step 4: E2E : « Nuit » envoie `alarm_arm_night` ; « Prendre une photo »
  appelle `POST /api/arlo/snapshot/…` ; sans droit caméras, pas de section Caméras.
- [ ] Step 5: verts ; commit « Refonte : écran Sécurité ».

### Task 8: Écran Énergie

**Files:** Create `src/app/screens/EnergyScreen.tsx` ; reuse `useEnergyWidgetData`,
`useGasWidgetData`, `useWaterStats`, `useElectricityStats`, `summarizeEnergy`,
`lib/history/tariffs.ts` (euros du mois), `useEnergyBaseline` (talon) ; Test
`e2e/approach-1-mocked/screens/energy.spec.ts` (remplace ceux des widgets électricité, gaz, eau).

- [ ] Step 1: E2E : onglets Électricité, Gaz, Eau ; dernier jour connu et écart à la veille ; 30
  barres dont les jours à 0 absents ; « 7 derniers jours » ne compte que les jours connus des
  deux côtés ; compteur masqué → onglet absent ; lien vers `#historique`.
- [ ] Step 2: échec. Step 3: implémenter (`Segmented`, `BarStrip`). Step 4: verts ; commit.

### Task 9: Historique restylé

**Files:** Modify `src/screens/history/*` (garder la logique, `useHistoryView`, `LazyHistoryCharts`
; remplacer la mise en page par le kit : pastilles de domaine, `Segmented` des périodes, bouton
kWh/€, carte de total, tableau) ; déplacer sous `src/app/screens/history/` ; Test : E2E historiques
existants mis à jour sur les nouveaux sélecteurs.

- [ ] Step 1: mettre à jour les E2E historiques (sélecteurs, titres) ; échec attendu.
- [ ] Step 2: restyler. Step 3: E2E et unitaires `history` verts, `check:dist` vert (l'écran reste
  statique, voir `CLAUDE.md`). Step 4: commit.

### Task 10: Écran Appareils

**Files:** Create `src/app/screens/DevicesScreen.tsx` ; reuse `summarizeHome` (spa, washer,
printer, plugs), `SpaControls` (consigne, pompe, filtration, bulles), `calculateRemainingMinutes`
; Test `e2e/approach-1-mocked/screens/devices.spec.ts` (remplace spa, lave-linge, imprimante,
prises).

- [ ] Step 1: E2E : consigne du spa ± 0,5 envoie `climate.set_temperature` ; prise PC → `switch`
  `turn_off` avec état optimiste ; spa `unavailable` → « Indisponible » ; lave-linge absent des
  données → pas de bloc, sauf widget visible → « Indisponible ».
- [ ] Step 2: échec. Step 3: implémenter (anneau de progression SVG pour l'imprimante). Step 4:
  verts ; commit.

### Task 11: Alertes et Réglages

**Files:** Create `src/app/screens/AlertsScreen.tsx` (depuis `screens/AlertsScreen.tsx`, même
logique : lues à l'ouverture, push via `usePushSubscription`, liens par `routeHref`),
`src/app/screens/SettingsScreen.tsx` (thème `Segmented`, pièces / capteurs / appareils affichés via
`toggleRoomVisibility`, `toggleSensorVisibility`, `toggleWidgetVisibility`, seuils via
`updateThresholds`, déconnexion Clerk) ; Test : E2E alertes existants adaptés,
`e2e/approach-1-mocked/screens/settings.spec.ts`.

- [ ] Step 1: E2E : masquer une pièce dans Réglages la retire de Maison et de « Tout éteindre » ;
  seuil de confort modifié → enregistré (`POST /api/user/preferences`) et rollback + toast si 500 ;
  thème Sombre appliqué. Step 2: échec. Step 3: implémenter. Step 4: verts ; commit.

### Task 12: Salle de contrôle (≥ 1280 px)

**Files:** Create `src/app/screens/ControlRoom.tsx` ; Modify `AppShell` (à ≥ 1280 px, l'écran Maison
est `ControlRoom` ; les autres écrans restent accessibles par `SideNav`) ; Test
`e2e/approach-1-mocked/screens/control-room.spec.ts` (projet desktop seulement).

- [ ] Step 1: E2E à 1440×900 : tous les blocs de la maquette sont présents sur la page (Lumières,
  Températures, Énergie et 12 mois si droit `history`, Caméras si droit `cameras`, Appareils,
  Le chat, Alarme et climat, Alertes si admin) ; basculer une pièce, changer le mode d'alarme et
  donner une ration marchent sans quitter la page ; sans droit `cameras`, le bloc Caméras manque et
  la page ne montre pas de trou. Step 2: échec. Step 3: implémenter en réutilisant les blocs des
  écrans mobiles (une grille CSS de trois colonnes, `grid-auto-flow: dense`). Step 4: verts ; commit.

### Task 13: Nettoyage, docs et vérification complète

**Files:**
- Delete: `src/screens/` (hors ce qui a été déplacé), `src/components/widgets/`,
  `src/components/ui/{WidgetGrid,ReorderItem,SectionNav,NavigationMenu,OverlayMenu,AppHeader,
  ThemeToggle,WidgetDateNav,WidgetChart,Panel,Card,PowerButton}.tsx` s'ils ne servent plus,
  `src/constants/sections.ts`, `src/constants/widgets.ts`, `src/hooks/useMasonryRows.ts`,
  `src/hooks/useSection.ts`, `src/lib/widget-detail.ts`, leurs tests et les E2E des anciens widgets.
- Modify: `STYLE-GUIDE.md` (réécrit pour le kit et les tokens), `CLAUDE.md` (sections Architecture,
  Refonte : remplacer la description de la refonte de novembre), `scripts/check-size.mjs` seulement
  si un budget doit bouger (raison dans le commit), `CACHE_BUSTER` si une forme en cache a changé.

- [ ] Step 1: supprimer, puis `npm run knip` : aucun fichier, export ni dépendance signalé.
- [ ] Step 2: `npx playwright test --project=mocked` puis le profil mobile ; régénérer les captures
  Linux via `update-snapshots.yml` après le push si des tests visuels changent.
- [ ] Step 3: `npm run verify` complet, vert.
- [ ] Step 4: commit « Refonte : nettoyage et documentation », push, PR #23 prête à relire.

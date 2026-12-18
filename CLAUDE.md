# CLAUDE.md — home (front)

Tableau de bord domotique : SPA **Vite 8 + React 19** installable en PWA, qui pilote Home Assistant
via le back `home-back` (lumières, climat, spa, prises, caméras Arlo, alarme, Petkit, énergie
Enedis/GRDF/Suez, météo). UI Tailwind 4 en écrans « Pièces » (thèmes clair, sombre et auto), auth
Clerk (Core 3), déployée sur Vercel depuis `main`. Navigateurs : Safari / iOS 16.4+, Chrome 111+, Firefox 128+.

## Commandes

```bash
npm run dev                    # Vite sur http://localhost:5173
npm run build                  # Build de prod → dist/ (lance check:dist)
npm run preview                # Sert le build de prod
npm run typecheck              # tsc --noEmit (Vite ne vérifie pas les types)
npm run lint                   # ESLint (sans --fix)
npm run test:unit              # Tests unitaires et composants (Vitest + Testing Library + MSW)
npm run test:coverage          # Idem avec couverture (v8)
npm run check:dist             # Après build : ni .map ni code de test dans dist/
npm run check:size             # Après build : budget gzip (JS au démarrage, chunks, CSS)
npm run knip                   # Fichiers, exports et dépendances morts (config : knip.json)
npm run format                 # Prettier sur tout le dépôt
npm test                       # E2E Playwright mockés (= test:e2e:mocked)
npm run test:e2e:mocked:mobile # E2E mockés, profil iPhone 14
npx playwright test -g "Nom" --project=mocked   # Un seul test
npm run verify                 # Toute la chaîne ci-dessous, dans l'ordre de la CI
```

## Vérifier ton travail

Avant de considérer une tâche terminée : `npm run verify`, soit `typecheck`, `lint`, `knip`,
`test:coverage` (seuils bloquants), `build` (avec `check:dist`), `check:size`, puis les E2E mockés
desktop et mobile (WebKit requis pour le mobile : `npx playwright install webkit` ; le mobile a
ses propres sélecteurs : navigation en barre basse, menu en feuille, bouton de fermeture). Tout doit passer ; knip ne doit signaler aucun fichier, export ni dépendance (son indice sur les `.css`
est attendu : `global.css` n'exporte rien). Un budget dépassé (`scripts/check-size.mjs`) se relève
volontairement, dans le même changement, avec la raison. Le pre-commit husky lance `tsc` puis
lint-staged (`eslint --fix`, `prettier --write` sur les fichiers indexés).

## Architecture

- `App.tsx` et `global.css` sont **à la racine**, pas dans `src/`. Point d'entrée : `src/main.tsx`
  (enregistre aussi le service worker `src/sw.ts` à la main).
- `src/services/` : un client par domaine (`ha.ts`, `energy.ts`, `petkit.ts`, `user.ts`), tous
  écrits avec `request<T>()` (`request.ts` : jeton, délai, annulation, `ApiError`), qui passe par
  `traceApi` (`client.ts` : retry 401 avec refresh de token partagé). Chaque requête demande son
  jeton à Clerk (`setTokenProvider`, posé par `UserContext`) : un jeton de session Clerk dure 60 s
  par défaut. Celui du contexte est fixé à la connexion (garde des requêtes et repli) : aucun
  minuteur ne le renouvelle, et un refresh après 401 ne change pas la valeur du contexte.
  `api.ts` n'est qu'un barrel de ré-export.
- `src/hooks/` : hooks TanStack Query par domaine ; clés dans `src/lib/query-keys.ts` (hiérarchiques,
  préfixe = domaine). Les calculs des widgets vivent dans des hooks (`useGasWidgetData`,
  `useFountainDay`…) ou des modules purs (`energy-series.ts`, `petkit/feeder-records.ts`,
  `lib/floors.ts`, `lib/home-summary.ts`).
- `src/context/` : `UserContext` (Clerk, profil, droits), `WidgetPreferencesContext` (widgets,
  pièces et capteurs masqués, seuils, lus dans le profil `/api/user/me` et enregistrés côté back
  avec rollback ; l'ordre enregistré n'est plus lu),
  `ThemeContext`, `QueryProvider`.
- `src/constants/entities.ts` : les `entity_id` Home Assistant dont dépend le tableau de bord ; un
  renommage dans HA se reporte là.
- `src/app/` : l'interface (direction « Pièces », décembre 2026). Pas de routeur : l'écran est le
  hash de l'URL (`routes.ts`, `useRoute` ; `#securite`, `#piece/salon`, `#chat`, `#historique`,
  `#alertes`, `#reglages` ; sans hash, Maison), les liens sont de simples `<a href>`, le retour
  arrière Android marche. Les anciens liens (`#animaux/feeder`, alertes déjà envoyées) ouvrent
  l'écran qui montre la même chose. `AppShell` (profil, premier chargement HA, retour au premier
  plan, `TabBar` en bas sur téléphone, `SideNav` dès 1280 px) ; `ScreenOutlet` choisit l'écran ;
  `useAccess` dit quels widgets (au sens des préférences : `lights`, `alarm`, `arlo`…) l'utilisateur
  voit selon ses droits, ce qu'il a masqué et ce que HA remonte, et donc quels onglets et écrans il
  peut ouvrir (un écran refusé, même par l'URL, ramène à Maison).
- Écrans (`src/app/screens/`) : `HomeScreen` (téléphone : phrase d'état, alarme et ration en un
  appui, jauges des pièces, températures), `ControlRoom` (dès 1280 px : toutes les informations
  sur une page, en réutilisant les blocs exportés par les autres écrans), `RoomScreen`, `CatScreen`,
  `SecurityScreen`, `EnergyScreen`, `history/HistoryScreen`, `DevicesScreen`, `AlertsScreen`,
  `SettingsScreen` (thème, pièces, capteurs et blocs affichés, seuils, catégories d'alertes,
  déconnexion). Briques visuelles : `src/components/kit/`.
- Écran **Historique** (`#historique`, droit `history`, `app/screens/history/`, ouvert depuis Énergie) : semaine, mois, année ou
  12 mois glissants (`rolling` : les 12 derniers mois complets, avancent d'un mois), comparaison avec
  la même période un an plus tôt (`lib/history/period.ts`), quantités ou euros
  (`lib/history/tariffs.ts` : Base réglementé, prix repère CRE du gaz, prix Suez de l'eau ; part
  consommation, abonnements exclus ; une nouvelle grille s'y ajoute à sa date d'effet). Vues Énergie
  (Enedis sur 3 ans, GRDF, Suez ; gaz par degré-jour et nuage gaz/température, carte horaire et talon
  de nuit depuis la courbe de charge, calendrier de l'année), Appareils, Climat, Animaux, Sécurité et
  Croiser. Les mesures longues viennent des statistiques HA (`GET /api/ha/statistics`), les usages
  (heures, cycles, détections, repas, alertes) des compteurs quotidiens du back
  (`GET /api/history/usage`, enregistrés chaque nuit depuis la mise en service : pas de passé). Une
  vue ne montre que les domaines dont le widget est visible, avec les mêmes capteurs et pièces
  masqués. Un jour à 0 d'Enedis, GRDF ou Suez n'est pas encore relevé : il est inconnu (ni dans les
  totaux, ni dans les moyennes « par jour ») ; l'écart à N-1 se calcule jour par jour sur les seuls
  jours connus des deux côtés (`comparableDayTotals`), quelle que soit la vue. L'écran est statique (en chunk à la demande, il cassait `check:dist`) ; ses graphiques
  recharts passent par `LazyHistoryCharts`. Clés `history` non persistées.
- `src/components/kit/` : briques de l'interface (`Surface`, `RoomGauge`, `Segmented`, `Switch`,
  `Stepper`, `BarStrip`…) ; `src/components/ui/` : `SecureImage`, `Sparkline`, `Skeleton`, toasts,
  `ProfileGuard`, `Button`, `ChartLoadBoundary`.
- `e2e/` : Playwright, `approach-1-mocked/` (seule suite ; projets desktop et mobile).
- Design system : `STYLE-GUIDE.md`. Guide des tests (unitaires et E2E) : `TESTING.md`.

## Pièges non évidents

- Performance : un callback passé à un bloc doit être stable (`useCallback` sur des dépendances
  stables, jamais sur l'objet renvoyé par `useMutation`). Recharts ne sert qu'à l'Historique,
  chargé au premier affichage (`LazyHistoryCharts`, `ChartLoadBoundary`) ; les autres graphiques
  sont en SVG ou en barres CSS. Les animations (`motion/react`) utilisent `m` sous
  `LazyMotion strict`. Une donnée d'un écran ne se charge que cet écran ouvert (rien d'historique
  au démarrage).
- `refetchOnWindowFocus` vaut **false** : le rafraîchissement au retour au premier plan est orchestré
  par `AppShell` via `visibilitychange`, **en arrière-plan** : jamais de voile bloquant, quel que
  soit l'âge des données.
- Premier affichage : seul le **premier** chargement de Home Assistant le retient (`isFirstLoad` de
  `useHAData`) ; s'il échoue, l'appli s'affiche quand même : une nouvelle tentative d'une requête
  sans données repasse en `pending` et ramenait l'appli derrière son chargeur, en boucle. Petkit
  (souvent lent) arrive après, la ration montre un squelette en attendant (`home-feed-loading`).
- Le cache React Query est **persisté dans localStorage** (`src/lib/query-client.ts`), par
  utilisateur et seulement pour les domaines de `PERSISTABLE_ROOT_KEYS`. Si tu changes la forme d'une
  donnée en cache, incrémente `CACHE_BUSTER`, sinon les clients relisent l'ancien format. Le cache
  relu a au plus **7 jours** (`MAX_AGE_MS`, `gcTime` au moins égal). Les états
  HA y sont écrits sans leurs groupes (`serializeCache`) ; l'appli attend la relecture
  (`useIsRestoring`) avant de se peindre.
- Données utilisateur sur l'appareil : tout est purgé au logout et au changement de compte
  (`src/lib/user-data.ts`). Une nouvelle clé localStorage contenant des données utilisateur doit
  commencer par `hsh` ; jamais de jeton en localStorage.
- Mises à jour de la PWA (`lib/app-update.ts`, branché dans `main.tsx`) : l'appli cherche une
  nouvelle version toutes les 30 min quand elle est à l'écran et à chaque retour au premier plan ;
  le nouveau service worker prend la main tout de suite, la page se recharge aussitôt si elle est
  cachée, sinon au prochain retour ou après 30 s sans interaction (jamais en plein usage).
- Alertes (admins seulement, comme côté back) : la cloche de l'en-tête de Maison (`HomeHeader`,
  pastille des non lues) ouvre `#alertes` (`app/screens/AlertsScreen.tsx`) : les alertes des 30 derniers jours (`GET /api/notifications` ;
  cloche et push sont le seul canal, Telegram a été retiré), lues à l'ouverture, chacune ouvrant son écran
  (`lib/alert-notifications.ts`, partagé avec le service worker) ; et l'interrupteur des
  notifications push de l'appareil (`usePushSubscription`, clé VAPID du back). Le service worker
  affiche le push et prévient la page (`hsh-push-received`), qui recharge la liste ; la liste se
  relit aussi toutes les 60 s. Sans `VAPID_*` côté back, la cloche marche, le push non.
- Service worker (`src/sw.ts`) : seules les lectures lentes du back (historique, énergie) passent par
  le cache API, décidé par `src/lib/sw-cache-policy.ts`. N'y ajoute ni profil, ni préférences, ni
  états temps réel, ni images.
- Permissions : `canAccessHistory` / `canAccessCameras` sont calculés dans `UserContext` par
  `hasPermission` (`src/utils/permissions.ts`), qui reproduit la règle du back (drapeau du groupe ou
  groupe admin). `useAccess` en tire les blocs, onglets et écrans visibles.
  `canControlAlarm` reproduit `canCallHAService` du back pour l'alarme (admin, ou groupe `user`
  avec `alarm_control` ; jamais `children`) : sans lui, l'alarme se montre sans commandes, car
  le back enverrait un 403. Un bloc qui plante au rendu (date invalide du back) est remplacé par
  « indisponible » (`BlockBoundary`, autour de chaque écran et de chaque bloc de Maison et de la
  salle de contrôle), jamais l'écran entier.
- Tests unitaires (Vitest + Testing Library + MSW, `src/**/*.test.ts(x)`) : le réseau passe par
  MSW (`src/test/msw-server.ts`, toute requête non gérée échoue) et `VITE_API_URL` vaut un hôte
  `.invalid`. Seuils de couverture bloquants dans `vitest.config.mts` (80 % par fichier, 95 % sur les
  modules sensibles). Un bug connu non corrigé se documente par un `it.fails` nommé `Bxx: …`.
- Les services lèvent une `ApiError` sur toute réponse non OK (jamais un `{ success: false }`
  silencieux) : c'est ce qui déclenche le retry 401 de `traceApi` et le rollback des mutations. Une
  écriture qui échoue est annulée à l'écran et expliquée par un toast (`lib/action-feedback.ts`).
- Home Assistant en lecture : métadonnées par `GET /api/ha/metadata`, prévisions météo par
  `GET /api/ha/forecast`. `POST /api/ha/template` est réservé aux admins côté back : le front ne
  l'appelle plus. `POST /api/ha/call` ne sert qu'aux actions.
- Images servies par le back (`/api/ha/media`, `/api/ha/image`, caméras) : elles exigent l'en-tête
  `Authorization`, le back refuse `?token=`. Utilise `SecureImage` (fetch + URL blob, relance après un
  401, `keepPrevious` pour garder l'image pendant le rechargement), jamais un `<img src>` direct ni
  le jeton dans l'URL. La CSP n'autorise plus `data:` en `img-src`.
- Le projet vient d'une app Expo / React Native : il n'en reste **aucune** dépendance, n'en
  réintroduis pas (ni `lucide-react-native`, ni props `onPress`/`onLayout` sur les primitives).
- Tailwind 4 : pas de `tailwind.config.js`, le thème est dans `global.css` (`@theme`, couleurs
  `--color-*` sur les variables HSL, variante `dark` par `@custom-variant`). Les hauteurs de ligne
  des tailles de texte y sont ramenées aux valeurs de v3, et le curseur « main » des boutons y est
  rétabli : ne les retire pas sans comparer les captures. Classes triées par
  `prettier-plugin-tailwindcss` ; classes inconnues ou en conflit refusées par ESLint
  (`better-tailwindcss`).
- ESLint 10, configuration flat (`eslint.config.mjs`), `--max-warnings 0`. Les règles React Hooks /
  React Compiler viennent de `eslint-plugin-react-hooks` ; leurs copies `@eslint-react` sont
  éteintes. Écriture React 19 imposée : `ref` en prop (pas de `forwardRef`), `<Context>` comme
  fournisseur, `use(Context)`, refs nommées `…Ref`.
- `eslint-plugin-sonarjs` (règles de SonarQube, sans service externe) : complexité cognitive au plus
  15 par fonction ; les fichiers qui dépassaient à son adoption ont leur plafond dans
  `COGNITIVE_COMPLEXITY_BASELINE` (`eslint.config.mjs`), à baisser quand on les refactore, jamais à
  relever. Ternaires imbriqués admis. Un faux positif se coupe sur sa ligne avec la raison
  (`// eslint-disable-next-line sonarjs/… -- raison`).
- Vite 8 (Rolldown) : le découpage se règle par `build.rolldownOptions.output.codeSplitting`.
  Toucher à ce découpage peut laisser du code de test dans le build : `check:dist` le détecte, ne
  le contourne pas.
- Clerk Core 3 (`@clerk/react`) : la connexion Google passe par `useSignIn` de
  `@clerk/react/legacy` (la nouvelle API `signIn.sso` change la redirection, non vérifiable en E2E) ; `getToken` lève `ClerkOfflineError` hors
  ligne, à distinguer d'une session expirée. Les E2E simulent Clerk : tout changement d'auth se
  recette sur une preview Vercel.
- Deux instances Clerk (depuis le 22 novembre 2026). **Production** : application « secondaire »
  de `psaltery.org`, Frontend API sur `clerk.home.psaltery.org` (enregistrements DNS Cloudflare en
  _DNS only_), accès **Invite-only** (comptes créés à la main dans Clerk), connexion Google avec les
  identifiants OAuth du propriétaire (Google Cloud Console), clé `pk_live_…` dans la variable Vercel
  `VITE_CLERK_PUBLISHABLE_KEY` (environnement Production) ; c'est le seul domaine Clerk de la CSP.
  **Développement** (`eager-penguin-61.clerk.accounts.dev`, `pk_test_…`) : `.env.local` seulement.
  Changer d'instance = clé ici + clés du back + domaine dans `vercel.json`, et chaque utilisateur
  se reconnecte (le back rattache ses données par e-mail).
- Variables d'env dans `.env.local` : `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_URL` (défaut : prod).
  `VITE_TEST_MODE=true` active l'auth simulée utilisée par Playwright. C'est une constante de build
  (`__APP_TEST_MODE__`, `vite.config.mts`) : rien ne l'active à l'exécution et le build de prod n'en
  contient rien (`npm run check:dist`). Un `npm run dev` sans cette variable ne sert pas aux E2E.
- En-têtes de sécurité (CSP, HSTS, Permissions-Policy) : `vercel.json`, vérifiés par
  `src/test/vercel-headers.test.ts`. Une nouvelle origine (API, Clerk) doit y être ajoutée.
- CI GitHub (Node de `.nvmrc`, sauf dans l'image Playwright). Le dépôt est **public** : les runners
  GitHub standard ne consomment aucune minute du quota du compte (les restrictions de novembre 2026,
  quand le dépôt était privé, ont été levées le 22 novembre 2026). Chaque workflow tourne sur les PR
  vers `main` et sur `main` après la fusion (une fusion squash sur une base ancienne produit un arbre
  qu'aucune PR n'a vérifié) ; sur `main`, un changement limité aux `.md` les saute, jamais sur une PR
  (la règle de `main` exige `ci.yml` et `e2e.yml`, voir plus bas) ; un nouveau push annule le run
  en cours ; `workflow_dispatch` permet un run à la main. `ci.yml` (job `checks` : la chaîne
  ci-dessus sans les E2E) ; `e2e.yml` (E2E desktop et mobile dans l'image Docker de Playwright, à
  garder à la version de `@playwright/test`, comme dans `update-snapshots.yml` : changer de version
  impose de régénérer les captures Linux). Les E2E tournent sur un build de test
  (`vite build --outDir dist-e2e` + `vite preview`, service worker bloqué), 4 workers : 2,7 au lieu
  de 5 min en local, 6,6 au lieu de 7,9 min sur le runner GitHub, plus lent ; `security-audit.yml`
  (`npm audit --package-lock-only --omit=dev --audit-level=high`, sans `npm ci` : seules les
  dépendances de prod bloquent, le rapport complet reste en artefact ; plus Dependency Review ; sur
  les PR qui touchent `package.json` / `package-lock.json`, et chaque semaine) ;
  `update-snapshots.yml` (manuel : régénère les captures Linux des tests visuels). CodeQL (analyse
  de sécurité du TypeScript et des workflows, suite « Extended ») tourne en **configuration par
  défaut** de GitHub (Settings → Code security), sans fichier : n'ajoute pas de `codeql.yml`, les
  deux configurations ne coexistent pas. Résultats dans Security → Code scanning. Dependabot
  (`.github/dependabot.yml`) ouvre chaque lundi une PR groupée (npm mineures et correctifs, actions
  GitHub), une PR par version majeure, et une PR de sécurité dès qu'une faille est publiée ; la CI
  les vérifie comme les autres. `@playwright/test` en est exclu : il se met à jour à la main avec
  l'image Docker et les captures Linux. Signalement des failles : `SECURITY.md` (signalement privé
  de GitHub). Règle de branche sur `main` (Settings → Rules, sans contournement) : PR obligatoire
  (0 approbation), force-push et suppression interdits, vérifications exigées : le job de `ci.yml`
  (« Types, lint, unit tests, build »), celui de `e2e.yml` et CodeQL. Un contrôle exigé doit
  tourner sur toute PR : pas de `paths-ignore` sur `pull_request` dans `ci.yml` et `e2e.yml`.

## Refonte « Pièces » de décembre 2026 : état et reprise

L'interface a été refaite de zéro (spec `docs/superpowers/specs/2026-12-17-refonte-front-design.md`,
plan `docs/superpowers/plans/2026-12-17-refonte-front.md`, maquettes : canevas Claude « Refonte
Home — directions », page Pièces). Elle remplace la version « Bento » de novembre (sections,
masonry, tuiles de résumé, tons néon, widgets repliables, réordonnancement) : rien n'en reste.
Le back, les services, hooks de données, permissions et le cache n'ont pas bougé. Visuel :
`STYLE-GUIDE.md`.

**Règles décidées avec l'utilisateur (à respecter)**

- Les quatre gestes fréquents (lumières, températures, alarme, ration du chat) se font depuis
  Maison en un appui, sans confirmation ; un geste fréquent qui demande d'ouvrir un écran est un
  échec. Alarme : un appui = absence (`alarm_arm_away`) ou coupée ; la Nuit est sur Sécurité.
- Scènes Hue d'une pièce (`roomScenes`, `lib/rooms.ts` : groupe Hue, pièce HA ou nom « <pièce>
  <scène> ») : appui long (ou clic droit) sur sa jauge de Maison, et bloc « Scènes » de son écran.
- Sur ordinateur (≥ 1280 px), **toutes les informations sur une seule page** (`ControlRoom`), avec
  les mêmes blocs que le mobile ; un bloc sans droit ou masqué disparaît.
  Elle montre aussi ce que le téléphone garde sur ses écrans : 30 jours par compteur, courbes 24 h
  des capteurs intérieurs, détections des caméras, prévisions à 4 jours, toutes les clims.
- Alarme déclenchée ou en délai d'entrée : en rouge, et la phrase d'accueil le dit ; injoignable :
  « Indisponible », sans commandes.
- Pièces et capteurs masqués exclus partout : jauges, « Tout éteindre » (n'agit que sur les pièces
  visibles), températures, courbes, historique. Le code de sélection est partagé, pas dupliqué
  (`lib/temperature-sensors.ts`, `lib/printer.ts`, `lib/arlo.ts`, `lib/comfort.ts`,
  `lib/home-summary.ts`, `lib/room-climate.ts`).
- « Dehors » = capteur visible de l'étage ou de la pièce « Extérieur », la météo seulement à défaut ;
  le salon = capteur de la pièce « Salon », à défaut le premier capteur intérieur visible.
- La ration apparaît aussitôt (`useOptimisticFeed`) et se compte en rations, pas en grammes.
- Caméras : la dernière image connue, jamais de capture au chargement ; « Prendre une photo » à la
  demande. Sans le droit caméras, seule l'alarme reste sur Sécurité.
- Énergie : dernier jour connu et écart à la veille, 30 jours en barres, 7 jours contre la semaine
  d'avant sur les seuls jours connus des deux côtés (un jour à 0 = pas encore relevé), euros du
  mois hors abonnement. Sans le droit historique, ni Énergie ni Historique.
- Un appareil visible qui ne remonte rien : « Indisponible ».
- Retirés volontairement : pompe, filtration et bulles du spa, réordonnancement des widgets, nombre
  sur la cloche (une pastille suffit).
- Couleurs : tokens uniquement, aucune valeur en dur.

**Flux de travail** (à reprendre)

1. Partir de `origin/main` : `git fetch origin main && git checkout -B claude/<branche> origin/main`.
2. `npm run verify` (Node 24) avant de pousser ; voir `TESTING.md` pour l'environnement local.
3. Pousser sans `--force` : la branche distante garde l'historique des PR déjà fusionnées, d'où un
   commit `git merge -s ours origin/<branche>` avant le push (le diff reste celui du changement).
4. PR vers `main`, CI verte (`ci.yml`, `e2e.yml`, CodeQL), puis fusion **squash**. Un échec
   d'un run sur `main` après la fusion se corrige en priorité.
   Demande de l'utilisateur (15 novembre 2026) : un changement terminé et vérifié est poussé, mis en
   PR et fusionné **automatiquement** dès que la CI est verte, sans lui redemander.

**À vérifier en production**

- Tout a été vu avec les données simulées des E2E. À contrôler sur `home.psaltery.org` avec les
  vraies données : glissement d'intensité sur une pièce (groupe et ampoules), ration, mode Nuit de
  l'alarme et son journal, vignettes des deux caméras, dates des derniers relevés Enedis, GRDF et
  Suez, lave-linge (absent des données E2E par défaut), connexion Google (non couverte par les E2E).
- Une preview Vercel ne sert pas à recetter (CORS du back, voir `TESTING.md`) ; ajouter l'origine de
  preview à `home-back` permettrait de le faire.

## Projet multi-dépôts

- Ce dépôt est le front. Le back est `../home-back` (Next.js API + Prisma + Vitest), avec son propre
  `CLAUDE.md`.
- Back de prod : `https://home-back.psaltery.org` ; front de prod : `https://home.psaltery.org`.
  En production, le back n'autorise que l'origine du front dans sa liste CORS ; `localhost:5173`
  seulement hors production : `npm run dev` vise donc un back local (`VITE_API_URL`).
- Contrat : chaque appel envoie `Authorization: Bearer <JWT Clerk>`. Les erreurs du back ont la forme
  `{ error, details, code }` ; le front réagit aux codes `USER_NOT_FOUND` et `IP_RESTRICTED`.
- **Toute nouvelle route du back implique son client dans `src/services/<domaine>.ts`** (ré-exporté
  par `api.ts`) **et son mock dans `e2e/fixtures/api-mocks.ts`** ; inversement, tout appel ajouté ici
  doit exister côté back. Une modification de format de réponse se fait dans les deux dépôts.
- Actions Home Assistant : le back n'accepte des comptes non admin (la famille) que les services
  listés dans `DASHBOARD_ACTIONS` (`../home-back/lib/permissions.ts`), ceux qu'appelle
  `performAction` aujourd'hui. Un nouveau domaine ou service appelé ici s'y ajoute dans le même
  changement, sinon la famille reçoit un 403 (seul l'admin passe).

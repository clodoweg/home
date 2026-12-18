# Guide de style — Home (direction « Pièces »)

Interface refaite en décembre 2026 (spec : `docs/superpowers/specs/2026-12-17-refonte-front-design.md`).
On organise par **écran** (Maison, Pièce, Le chat, Sécurité, Énergie, Historique, Appareils,
Alertes, Réglages), plus une **salle de contrôle** sur ordinateur : jamais par widget.

## Structure

- `src/app/` : coquille (`AppShell`), navigation (`TabBar` sur téléphone, `SideNav` dès 1280 px),
  routes portées par le hash (`routes.ts`, `useRoute`), droits (`useAccess`), écrans
  (`screens/`). `ScreenOutlet` choisit l'écran ; l'accueil est `ControlRoom` dès 1280 px,
  `HomeScreen` en dessous.
- `src/components/kit/` : les briques de l'interface (ci-dessous). `src/components/ui/` : ce qui
  n'est pas visuel ou vient d'avant (`SecureImage`, `Sparkline`, `Skeleton`, `Toaster`,
  `ProfileGuard`, `Button`, `ChartLoadBoundary`).
- Un bloc réutilisé entre un écran et la salle de contrôle est exporté par son écran
  (`AlarmBlock`, `CamerasSection`, `TodayStrip`, `FountainBlock`, `ClimateBlock`…) : pas de copie.

## Couleurs

Toutes les couleurs passent par les tokens de `global.css` (`@theme`, valeurs par thème dans
`:root` et `.dark`, variables `--pc-*`). Aucune couleur en dur dans un composant.

| Token      | Clair     | Sombre    | Usage                                                              |
| :--------- | :-------- | :-------- | :----------------------------------------------------------------- |
| `canvas`   | `#EDEEF0` | `#121419` | fond de l'appli                                                    |
| `surface`  | `#FFFFFF` | `#1D2027` | blocs, lignes                                                      |
| `ink`      | `#16181D` | `#ECEEF2` | texte ; fond des éléments inversés (alarme armée, bouton)          |
| `muted`    | `#5B6270` | `#A1A8B4` | texte secondaire, légendes                                         |
| `line`     | `#DADDE2` | `#2A2E36` | filets, bordures, squelettes                                       |
| `gauge`    | `#FBD38D` | `#7A5A1E` | jauge d'une lumière allumée (remplit selon l'intensité)            |
| `accent`   | `#3B6FD9` | `#7EA6F2` | seul accent : liens, données, interrupteurs actifs                 |
| `data`     | `#C9CED8` | `#3A3F49` | barres et courbes hors dernier point, « un an plus tôt »           |
| `comfort`  | `#EEF1F5` | `#262A32` | bande de la zone de confort                                        |
| `success`  | `#D7EFDF` | `#1F4630` | fond d'un état bon (ration servie, heures de confort)              |
| `danger`   | `#B42318` | `#F97066` | erreur, alerte, bouton destructif                                  |
| `selected` | `#E3E8F4` | `#2B3550` | option choisie d'un `Segmented`                                    |
| `humidity` | `#0B8A73` | `#2FC4A5` | courbe d'humidité (`ClimateChart`), la température est en `accent` |

- Le texte garde `ink` ou `muted`, jamais la couleur d'une série.
- Élément inversé (alarme armée, bouton principal) : `bg-ink text-surface`.
- Graphiques : une teinte (`accent` pour le dernier point ou la barre du jour, `data` pour le
  reste), bande `comfort` pour la zone de confort, `aria-label` qui résume la donnée. Recharts
  (Historique seulement) : couleurs par `var(--pc-*)`, `isAnimationActive={false}`.
- Tout rendu se vérifie en clair **et** en sombre (classe `dark` sur `<html>`, thème Auto =
  système).

## Typographie

Figtree (variable, auto-hébergée : la CSP n'autorise que `font-src 'self'`).

| Usage          | Classes                                                      |
| :------------- | :----------------------------------------------------------- |
| Titre d'écran  | `ScreenTitle` (34 px / 800, `tracking-[-0.02em]`)            |
| Titre de bloc  | `Surface` / `Section` (`text-[19px] font-bold`)              |
| Grand chiffre  | `text-[40px] font-extrabold tracking-[-0.03em]` (26 à 40 px) |
| Texte, légende | `text-sm` / `text-xs text-muted`                             |

Les hauteurs de ligne des tailles de texte sont celles de Tailwind 3 (`@theme`) : ne pas les
retirer sans comparer les captures.

## Formes

- Rayons : `rounded-block` (22 px, blocs), `rounded-row` (16 px, lignes et petites cartes),
  `rounded-full` (pastilles, boutons).
- Pas d'ombre portée, pas de dégradé décoratif, pas de grille de cartes identiques.

## Kit (`src/components/kit/`)

| Composant     | Rôle                                                                     |
| :------------ | :----------------------------------------------------------------------- |
| `Surface`     | bloc blanc (ou sombre) avec titre et action facultatifs                  |
| `Section`     | titre et contenu posés sur le fond, sans bloc                            |
| `RoomGauge`   | ligne d'une pièce : appui = allumer / éteindre, glisser = intensité, `›` |
| `Segmented`   | choix parmi quelques options (mode d'alarme, période, thème)             |
| `Switch`      | interrupteur (prises, visibilité), `role="switch"`                       |
| `Stepper`     | valeur avec − et + (consigne, intensité)                                 |
| `BarStrip`    | une barre fine par jour, un trou pour un jour inconnu                    |
| `ScreenTitle` | grand titre d'écran et sa ligne                                          |
| `BackLink`    | « ‹ Maison » en tête d'un écran ouvert depuis un autre                   |

Un nouveau besoin réutilise ces briques avant d'en créer une ; une nouvelle brique va dans le kit
avec son test (`kit.test.tsx`).

## États

- Chargement : `Skeleton` à la forme du contenu final ; le chargeur plein écran n'attend que le
  premier chargement de Home Assistant.
- Échec d'une écriture : l'état revient en arrière et un toast l'explique
  (`lib/action-feedback.ts`).
- Appareil visible qui ne remonte rien : « Indisponible », jamais `NaN` ni une ligne vide.

## Responsive

Mobile d'abord (Android en PWA). Dès `xl` (1280 px) : barre latérale et salle de contrôle (deux
colonnes empilées, toutes les informations sur une page). Pas d'autre point de rupture structurel.

## Animations

Transitions CSS courtes (`transition-colors`, `transition-transform`). `motion` (`motion/react`, `m` sous
`LazyMotion strict`) ne sert plus qu'aux toasts. Pas d'animation d'entrée des blocs.

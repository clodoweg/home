---
name: new-widget
description: Ajoute un nouveau bloc (appareil, donnée, contrôle) à l'interface « Pièces » : données, écran, salle de contrôle, préférences, droits et tests E2E mockés. À utiliser quand on expose une nouvelle chose de la maison dans l'appli.
argument-hint: '<id> [description]'
---

# Ajouter un bloc à l'interface

Bloc demandé : $ARGUMENTS. Choisis un `id` en snake_case (ex. `bambu_lab`) : c'est la clé des
préférences (`hiddenWidgets`) et des droits, gardée sous le nom historique de « widget ».

## 1. Données

- Un hook par domaine dans `src/hooks/` (`createTokenQuery` ou `useQuery`, clé ajoutée à
  `src/lib/query-keys.ts`, calculs dans le hook ou un module pur de `src/lib/`, pas dans le
  composant). Une route back nécessaire → client `request<T>()` dans `src/services/<domaine>.ts`
  (route vérifiée dans `../home-back`, mock E2E ajouté). Une action HA nouvelle → service ajouté à
  `DASHBOARD_ACTIONS` du back dans le même changement.
- `entity_id` Home Assistant fixes dans `src/constants/entities.ts`.
- Écriture : mise à jour optimiste, retour en arrière et toast en cas d'échec
  (`.claude/rules/data-hooks.md`).

## 2. Accès et préférences

1. `src/app/useAccess.ts` : ajoute `<id>` à `WIDGET_IDS` ; s'il dépend d'un droit ou de ce que HA
   remonte, ajoute la règle dans `allowed`. S'il doit faire apparaître un onglet, complète
   `visibleTabs` (`src/app/routes.ts`).
2. `src/app/screens/SettingsScreen.tsx` : son libellé dans `WIDGET_LABELS` (liste « Blocs
   affichés »).

## 3. Interface

- Le bloc vit dans l'écran de son domaine (`src/app/screens/<Écran>.tsx`), affiché seulement si
  `visibleWidgets.has('<id>')`, construit avec le kit (`src/components/kit/` : `Surface`, `Switch`,
  `Stepper`, `Segmented`, `BarStrip`…) et les tokens de `STYLE-GUIDE.md`.
- Exporte-le et ajoute-le à `src/app/screens/ControlRoom.tsx` : sur ordinateur, toutes les
  informations tiennent sur une page.
- Chargement (`Skeleton` à la forme finale), absence de données (« Indisponible ») et erreur.
  `data-testid` sur le bloc (`<écran>-<id>`). En-tête de fichier et JSDoc
  (`.claude/rules/code-comments.md`).

## 4. Tests

- Unitaires : le hook et la logique pure, dans le même dossier (MSW, seuils de couverture
  bloquants : `.claude/rules/unit-tests.md`).
- E2E : données dans `e2e/fixtures/mock-data/` (entités HA dans `ha-states.ts`, incluses dans
  `ALL_HA_STATES` ; route dédiée dans `mockAllApis`, glob terminé par `**`). Un `test()` dans
  `e2e/approach-1-mocked/screens/<écran>.spec.ts` (visibilité, contenu, action : l'appel exact reçu
  par le mock, cas vide) et le bloc dans `control-room.spec.ts`. Droits :
  `e2e/approach-1-mocked/permissions/*-view.spec.ts`.

## 5. Vérification

```bash
npx playwright test -g "<NomDuDescribe>" --project=mocked --project=mocked-mobile
npm run verify   # typecheck, lint, knip, unitaires + couverture, build, budget, E2E desktop et mobile
```

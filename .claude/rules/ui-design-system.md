---
paths:
  - 'src/components/**'
  - 'src/screens/**'
  - 'src/app/**'
  - 'App.tsx'
  - 'global.css'
---

# UI et design system

Le détail (tokens, typographie, rayons, kit, états) est dans `STYLE-GUIDE.md` : consulte-le avant
toute modification visuelle. Règles essentielles :

- On organise par écran (`src/app/screens/`), jamais par widget. Réutilise les briques de
  `src/components/kit/` avant d'en créer une ; un bloc partagé avec la salle de contrôle est
  exporté par son écran, pas recopié.
- Couleurs uniquement par les tokens (`bg-canvas`, `bg-surface`, `text-ink`, `text-muted`,
  `border-line`, `bg-gauge`, `text-accent`, `bg-data`…), jamais de valeur en dur.
- Tout rendu doit fonctionner en thème clair **et** sombre (classe `dark` sur `<html>`).
- Chargement : `Skeleton` à la forme du contenu final. Un spinner (`Loader2`) reste acceptable pour
  une action en cours sur un bouton.
- Animations JS : motion (`motion/react`, composants `m`). Les transitions CSS Tailwind restent
  autorisées. Pas d'animation d'entrée des blocs.
- Identifiants de test : `data-testid` directement sur l'élément (`<écran>-<bloc>`, ex.
  `security-cameras`) ; `Surface` et `Section` le transmettent.

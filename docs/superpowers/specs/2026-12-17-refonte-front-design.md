# Refonte intégrale du front : direction « Pièces »

Date : 17 décembre 2026. Demandée par Julien. Maquettes : canevas « Refonte Home — directions »,
page **Direction Pièces** (https://claude.ai/artifact/GwkMgiM5SX5XPgTBmRRpDK).

## Intention

Julien trouve le front actuel peu premium, les informations mal accessibles et le layout daté. On
repart de l'usage réel, pas des widgets existants :

- appareil principal : **Android en PWA** ; ordinateur de temps en temps ;
- gestes fréquents : **lumières, températures, alarme, croquettes du chat** ;
- tout le reste (énergie, caméras, spa, lave-linge, imprimante, historique) est consulté, rarement
  piloté.

Réussite : les quatre gestes se font depuis l'écran d'ouverture en un appui, sans défiler pour les
trois premiers ; chaque autre domaine est à au plus deux appuis ; l'interface ne ressemble plus à une
grille de cartes générique.

## Objectifs, non-objectifs, anti-objectifs

Objectifs
- Nouvelle interface complète en direction « Pièces » (maquettes validées le 17 décembre).
- Thèmes clair et sombre, plus « Auto » (suit le système).
- Mêmes fonctions qu'aujourd'hui, réorganisées par écran plutôt que par widget.
- Une vue ordinateur : « salle de contrôle » dense, dans le même style (maquette à faire en début de
  chantier, voir Reste à décider).

Non-objectifs
- Changer le back, l'auth Clerk, le cache React Query, le service worker, les permissions ou les
  services : ils restent tels quels. Une route n'est ajoutée que si un écran en a besoin.
- Nouvelles fonctions métier (scènes, automatisations…).

Anti-objectifs (échec même si « ça marche »)
- Un geste fréquent qui demande d'ouvrir un écran ou de confirmer.
- Un retour au kit de cartes identiques en grille, aux tuiles de résumé qui doublonnent les écrans,
  aux dégradés décoratifs.
- Une régression de droits : la famille ne doit voir ni piloter que ce qu'elle peut aujourd'hui.

## Contraintes

- Reprend toutes les règles de `CLAUDE.md` non liées à l'UI : `request<T>()`, `ApiError`, toasts
  d'échec avec rollback, `SecureImage`, pas de jeton en URL, CSP, `hsh` pour les clés localStorage,
  `CACHE_BUSTER` si la forme du cache change, `DASHBOARD_ACTIONS` côté back pour tout nouveau
  service appelé (`alarm_arm_night` y est déjà).
- Pièces et capteurs masqués exclus partout (compteurs, « Tout éteindre », courbes).
- Données affichées seulement si l'écran est ouvert (pas de chargement d'historique au démarrage).
- `npm run verify` vert, budgets de taille compris ; E2E réécrits pour les nouveaux écrans.

## Approches envisagées

1. **Refaire la couche d'interface sur les fondations actuelles** (retenue). On garde `services/`,
   les hooks de données, `context/` (utilisateur, préférences, thème, requêtes), `lib/` (calculs
   purs), le service worker et l'auth ; on remplace `screens/`, `components/`, `constants/sections`
   et `widgets`, `global.css`. Le gros du risque (auth, cache, droits) est déjà testé.
2. **Nouveau projet vierge** puis recopie des services. Plus « propre » sur le papier, mais refait
   l'auth Clerk, la PWA, la CSP et le cache pour rien, et perd la couverture de tests existante.
3. **Restyler l'existant** (thème et cartes) sans toucher la structure. Rapide, mais garde
   l'organisation par widgets que Julien rejette.

Choix : 1, décidé par Claude (Julien a laissé le « comment » ouvert).

## Le design

### Système visuel
- Police **Figtree** (400 à 800), auto-hébergée (CSP, PWA hors ligne).
- Clair : fond `#EDEEF0`, surfaces `#FFFFFF`, encre `#16181D`, texte secondaire `#5B6270`, filets
  `#DADDE2`. Sombre : fond `#121419`, surfaces `#1D2027`, encre `#ECEEF2`, secondaire `#A1A8B4`.
- Lumière allumée : jauge ambre `#FBD38D` (sombre `#7A5A1E`) qui remplit la ligne selon
  l'intensité. Accent unique : bleu `#3B6FD9` (sombre `#7EA6F2`), pour les liens, données et
  interrupteurs actifs. Alarme armée : carte inversée (fond encre, texte surface).
- Rayons : 22 px (grands blocs), 16 px (lignes, petites cartes), 999 px (pastilles). Pas d'ombres
  portées. Titres d'écran 34 px / 800.
- Graphiques : une seule teinte (bleu), dernier point ou barre en accent, gris `#C9CED8` pour le
  reste et pour « un an plus tôt » ; bande grise pour la zone de confort. Chaque graphique a un
  `aria-label` qui résume la donnée.

### Navigation
- Barre basse, 4 onglets : **Maison, Sécurité, Énergie, Appareils** (un onglet disparaît sans droit
  ou sans appareil visible). Pas de routeur : l'écran reste porté par le hash (`#securite`,
  `#piece/salon`, `#chat`, `#historique`, `#alertes`, `#reglages`), retour arrière Android
  compris.
- En-tête de Maison : date, cloche des alertes (admins, pastille des non lues), avatar vers
  Réglages.

### Écrans (mobile)
- **Maison** : phrase d'état (« 3 pièces allumées, 20,4° au salon » ; « Maison protégée » si
  armée) ; deux gros boutons : alarme (un appui = absence / couper) et ration du chat (un appui,
  ration optimiste, lien vers l'écran du chat) ; « Lumières » : une ligne par pièce visible, jauge
  d'intensité, appui = allumer/éteindre, glisser horizontalement = intensité, `›` = écran de la
  pièce ; « Tout éteindre » ; « Températures » : une carte par capteur visible, avec humidité ou
  remarque de confort, plus « Dehors » (capteur extérieur, sinon météo) et la prévision courte.
- **Pièce** : intensité globale et chaque lampe, courbe 24 h de température avec zone de confort et
  humidité, climatisation de la pièce s'il y en a une (consigne, modes).
- **Le chat** : bouton ration, repas du jour sur une frise 24 h, grammes par jour sur 7 jours,
  fontaine (eau, passages, filtre).
- **Sécurité** : alarme en trois modes (Absence, Nuit, Coupée) avec qui l'a changée et quand ;
  caméras (droit caméras) avec dernière image sans capture automatique et « Prendre une photo » ;
  détections du jour et sur 7 jours, derniers événements.
- **Énergie** : onglets Électricité, Gaz, Eau ; dernier jour connu et écart à la veille ; 30 jours en
  barres ; 7 jours contre la semaine d'avant (jours connus des deux côtés) ; euros du mois hors
  abonnement ; un repère par énergie (talon de nuit, kWh par degré-jour, moyenne d'eau) ; lien
  « Historique et comparaisons ». Droit historique requis, comme aujourd'hui.
- **Historique** : la logique actuelle (`screens/history`, `lib/history`) restylée ; domaines en
  pastilles (Énergie, Climat, Appareils, Animaux, Sécurité), périodes (Semaine, Mois, Année,
  12 mois), kWh ou €, comparaison N-1, tableau récapitulatif.
- **Appareils** : spa (température, consigne, chauffe, filtration et bulles), lave-linge, imprimante
  3D (progression, fichier, temps restant), prises (puissance, interrupteur). Un appareil visible qui
  ne remonte rien affiche « Indisponible ».
- **Alertes** : interrupteur push de l'appareil, alertes des 30 jours groupées par jour, chacune
  ouvre son écran.
- **Réglages** : thème, pièces, capteurs et appareils affichés, seuils de confort, déconnexion.
  Le réordonnancement manuel des widgets disparaît.

### Ordinateur
Une « salle de contrôle » qui rassemble **toutes les informations sur une seule page** à partir de
1280 px (demande de Julien, 17 déc.), mêmes composants que le mobile, sur trois rangées :
- en-tête : phrase du jour, bouton de l'alarme, « Donner une ration » ;
- Lumières (toutes les pièces, jauges) et Températures (courbe 24 h, humidité, Dehors) ;
- Énergie (électricité, gaz, eau sur 30 jours), Caméras (vignettes et journal), Appareils (spa,
  lave-linge, imprimante, prises) ;
- Le chat (repas du jour, grammes sur 7 jours, fontaine), Alarme et climat (trois modes, consigne
  de la clim du salon, prévisions 4 jours), 12 mois (comparaison N / N-1) et Alertes.
Un bloc dont l'utilisateur n'a pas le droit ou le widget masqué disparaît, la grille se resserre.
La barre latérale mène aux écrans détaillés (Pièce, Historique, Réglages…). Maquette : planche
« Ordinateur » du canevas, validée sur le principe.

## Ce qui disparaît
Grille masonry, tuiles de résumé de l'accueil, notion de widget repliable, écran de réordonnancement,
sections actuelles, palette néon, `WIDGET_CONFIG` et tons de domaine. Les préférences enregistrées
gardent leur forme côté back ; l'ordre des widgets n'est plus lu.

## Reste au constructeur
- Découpage en composants et noms de fichiers ; geste de glissement (Pointer Events) et ses seuils.
- Calcul de l'intensité d'une pièce (moyenne des lampes allumées, proposition).
- Ordre de livraison (proposé dans le plan) et réécriture des tests E2E au fil des écrans.

## Reste à décider avec Julien
- Maquette ordinateur dans le style Pièces (à montrer avant d'être codée).

# Repérage des patchs, route par route

État : **estimation sur carte, rien n'est vérifié en jeu.** Ce document sert à choisir quoi aller compter sur place.

## Correction du 8 décembre 2026 : l'échelle n'est pas carrée

Le premier relevé supposait 4,4 px par case dans les deux sens. En calant la carte du guide sur le rendu de [The Routepedia](https://theroutepedia.com/pokemon-x/route-15) (vue de dessus, objets placés en coordonnées du jeu : 8 px par case en largeur, 6,13 en hauteur), on trouve pour la carte du guide **4,18 px par case en largeur et 3,63 en hauteur**. Mesuré sur la route 15 seulement, supposé valable pour les autres cartes.

Conséquence : dans le tableau « Les candidats » ci-dessous, **les hauteurs sont sous-estimées d'environ 20 %** (une bande lue « 4 de haut » en fait plutôt 5). Les trois grilles en fin de document ont été relues à la bonne échelle. Contrôle : la route 15 relue ainsi redonne le bloc de 4 x 4 et la bande de 8 de la grille de Morgan.

## Méthode

- Cartes : fichiers « Route N carte XY.png » de [Poképédia](https://www.pokepedia.fr/Cat%C3%A9gorie:Carte_de_Kalos) (scans du guide, repris de Bulbapedia). Elles sont seulement mesurées dans le navigateur, jamais copiées dans le dépôt.
- Échelle : environ 4,4 px par case, calée sur la route 15 (bande du bas de 8 cases). Supposée identique sur toutes les cartes.
- Lecture : zones de même couleur que l'herbe ou les fleurs, puis plus grand rectangle plein, en version pessimiste et optimiste (cases douteuses exclues ou incluses). Marge : une case sur chaque bord.
- Là où l'herbe a la couleur du sol (routes 2, 10, 21), la lecture par couleur ne donne rien de fiable.

## La règle qui trie tout

Calculée avec le modèle (`ratr.radar.make_plan`, Pokémon à 10 %, capture) sur des rectangles pleins : le nombre de relances à prévoir pour un 40, échecs compris.

| Rectangle | Relances | Ruban |
| --- | --- | --- |
| 12 x 12 | 63 | Endurance |
| 11 x 8 | 110 | Endurance |
| 9 x 9 | 159 | Ténacité |
| 7 x 7 | 237 | Ténacité |
| 12 x 6 | 310 | Cauchemar |
| 7 x 6 | 610 | Naufragé |
| 8 x 5 | 827 | Naufragé |
| 12 x 4 | 636 | Naufragé |
| 6 x 6 ou moins | cibles sans risque impossibles | Naufragé |

Donc : **il faut au moins 7 cases dans les deux sens.** Une longue bande de 3 à 6 cases d'épaisseur est sans risque mais interminable.

## Les candidats

| Route | Patch | Rectangle lu (pessimiste ~ optimiste) | Verdict provisoire |
| --- | --- | --- | --- |
| 5 | Grand bloc de fleurs sombres au sud-ouest, sous le chemin horizontal | 9 x 7 ~ 9 x 8 | Bon candidat (Ténacité) |
| 5 | Autres blocs de fleurs et d'herbe | 7 x 5 ~ 8 x 5 | Trop minces |
| 6 | Champs d'herbes très hautes de part et d'autre de l'allée | 7 x 20, 8 x 19, 8 x 26 | Les meilleurs de Kalos **si le radar y fonctionne** |
| 7 | Bandes de fleurs le long du chemin | 12 x 4, 10 x 3 | Trop minces, sauf si deux bandes voisines se touchent en épaisseur |
| 8 | Herbe du haut de la falaise | 8 x 5 | Trop mince |
| 11 | Herbe autour de la grotte | 9 x 4, 4 x 19 | Trop mince |
| 12 | Fleurs jaunes au centre, herbe à l'ouest | 8 x 5, 10 x 5 | Trop mince |
| 15 | Le L au sud-est (grille actuelle) | forme relevée : 355 relances | Référence actuelle (Cauchemar) |
| 15 | Bloc au centre de la route | 4 x 5 ~ 8 x 3, environ 45 cases | À comparer au L |
| 16 | Carré d'herbe jaune à l'ouest, près de la cabane du pêcheur | 9 x 7 ~ 10 x 7 | Bon candidat (Ténacité) |
| 16 | Longue bande au centre, à gauche du chemin de feuilles | 6 x 12 ~ 6 x 14 | Cauchemar, Ténacité si elle fait 7 de large |
| 18 | Les deux carrés d'herbe à l'ouest, sous le premier chemin | 7 x 6 ~ 7 x 7 et 6 x 7 ~ 6 x 8 | Tout dépend d'une case : 7 x 7 ou non |
| 19 | Massifs de fleurs violettes | formes en L, lecture confuse | À regarder sur place |
| 22 | Fleurs jaunes de l'îlot, herbe du nord | 9 x 4 ~ 9 x 5, 8 x 4 | Trop mince |
| 2, 10, 21 | Lecture par couleur impossible | — | À regarder sur place |
| 3, 4, 14, 20 | Pas de carte exploitable sur Poképédia | — | À regarder sur place |

## À compter en jeu, par ordre d'intérêt

1. **Route 6** : le radar se lance-t-il dans les herbes très hautes ? Si oui, largeur du champ le plus large.
2. **Route 16**, carré de l'ouest : largeur et hauteur du plus grand rectangle plein.
3. **Route 5**, grand bloc de fleurs du sud-ouest : largeur et hauteur.
4. **Route 18**, les deux carrés de l'ouest : lequel fait au moins 7 x 7 ?
5. **Route 15**, bloc du centre : contient-il un rectangle de 7 x 7 ? Sinon le L reste le meilleur.
6. **Routes 2, 3, 4, 10, 14, 19, 20, 21** : y a-t-il un patch d'au moins 7 x 7 ? Si non, la route est classée Naufragé d'office.

## Grilles estimées à confirmer (relues à l'échelle corrigée)

Notation d'échiquier : colonne en lettre, rangée en chiffre, nord en haut. Les cases « ? » sont douteuses. Relances calculées par le modèle, Pokémon à 10 %, capture.

| Patch | Forme lue | Si les « ? » ne sont pas de l'herbe | Si elles le sont |
| --- | --- | --- | --- |
| [Route 16](reperage/grille-estimee-route-16.png), herbe jaune sous l'escalier | environ 11 x 8, plus une avancée au nord-est | 110 | 96 |
| [Route 5](reperage/grille-estimee-route-5.png), grand bloc de fleurs sombres | environ 9 x 10, élargi en haut | 140 | 119 |
| [Route 18](reperage/grille-estimee-route-18.png), premier carré d'herbe à l'ouest | 8 x 9 | 191 | 173 |

- Route 15, bloc du centre : trop mince. Le L du sud-est reste le meilleur de la route.
- Bandes des routes 7, 8, 11, 12 et 22 : même corrigées en hauteur (5 ou 6 cases), elles restent sous la barre des 7.
- Route 6 : aucune source ne confirme le radar dans les herbes très hautes de X / Y. En 4e génération, elles ne bougent pas ; dans le code décompilé, un attribut de terrain est exclu du tirage. À tester en 30 secondes sur place.

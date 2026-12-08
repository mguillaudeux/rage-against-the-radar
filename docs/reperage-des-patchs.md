# Repérage des patchs, route par route

État : **estimation sur carte, rien n'est vérifié en jeu.** Ce document sert à choisir quoi aller compter sur place.

## Ce qui est fiable dans ce document

**Seule la section « Relevé à l'échelle de chaque carte » fait foi.** Les sections suivantes (« La règle qui trie tout » mise à part) sont l'historique de deux relevés faux, gardés pour mémoire :

1. premier relevé : 4,4 px par case partout ;
2. deuxième relevé : 4,18 x 3,63 px partout, calé sur la route 15.

Les deux supposaient la même échelle sur toutes les cartes. C'est faux : chaque carte du guide a la sienne, de 3,6 à 7,4 px par case. Morgan l'a vu sur la route 18, où le carré annoncé 8 x 9 fait 5 x 5 en jeu.

## Relevé à l'échelle de chaque carte

Méthode : la taille d'une case est mesurée sur chaque carte par la répétition du motif de l'herbe (autocorrélation). Trois points de contrôle : la route 18 donne 5 x 5 (vérifié en jeu par Morgan), la route 5 donne le bloc dont Morgan a confirmé les cases douteuses, la route 15 redonne le bloc de 4 x 4 de sa grille.

| Route | Case sur la carte (px) | Plus grand rectangle plein (pessimiste ~ optimiste) | Verdict |
| --- | --- | --- | --- |
| 5 | 3,95 x 3,60 | fleurs : 9 x 8 ~ 11 x 9, puis 8 x 6 ~ 9 x 6 ; herbe : 7 x 6 | **Passe la barre** |
| 16 | 4,25 x 4,00 | 10 x 8 ~ 11 x 7 ; bande 6 x 15 | **Passe la barre** |
| 6 | 5,90 x 5,55 | herbes très hautes : 6 x 17 à 6 x 21 | 6 de large, et radar incertain |
| 7 | 3,90 x 3,60 | 13 x 5, 14 x 4 | Trop mince |
| 8 | 4,45 x 4,30 | 8 x 5 | Trop mince |
| 11 | 7,00 x 7,35 | 3 x 11 | Trop mince |
| 12 | 4,40 x 4,30 | 10 x 5, 8 x 5 | Trop mince |
| 15 | 4,18 x 3,63 | le L de la grille actuelle | Référence (355 relances) |
| 18 | 6,55 x 6,30 | 5 x 5, 4 x 6 | Trop petit |
| 19 | 6,25 x 5,95 | 9 x 3 | Trop mince |
| 22 | 4,75 x 4,75 | 8 x 5 | Trop mince |
| 2, 10, 21 | — | l'herbe a la couleur du sol, lecture impossible | Inconnu |
| 3, 4, 14, 20 | — | pas de carte exploitable | Inconnu |

Grilles en notation d'échiquier : [route 16](reperage/grille-estimee-route-16.png) (131 à 139 relances selon les cases douteuses), [route 5](reperage/grille-estimee-route-5.png) (124 relances, cases douteuses confirmées en herbe par Morgan).

Sources croisées : cartes du guide (Poképédia, identiques à Bulbapedia) pour les herbes ; [The Routepedia](https://theroutepedia.com/pokemon-x) pour la géométrie exacte, sans les herbes ; la carte de [Pokékalos](https://www.pokekalos.fr/jeux/3ds/xy/map/) est une vue d'ensemble de la région, sans détail des routes.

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

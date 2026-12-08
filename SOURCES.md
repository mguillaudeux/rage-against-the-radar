# Sources

Chaque source, ce qu'elle apporte, ses conditions, et le crédit affiché sur le site.

## Les mécaniques du Poké Radar (X / Y)

| Source | Ce qu'elle apporte | Statut |
| --- | --- | --- |
| [Anubis (Lusamine), « How XY Poké Radar generates »](https://gist.github.com/Lusamine/d30e1313b0d9391a15a0315110bfcbc1), avril 2025 | Le déroulé d'un radar : un tirage par anneau, tables 23/43/63/83 (K.O.) et 33/53/73/93 (capture), patch leurre dans un anneau 1 à 3, fin de chaîne si aucun patch, herbes dont l'allure ment (20 % et 10 %), taux chromatique, musique (2 %, 4 % le jour de l'anniversaire) | Désassemblage du jeu : la source de référence du modèle |
| [Anubis, décompilation « grass patch location »](https://gist.github.com/Lusamine/98b4aa0b8923c02f770522298f8bc3af) | Le tirage de la case : un côté sur 4, puis une position parmi 2 x anneau + 1 ; les contrôles de validité de la case (attribut de terrain, écart de hauteur) | Code décompilé |
| [Anubis, décompilation « grass patch generation »](https://gist.github.com/Lusamine/eefceb512859d76c05d54f65713f7a13) | L'ordre des tirages, le leurre (`rand(3) + 1`), le jet chromatique | Code décompilé |
| [Anubis, notes de recherche](https://gist.github.com/Lusamine/5408c25a59422e701de932c3941fa255) et [fil du 18 avril 2025](https://x.com/Sibuna_Switch/status/1913263101908070662) | Les crédits : wwwwwwzx (2018) pour l'essentiel, SirToastyToes pour l'observation des herbes violentes qui cassent | Récit de la recherche |
| [Serebii, « The Poké Radar » (XY)](https://www.serebii.net/xy/pokeradar.shtml) | La synthèse grand public des mêmes résultats, les causes de casse (PNJ, vélo, rollers, pêche…), la recharge en 50 pas | Secondaire. Sa phrase « chance of a tile activating » est trompeuse : le code dit « chance que le patch force l'espèce chaînée » |
| [Bulbapedia, « Poké Radar »](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Radar) | Recoupement : anneaux, taux, 1/100 à 40 | Secondaire |
| [Poképédia, « Poké Radar »](https://www.pokepedia.fr/Pok%C3%A9_Radar) | Le vocabulaire français | Secondaire. Son tableau de taux chromatiques (1/200 à 40) est celui de la 4e génération, pas celui de X / Y |
| [Smogon, « A Guide To Chaining, XY Version »](https://www.smogon.com/forums/threads/a-guide-to-chaining-xy-version.3507254/) (2014) | L'état des croyances avant le désassemblage (règle des 4 cases, « 1 % d'échec ») | Historique, non repris dans le modèle |

### Ce qui est une inférence de notre part

- **Les coins pèsent double.** Le code tire un côté puis une position de −anneau à +anneau, extrémités comprises. Si les quatre côtés forment bien un carré (les tables de directions ne sont pas publiées), chaque coin est atteint par deux côtés. Le modèle le suppose.
- **Le leurre compte comme un patch** pour le test « aucun patch → la chaîne casse » : c'est ce que montre la fonction décompilée (cinq emplacements testés).
- **La règle de jeu** (n'entrer que dans une herbe d'allure violente de l'anneau 4, sinon 50 pas et relance depuis la même case) est un choix : c'est la plus sûre, pas la plus rapide.
- **Ce que le modèle ignore** : le chemin à pied jusqu'à la cible, les rencontres hors radar (d'où la Repousse), l'effet des talents de tête (Magnépiège, Statik…) sur le lancement de la chaîne, et les attributs de terrain exacts acceptés par le radar (herbes hautes et fleurs : oui ; le détail par type reste à confirmer).

## Les rencontres et les noms

| Source | Ce qu'elle apporte | Conditions | Crédit affiché |
| --- | --- | --- | --- |
| [Poképédia](https://www.pokepedia.fr/), pages des routes de Kalos ([Route 15](https://www.pokepedia.fr/Route_15_(Kalos))) | Pokémon par type de terrain, version (X ou Y), taux, noms français | CC BY-NC-SA 3.0 : attribution, pas d'usage commercial, partage à l'identique | Pied de page du site, README. Les tables de `data/routes/` restent sous CC BY-NC-SA 3.0 |
| [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Les sprites, chargés à l'affichage par numéro de Pokédex | Jamais copiés dans ce dépôt | Pied de page, README |

## Les grilles

| Route | Origine | État |
| --- | --- | --- |
| Route 15, hautes herbes | Relevé de Morgan sur une capture de carte (environ 29 px par case), décor indicatif | À vérifier en jeu : voir `doubts` dans `data/routes/route-15.json` |

Les cartes du site sont redessinées case par case. Aucune image, aucun logo, aucune donnée brute n'est extraite du jeu.

## Polices

Chakra Petch, Silkscreen et Instrument Sans, sous SIL Open Font License 1.1 (textes dans `web/fonts/`), fichiers issus de [Fontsource](https://fontsource.org/).

Pokémon et les noms de Pokémon © Nintendo, Creatures Inc., GAME FREAK inc. Projet de fan, non commercial.

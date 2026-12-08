# Rage Against the Radar

**Le site** : [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/), en français et en anglais.

**Où lancer le Poké Radar, quelles cases viser, et ce que tu risques vraiment.** Un guide de shasse pour Pokémon X et Y : tu choisis une route et un Pokémon, le site te donne la case de lancement, les cibles, les chances d'aller jusqu'à 40 et un ruban de difficulté. Tout est calculé à partir du désassemblage du radar publié par Anubis en 2025, pas des légendes de forum.

> **État** : une seule route pour l'instant, la route 15, sur une grille encore à vérifier en jeu. Les autres routes de Kalos arrivent dès que leurs grilles sont relevées case par case.

## Le plan de chaîne

![Le plan de chaîne, route 15](docs/captures/01-plan-bureau-fr.png)

La question : *je suis sur cette route, je veux ce Pokémon, je me mets où ?* La réponse tient en une carte : **R** (d'où lancer le radar), les cibles numérotées (les seules herbes où entrer depuis R), l'anneau 4 en pointillé, et les cases « sûres » pour la suite. La fiche de droite donne les chances d'aller à 40, le nombre de relances à prévoir et le ruban.

Exemple, Scalpion sur la route 15 : 6 cibles depuis R, 72 % de chances d'aller à 40 en capturant, 41 % en mettant K.O., et environ 245 relances à prévoir. Ruban Cauchemar.

![La même page en anglais](docs/captures/01-plan-bureau-en.png)

Sous la carte, la marche à suivre en cinq étapes et les risques qui restent, chacun avec son chiffre :

![La marche à suivre et les risques](docs/captures/02-marche-et-risques-fr.png)

## Ce que le radar fait vraiment

![Les anneaux et leurs taux](docs/captures/04-mecaniques-fr.png)

Ce que le code du jeu dit, et que le site applique :

- Le jeu tire **une case par anneau** (un côté du carré, puis une position sur ce côté), plus une case pour le patch leurre. Si aucun tirage ne tombe sur de l'herbe, la chaîne casse : c'est le vrai sens de la règle du « bord ».
- Les taux par anneau ne sont pas une chance que l'herbe bouge. C'est la chance que le patch contienne **à coup sûr** l'espèce chaînée. Capturer au lieu de mettre K.O. ajoute dix points.
- **Les herbes mentent** : un vrai patch peut avoir l'air normal, un patch normal peut avoir l'air violent. Même en jouant parfaitement, une chaîne peut casser.

Le modèle complet et ses hypothèses : [`src/ratr/radar.py`](src/ratr/radar.py) et [SOURCES.md](SOURCES.md).

## Les rubans

![Les cinq rubans](docs/captures/05-rubans-fr.png)

La difficulté d'une chaîne compte les relances manuelles (50 pas chacune) à prévoir pour décrocher un 40, échecs compris. Cinq paliers, cinq rubans. Les seuils sont un choix éditorial, écrits dans [`src/ratr/build.py`](src/ratr/build.py). Pour entrer au Hall of Fame : une [issue « Hall of Fame »](https://github.com/mguillaudeux/rage-against-the-radar/issues/new?template=hall-of-fame.yml) avec une preuve ([marche à suivre](docs/hall-of-fame.md)).

## Sur mobile

<img src="docs/captures/03-mobile-fr.png" alt="Le site à 390 px de large" width="300">

## Les limites, franchement

- **La grille de la route 15 vient d'une capture**, pas d'un relevé en jeu. Une case d'écart change le plan. Les points à compter sur place sont listés sur le site.
- **Les fleurs rouges ne sont pas encore relevées** : elles ne comptent ni comme cibles ni dans les anneaux.
- **Les coins d'anneau pèsent double** dans le modèle : c'est une lecture du code décompilé, pas une mesure en jeu.
- **La règle de jeu est la plus sûre, pas la plus rapide** : anneau 4 uniquement, sinon relance.
- Le chemin à pied, les talents de tête (Magnépiège, Statik) et les rencontres hors radar ne sont pas modélisés.

## Les données

| Quoi | Source | Conditions |
| --- | --- | --- |
| Mécaniques du radar | [Désassemblage d'Anubis](https://gist.github.com/Lusamine/d30e1313b0d9391a15a0315110bfcbc1), d'après wwwwwwzx ; [Serebii](https://www.serebii.net/xy/pokeradar.shtml) | Citées et liées |
| Rencontres par route, noms français | [Poképédia](https://www.pokepedia.fr/) | CC BY-NC-SA 3.0, valable aussi pour `data/routes/` |
| Sprites | [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Chargés à l'affichage, jamais copiés ici |
| Grilles des routes | Relevés à la main, [`data/routes/`](data/routes/) | Cartes redessinées, rien n'est extrait du jeu |

Le détail, source par source : [SOURCES.md](SOURCES.md).

## Lancer en local

```bash
just setup    # uv sync
just build    # calcule web/data/routes.json
just test     # pytest + node --test
just check    # ruff + mypy
just serve    # http://localhost:8000
```

Ajouter une route : un fichier `data/routes/<route>.json` (la grille se dessine en caractères, une ligne par rangée), puis `just build test`.

## Crédits

- Recherche sur le radar : wwwwwwzx (2018), Anubis / Lusamine (2025), SirToastyToes.
- Rencontres et noms français : Poképédia (CC BY-NC-SA 3.0).
- Polices (SIL OFL) : Chakra Petch, Silkscreen, Instrument Sans.
- Direction artistique : [« Phosphore bocager »](docs/da/philosophie-phosphore-bocager.md), cousine de terrain de celle de Synthédex.
- Pokémon et les noms de Pokémon © Nintendo, Creatures Inc., GAME FREAK inc. Projet de fan, non commercial.

---

## English

**Where to use the Poké Radar, which tiles to aim for, and what you are really risking.** A shiny-hunting guide for Pokémon X and Y: pick a route and a Pokémon, and the site gives you the tile to stand on, the targets, your odds of reaching a chain of 40 and a difficulty ribbon. Everything is computed from the radar disassembly published by Anubis in 2025. Only Route 15 is available for now, on a grid still to be checked in game. Site: [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/) (French and English). Run `just setup build test serve`. Pokémon © Nintendo / Creatures / GAME FREAK; this is a non-commercial fan project.

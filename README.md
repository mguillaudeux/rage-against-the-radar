# Rage Against the Radar

**Le site** : [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/), en français et en anglais.

**Où lancer le Poké Radar, quelles cases viser, et ce que tu risques vraiment.** Un guide de shasse pour Pokémon X et Y : tu choisis une route et un Pokémon, le site te donne la case de lancement, les cibles, les chances d'aller jusqu'à 40 et un ruban de difficulté. Tout est calculé à partir du désassemblage du radar publié par Anubis en 2025, pas des légendes de forum.

> **État** : 28 patchs sur 20 lieux (17 routes, la Forêt de Neuvartault, la Baie Azur et le Village Pokémon). Les grilles viennent d'une analyse communautaire, recoupée avec nos propres relevés ; nous ne les avons pas vérifiées en jeu une par une.

## Le plan de chaîne

![Le plan de chaîne, route 15](docs/captures/01-plan-bureau-fr.png)

La question : *je suis sur cette route, je veux ce Pokémon, je me mets où ?* La réponse tient en une carte : **R** (d'où lancer le radar), les cibles numérotées (les seules herbes où entrer depuis R), l'anneau 4 en pointillé, et les cases « sûres » pour la suite. La fiche de droite donne les chances d'aller à 40, le nombre de relances à prévoir et le ruban.

Exemple, Scalpion sur la route 15 : 5 cibles depuis R, 72 % de chances d'aller à 40 en capturant, 41 % en mettant K.O., et environ 288 relances à prévoir. Ruban Cauchemar.

![La même page en anglais](docs/captures/01-plan-bureau-en.png)

Tous les chiffres sont dans la fiche. On peut cliquer une case de la carte pour y déplacer R : la fiche se recalcule dans le navigateur, avec le même modèle (un test compare les deux calculs sur chaque plan publié).

Sous la carte, la marche à suivre, puis une explication par chiffre :

![La marche à suivre](docs/captures/02-marche-a-suivre-fr.png)

![Comprendre les chiffres](docs/captures/06-comprendre-fr.png)

## Ce que le radar fait vraiment

![Les anneaux et leurs taux](docs/captures/04-mecaniques-fr.png)

Ce que le code du jeu dit, et que le site applique :

- Le jeu tire **une case par anneau** (un côté du carré, puis une position sur ce côté), plus une case pour le patch leurre. Si aucun tirage ne tombe sur de l'herbe, la chaîne casse : c'est le vrai sens de la règle du « bord ».
- Les taux par anneau ne sont pas une chance que l'herbe bouge. C'est la chance que le patch contienne **à coup sûr** l'espèce chaînée. Capturer au lieu de mettre K.O. ajoute dix points.
- **Les herbes mentent** : un vrai patch peut avoir l'air normal, un patch normal peut avoir l'air violent. Même en jouant parfaitement, une chaîne peut casser.

Le modèle complet et ses hypothèses : [`src/ratr/radar.py`](src/ratr/radar.py) et [SOURCES.md](SOURCES.md).

## Les rubans

![Les cinq rubans](docs/captures/05-rubans-fr.png)

La difficulté d'une chaîne compte les relances manuelles (50 pas chacune) à prévoir pour décrocher un 40, échecs compris. Cinq paliers, cinq rubans. Les seuils sont un choix éditorial, écrits dans [`src/ratr/build.py`](src/ratr/build.py).

## Sur mobile

<img src="docs/captures/03-mobile-fr.png" alt="Le site à 390 px de large" width="300">

## Les limites, franchement

- **Les grilles viennent d'un document communautaire** (voir « Les données »). Elles couvrent la zone autour des cases de lancement qu'il recommande, pas toute la route.
- **Recoupement** : notre moteur retrouve le même nombre de cibles sûres que le document sur 23 de ses 42 cases de lancement ; sur les autres, le document compte comme sûres des cases de bord que nous écartons. Aux deux bouts, les classements concordent (Baie Azur, Village Pokémon et route 5 en tête ; routes 3, 4 et 11 en queue).
- **Fleurs de deux couleurs** (routes 4 et 7) : elles ne sont pas distinguées case par case. Sur la route 15, la table des fleurs rouges n'est pas saisie.
- **Les coins d'anneau pèsent double** dans le modèle : c'est une lecture du code décompilé, pas une mesure en jeu.
- **La règle de jeu est la plus sûre, pas la plus rapide** : anneau 4 uniquement, sinon relance.
- Le chemin à pied, les talents de tête (Magnépiège, Statik) et les rencontres hors radar ne sont pas modélisés.
- Route 6 (herbes très hautes), marais de la route 14 : absents, comme dans le document communautaire.

## Les données

| Quoi | Source | Conditions |
| --- | --- | --- |
| Mécaniques du radar | [Désassemblage d'Anubis](https://gist.github.com/Lusamine/d30e1313b0d9391a15a0315110bfcbc1), d'après wwwwwwzx ; [Serebii](https://www.serebii.net/xy/pokeradar.shtml) | Citées et liées |
| Rencontres par route, noms français | [Poképédia](https://www.pokepedia.fr/) | CC BY-NC-SA 3.0, valable aussi pour `data/routes/` |
| Sprites | [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Chargés à l'affichage, jamais copiés ici |
| Grilles des patchs | [« Pokémon X and Y Poké Radar Route Analysis »](https://docs.google.com/document/d/1UzGIwIWpLV3426tmnSopMav8ezsJFMwNZDdAYdpqBEM/pub), document communautaire (auteur non indiqué sur la page) | Recopiées case par case dans [`data/sources/`](data/sources/), créditées ; cartes redessinées, rien n'est extrait du jeu |

Le détail, source par source : [SOURCES.md](SOURCES.md).

## Lancer en local

```bash
just setup    # uv sync
just build    # calcule web/data/routes.json
just test     # pytest + node --test
just check    # ruff + mypy
just serve    # http://localhost:8000
```

Les fichiers `data/routes/*.json` sont produits par `uv run python scripts/import_grilles.py` à partir de `data/sources/analyse-communautaire-grilles.txt` (la grille se dessine en caractères, une ligne par rangée) et des tables Poképédia saisies dans ce script. Le script a besoin de `data/raw/pokemon_species_names.csv` (PokeAPI) pour les noms anglais.

## Crédits

- Recherche sur le radar : wwwwwwzx (2018), Anubis / Lusamine (2025), SirToastyToes.
- Grilles et cases de lancement de référence : l'auteur de « Pokémon X and Y Poké Radar Route Analysis ».
- Rencontres et noms français : Poképédia (CC BY-NC-SA 3.0).
- Polices (SIL OFL) : Chakra Petch, Silkscreen, Instrument Sans.
- Direction artistique : [« Phosphore bocager »](docs/da/philosophie-phosphore-bocager.md), cousine de terrain de celle de Synthédex.
- Pokémon et les noms de Pokémon © Nintendo, Creatures Inc., GAME FREAK inc. Projet de fan, non commercial.

---

## English

**Where to use the Poké Radar, which tiles to aim for, and what you are really risking.** A shiny-hunting guide for Pokémon X and Y: pick a route and a Pokémon, and the site gives you the tile to stand on, the targets, your odds of reaching a chain of 40 and a difficulty ribbon. Everything is computed from the radar disassembly published by Anubis in 2025. It covers 28 patches across 20 locations, with grids taken from a community analysis document. Site: [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/) (French and English). Run `just setup build test serve`. Pokémon © Nintendo / Creatures / GAME FREAK; this is a non-commercial fan project.

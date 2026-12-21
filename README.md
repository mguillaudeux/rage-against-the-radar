# Rage Against the Radar

**Play with it: [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/)** (English and French)

A Poké Radar chaining guide for Pokémon X and Y. Pick a location and a Pokémon; you get the tile to stand on, the tiles to aim for, your odds of reaching a chain of 40, and a difficulty ribbon that tells you how much pain to expect.

If you have ever lost a chain at 37 for no visible reason, this is for you. It will not make the radar kind, but at least you will know why it happened.

![The chain plan for Pawniard on Route 15](docs/captures/01-plan-en.png)

## What you can do with it

- **Search any Pokémon** found in tall grass or flowers in Kalos. The search covers every location and lists the easiest spot first.
- **Read the plan on the map.** `R` is where you use the radar. Numbered tiles are the only patches worth entering from there. Dashed tiles are the safe ones for the rest of the chain.
- **Move R yourself.** Click any tile and every figure is recomputed, in case you prefer another spot or want to see how bad the corner really is.
- **Switch between catching and knocking out.** Catching is better, and the sheet shows by how much.
- **Share a plan.** The link keeps the location, the Pokémon and your R.

The example above, in numbers: Pawniard on Route 15: 5 targets from R, a 72% chance of reaching 40 if you catch, 41% if you knock out, and about 288 resets along the way. Nightmare Ribbon.

## How it reads the radar

![How to run a chain](docs/captures/02-how-to-run-it-en.png)

The model follows the disassembly of the X/Y radar published by Anubis in 2025, building on wwwwwwzx's 2018 work:

- On each use, the game picks **one tile in each of the four rings** around you, plus one for the decoy patch. A patch only shakes if the picked tile is grass. If every pick misses, the chain breaks. That is what the old "no edge patches" rule was protecting you from.
- When a patch shakes, the game decides whether it is **sure to hold your Pokémon** or holds a random encounter. In ring 4 that is 83% after a knock-out and 93% after a catch.
- **Patches lie.** A guaranteed patch can look regular, and a random one can look like it is shaking hard. So a chain can break even when you do everything right.

Tap any line of the sheet on the site to see where its number comes from. The full model is in [`src/ratr/radar.py`](src/ratr/radar.py).

![Under the radar's hood](docs/captures/04-under-the-hood-en.png)

## Why this exists

I started chaining with the radar in X and Y, broke a lot of Absol chains, and came back to it when the Pokémon Bank shutdown was announced. Absol and Pawniard kept breaking because no grass shook at all, so I dug into the mechanics and built the tool I wanted back then. The longer version is on the site.

![Why this exists](docs/captures/03-why-this-exists-en.png)

## The ribbons

![The five ribbons](docs/captures/05-ribbons-en.png)

Difficulty counts the manual resets (50 steps each) you should expect before landing a 40 chain, broken chains included. The thresholds are a judgement call, set in [`src/ratr/build.py`](src/ratr/build.py) so that the 120 Pokémon spread fairly evenly across the five ribbons.

## What to keep in mind

- **The grids come from a community document**, not from our own in-game survey. They cover the area around its recommended tiles, not whole routes. We checked them against our own readings on Routes 5 and 15.
- Where both can be compared, our safe-target count matches the document on 23 of its 42 recommended tiles. On the others it accepts some edge tiles that our stricter rule (grass on all eight sides) rejects. Both rankings agree at the top (Azure Bay, Pokémon Village, Route 5) and at the bottom (Routes 3, 4 and 11).
- Two-colour flower fields (Routes 4 and 7) are not told apart tile by tile, and the red-flower table of Route 15 is not entered yet.
- Ring corners count double in the model. That is our reading of the decompiled code, not something measured in game.
- The plan plays it safe: ring 4 only, otherwise reset. It is the surest way, not the fastest.
- Not modelled: the walk to the target, lead abilities (Magnet Pull, Static), and encounters outside the radar.
- Not covered: the long grass of Route 6 and the Route 14 swamp.

Found a wrong tile? [Open an issue](https://github.com/mguillaudeux/rage-against-the-radar/issues), it helps everyone.

## Data and credits

| What | Source | Terms |
| --- | --- | --- |
| Patch grids and reference tiles | ["Pokémon X and Y Poké Radar Route Analysis"](https://docs.google.com/document/d/1UzGIwIWpLV3426tmnSopMav8ezsJFMwNZDdAYdpqBEM/pub), a community document (author not named on the page) | Grids re-typed tile by tile in [`data/sources/`](data/sources/), credited; no image or text reused |
| Radar mechanics | [Anubis's disassembly](https://gist.github.com/Lusamine/d30e1313b0d9391a15a0315110bfcbc1), after wwwwwwzx; SirToastyToes; [Serebii](https://www.serebii.net/xy/pokeradar.shtml) | Cited and linked |
| Encounters and French names | [Poképédia](https://www.pokepedia.fr/) | CC BY-NC-SA 3.0, which also applies to `data/routes/` |
| English names, Pokédex numbers, sprites | [PokeAPI](https://pokeapi.co/) and [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Sprites are loaded at display time, never copied here |
| Fonts | Chakra Petch, Silkscreen, Instrument Sans | SIL Open Font License |

Maps are redrawn tile by tile: nothing is extracted from the game. Source by source, with what is still an inference: [SOURCES.md](SOURCES.md). The visual direction, "Phosphore bocager", is written up in [`docs/da/`](docs/da/philosophie-phosphore-bocager.md) (in French).

Pokémon and Pokémon names © Nintendo, Creatures Inc., GAME FREAK inc. This is a non-commercial fan project.

## Run it locally

```bash
just setup    # uv sync
just build    # compute web/data/routes.json
just test     # pytest + node --test
just check    # ruff + mypy
just serve    # http://localhost:8000
```

`data/routes/*.json` is generated by `uv run python scripts/import_grilles.py` from the grids in `data/sources/` and the encounter tables typed in that script. It needs `data/raw/pokemon_species_names.csv` from PokeAPI.

---

## En français

**Où lancer le Poké Radar, quelles cases viser, et tes chances d'aller au bout.** Un guide de shasse pour Pokémon X et Y : tu choisis un lieu et un Pokémon, le site te donne la case de lancement, les cibles, les chances d'atteindre une chaîne de 40 et un ruban de difficulté. Tu peux déplacer R en cliquant sur la carte, chercher un Pokémon dans tout Kalos et partager le lien d'un plan. Le site est en français et en anglais : [mguillaudeux.github.io/rage-against-the-radar](https://mguillaudeux.github.io/rage-against-the-radar/).

![Le même plan en français](docs/captures/01-plan-fr.png)

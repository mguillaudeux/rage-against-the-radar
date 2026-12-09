# Sources

Each source, what it brings, its terms, and where it is credited.

## Poké Radar mechanics (X / Y)

| Source | What it brings | Status |
| --- | --- | --- |
| [Anubis (Lusamine), "How XY Poké Radar generates"](https://gist.github.com/Lusamine/d30e1313b0d9391a15a0315110bfcbc1), April 2025 | How one radar use plays out: one pick per ring, the 23/43/63/83 (knock-out) and 33/53/73/93 (catch) tables, the decoy patch in rings 1 to 3, the chain ending when no patch spawns, patches whose look lies (20% and 10%), the shiny rate, the music (2%, 4% on the console's birthday) | Disassembly of the game: the reference for the model |
| [Anubis, decompiled "grass patch location"](https://gist.github.com/Lusamine/98b4aa0b8923c02f770522298f8bc3af) | How the tile is picked: one side out of 4, then one position out of 2 x ring + 1; the validity checks on the tile | Decompiled code |
| [Anubis, decompiled "grass patch generation"](https://gist.github.com/Lusamine/eefceb512859d76c05d54f65713f7a13) | The order of the rolls, the decoy (`rand(3) + 1`), the shiny roll | Decompiled code |
| [Anubis, research notes](https://gist.github.com/Lusamine/5408c25a59422e701de932c3941fa255) and [thread of 18 April 2025](https://x.com/Sibuna_Switch/status/1913263101908070662) | Credits: wwwwwwzx (2018) for most of it, SirToastyToes for spotting hard-shaking patches that break chains | Research log |
| [Serebii, "The Poké Radar" (XY)](https://www.serebii.net/xy/pokeradar.shtml) | A plain-language summary of the same results, the chain breakers (NPCs, bike, skates, fishing), the 50-step recharge | Secondary. Its "chance of a tile activating" wording is misleading: the code says "chance that the patch forces the chained species" |
| [Bulbapedia, "Poké Radar"](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Radar) | Cross-check: rings, rates, 1/100 at 40 | Secondary |
| [Smogon, "A Guide To Chaining, XY Version"](https://www.smogon.com/forums/threads/a-guide-to-chaining-xy-version.3507254/) (2014) | What people believed before the disassembly | Historical, not used in the model |

### What is our own inference

- **Corners count double.** The code picks a side, then a position from -ring to +ring, ends included. If the four sides do form a square (the direction tables are not published), each corner is reached by two sides. The model assumes so.
- **The decoy counts as a patch** for the "no patch, chain broken" test: that is what the decompiled function shows (five slots tested).
- **The playing rule** (only enter a hard-shaking patch in ring 4, otherwise 50 steps and reset from the same tile) is a choice: the safest one, not the fastest.
- **What the model ignores**: the walk to the target, encounters outside the radar (hence the Repel), lead abilities (Magnet Pull, Static), and exactly which terrain attributes the radar accepts.

## Grids

| Source | What it brings | Terms | Credited |
| --- | --- | --- | --- |
| ["Pokémon X and Y Poké Radar Route Analysis"](https://docs.google.com/document/d/1UzGIwIWpLV3426tmnSopMav8ezsJFMwNZDdAYdpqBEM/pub), a published Google Doc, author not named on the page (cited as expert research on [PokéBase](https://pokemondb.net/pokebase/418929/what-are-the-top-10-largest-patches-of-grass-flowers-in-xy)) | For 28 patches: the grid of grass or flower tiles around its recommended tiles, those tiles, and the number of safe targets | No licence stated. We re-type the grids (game facts) tile by tile in `data/sources/analyse-communautaire-grilles.txt`, without reusing its images or text | Site footer, README |
| Official guide maps (Poképédia, taken from Bulbapedia) and renders from [The Routepedia](https://theroutepedia.com/pokemon-x) | Cross-check of our early readings: Routes 5, 15 and 16 agree with the document within one tile | Looked at, never copied | — |

Cross-check in numbers: on the document's 42 recommended tiles, our engine finds the same number of safe targets for 23. On the others, the document counts as safe some edge tiles that our rule (grass on all eight sides) rejects.

The site's maps are redrawn tile by tile. No image, logo or raw data is extracted from the game.

## Encounters and names

| Source | What it brings | Terms | Credited |
| --- | --- | --- | --- |
| [Poképédia](https://www.pokepedia.fr/), Kalos location pages | Pokémon per terrain, version (X or Y), rates, French names | CC BY-NC-SA 3.0: attribution, non-commercial, share alike | Site footer, README. The tables in `data/routes/` stay under CC BY-NC-SA 3.0 |
| [PokeAPI](https://github.com/PokeAPI/pokeapi) | English names and Pokédex numbers | Downloaded to `data/raw/`, not versioned | README |
| [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Sprites, loaded at display time by Pokédex number | Never copied into this repository | Site footer, README |

## Fonts

Chakra Petch, Silkscreen and Instrument Sans, under the SIL Open Font License 1.1 (texts in `web/fonts/`), files from [Fontsource](https://fontsource.org/).

Pokémon and Pokémon names © Nintendo, Creatures Inc., GAME FREAK inc. Non-commercial fan project.

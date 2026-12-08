"""Lecture des routes relevées à la main dans data/routes/*.json."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from ratr.radar import Tile


@dataclass(frozen=True)
class Encounter:
    dex: int
    fr: str
    en: str
    rate: int  # en pour cent
    versions: tuple[str, ...]  # "x", "y"


@dataclass(frozen=True)
class Route:
    id: str
    raw: dict[str, Any]
    tiles: dict[Tile, str]  # case -> symbole de la légende
    zones: dict[str, tuple[Encounter, ...]]  # symbole -> table de rencontres

    @property
    def grass(self) -> frozenset[Tile]:
        return frozenset(t for t, s in self.tiles.items() if s in self.zones)

    @property
    def order(self) -> int:
        return int(self.raw.get("order", 0))

    def zone_tiles(self, symbol: str) -> frozenset[Tile]:
        return frozenset(t for t, s in self.tiles.items() if s == symbol)


def load_route(path: Path) -> Route:
    raw = json.loads(path.read_text(encoding="utf-8"))
    width = {len(row) for row in raw["rows"]}
    if len(width) != 1:
        raise ValueError(f"{path.name} : les lignes de la grille n'ont pas la même largeur")
    tiles = {
        (x, y): symbol
        for y, row in enumerate(raw["rows"])
        for x, symbol in enumerate(row)
        if symbol != "."
    }
    unknown = set(tiles.values()) - set(raw["legend"])
    if unknown:
        raise ValueError(f"{path.name} : symboles sans légende {sorted(unknown)}")
    zones: dict[str, tuple[Encounter, ...]] = {}
    for symbol, zone in raw["zones"].items():
        table = tuple(
            Encounter(e["dex"], e["fr"], e["en"], e["rate"], tuple(e["versions"]))
            for e in zone["encounters"]
        )
        for version in ("x", "y") if table else ():
            total = sum(e.rate for e in table if version in e.versions)
            if total != 100:
                raise ValueError(f"{path.name} : zone {symbol}, version {version} : {total} %")
        zones[symbol] = table
    return Route(id=raw["id"], raw=raw, tiles=tiles, zones=zones)


def load_routes(folder: Path) -> list[Route]:
    return sorted((load_route(p) for p in folder.glob("*.json")), key=lambda r: r.order)

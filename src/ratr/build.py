"""Calcule les plans de chaîne de chaque route et écrit web/data/routes.json."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from ratr.radar import (
    CHAIN_GOAL,
    CONTINUE_CAPTURE,
    CONTINUE_KO,
    LOOKS_VIOLENT_IF_REGULAR,
    LOOKS_VIOLENT_IF_VIOLENT,
    MUSIC_RATE,
    MUSIC_RATE_BIRTHDAY,
    RECHARGE_STEPS,
    SHINY_DENOMINATOR_AT_40,
    Plan,
    Tile,
    continue_rate,
    entry_success,
    looks_violent,
    make_plan,
    shiny_radar_odds,
    truly_violent_given_look,
)
from ratr.routes import Route, load_routes

# Paliers de difficulté : relances manuelles attendues (50 pas chacune) pour décrocher
# une chaîne de 40, échecs compris. Les seuils sont un choix éditorial, pas une mécanique.
GRADES: tuple[tuple[str, float], ...] = (
    ("balade", 100),
    ("endurance", 150),
    ("tenacite", 250),
    ("cauchemar", 500),
    ("naufrage", float("inf")),
)


def grade(effort: float) -> str:
    return next(name for name, limit in GRADES if effort < limit)


def _mode(route: Route, zone: str, rate: int, captured: bool) -> dict[str, Any] | None:
    grass = route.grass
    allowed = route.zone_tiles(zone)
    plan: Plan | None = make_plan(
        grass, dict.fromkeys(allowed, rate / 100), captured, allowed=allowed
    )
    if plan is None:
        return None
    start_radars = 100 / rate
    effort = (start_radars + plan.resets) / plan.reach_goal
    order = {t: i + 1 for i, t in enumerate(plan.targets)}

    def xy(t: Tile) -> list[int]:
        return [t[0], t[1]]

    return {
        "start": xy(plan.start),
        "targets": [
            {
                "n": order[t],
                "xy": xy(t),
                "next_targets": plan.follow[t][0],
                "next_hit": round(plan.follow[t][1], 4),
                "risk": round(plan.follow[t][2], 4),
            }
            for t in plan.targets
        ],
        "safe": [xy(t) for t in sorted(plan.safe)],
        "tolerance": round(plan.tolerance, 4),
        "start_risk": round(plan.start_risk, 4),
        "hit_rate": round(plan.hit_rate, 4),
        "entry_success": round(entry_success(continue_rate(4, captured), rate / 100), 4),
        "reach_goal": round(plan.reach_goal, 4),
        "resets": round(plan.resets, 1),
        "start_radars": round(start_radars, 1),
        "effort": round(effort, 1),
        "grade": grade(effort),
        "shiny_radar": round(shiny_radar_odds(plan.start, grass, captured), 4),
    }


def build_route(route: Route) -> dict[str, Any]:
    pokemon: dict[str, dict[str, Any]] = {}
    cache: dict[tuple[str, int], dict[str, Any]] = {}
    for zone, table in route.zones.items():
        for enc in table:
            if (zone, enc.rate) not in cache:  # le plan ne dépend que de la zone et du taux
                cache[(zone, enc.rate)] = {
                    name: _mode(route, zone, enc.rate, captured)
                    for name, captured in (("capture", True), ("ko", False))
                }
            modes = cache[(zone, enc.rate)]
            if modes["capture"] is None or modes["ko"] is None:
                continue
            entry: dict[str, Any] = {"zone": zone, "rate": enc.rate, **modes}
            key = f"{enc.dex}-{''.join(enc.versions)}"
            known = pokemon.get(key)
            if known is None or entry["capture"]["effort"] < known["best"]["capture"]["effort"]:
                pokemon[key] = {
                    "key": key,
                    "dex": enc.dex,
                    "fr": enc.fr,
                    "en": enc.en,
                    "versions": list(enc.versions),
                    "best": entry,
                }
    raw = route.raw
    return {
        "id": route.id,
        "name": raw["name"],
        "status": raw["status"],
        "doubts": raw.get("doubts", {"fr": [], "en": []}),
        "legend": raw["legend"],
        "radar": sorted(route.zones),
        "rows": raw["rows"],
        "landmarks": raw.get("landmarks", []),
        "community_resets": raw.get("community_resets", []),
        "pokemon": sorted(pokemon.values(), key=lambda p: (p["dex"], p["key"])),
    }


def mechanics() -> dict[str, Any]:
    rows = []
    for ring in (1, 2, 3, 4):
        row: dict[str, Any] = {"ring": ring, "tiles": 8 * ring}
        for name, captured in (("capture", True), ("ko", False)):
            rate = continue_rate(ring, captured)
            row[name] = {
                "violent": round(rate, 2),
                "looks_violent": round(looks_violent(rate), 4),
                "trust": round(truly_violent_given_look(rate), 4),
            }
        rows.append(row)
    best = {
        name: round(truly_violent_given_look(continue_rate(4, captured)) ** (CHAIN_GOAL - 1), 4)
        for name, captured in (("capture", True), ("ko", False))
    }
    return {
        "goal": CHAIN_GOAL,
        "rings": rows,
        "tables": {"capture": list(CONTINUE_CAPTURE), "ko": list(CONTINUE_KO)},
        "floor_reach_goal": best,
        "lies": {
            "violent_looks_regular": round(1 - LOOKS_VIOLENT_IF_VIOLENT, 2),
            "regular_looks_violent": LOOKS_VIOLENT_IF_REGULAR,
        },
        "music": {"base": MUSIC_RATE, "birthday": MUSIC_RATE_BIRTHDAY},
        "recharge_steps": RECHARGE_STEPS,
        "shiny_at_goal": SHINY_DENOMINATOR_AT_40,
        "grades": [{"id": g, "below": None if lim == float("inf") else lim} for g, lim in GRADES],
    }


def build(data: Path, out: Path) -> dict[str, Any]:
    routes = [build_route(r) for r in load_routes(data / "routes")]
    payload = {"mechanics": mechanics(), "routes": routes}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return payload
